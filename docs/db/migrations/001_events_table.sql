-- Migration 001: Introduce `events` and link `hero_event_data.event_id`.
-- Retain event_detail_data for older deployments and as the original data archive.
-- Run against the Neon PostgreSQL database before deploying the updated frontend.

BEGIN;

-- 1. Create enum types (idempotent)

DO $$
BEGIN
  CREATE TYPE event_type_enum AS ENUM ('offline', 'online', 'hybrid');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE event_status_enum AS ENUM ('draft', 'upcoming', 'live', 'ended', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Create `events` table

CREATE TABLE IF NOT EXISTS events (
  id           UUID               PRIMARY KEY  DEFAULT gen_random_uuid(),
  slug         TEXT               NOT NULL,
  title        TEXT               NOT NULL,
  category     TEXT                   NULL,
  type         event_type_enum    NOT NULL     DEFAULT 'offline',
  status       event_status_enum  NOT NULL     DEFAULT 'draft',
  description  TEXT                   NULL,
  poster_url   TEXT                   NULL,
  location     TEXT                   NULL,
  start_at     TIMESTAMPTZ        NOT NULL,
  end_at       TIMESTAMPTZ            NULL,
  timezone     TEXT               NOT NULL     DEFAULT 'Asia/Jakarta',
  capacity     INTEGER                NULL,
  cta_url      TEXT                   NULL,
  is_featured  BOOLEAN            NOT NULL     DEFAULT FALSE,
  created_at   TIMESTAMPTZ        NOT NULL     DEFAULT now(),
  updated_at   TIMESTAMPTZ        NOT NULL     DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'events_slug_key') THEN
    ALTER TABLE events ADD CONSTRAINT events_slug_key UNIQUE (slug);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'events_end_after_start_check') THEN
    ALTER TABLE events ADD CONSTRAINT events_end_after_start_check CHECK (end_at IS NULL OR end_at >= start_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'events_capacity_positive_check') THEN
    ALTER TABLE events ADD CONSTRAINT events_capacity_positive_check CHECK (capacity IS NULL OR capacity > 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS events_status_start_at_idx
  ON events (status, start_at DESC);

CREATE INDEX IF NOT EXISTS events_featured_idx
  ON events (is_featured)
  WHERE is_featured = TRUE;

ALTER TABLE events DISABLE ROW LEVEL SECURITY;

-- 3. Migrate existing singleton row from `event_detail_data` (if table exists)

DO $$
DECLARE
  rec RECORD;
  parsed_capacity INTEGER;
  date_parts TEXT[];
  time_parts TEXT[];
  event_date DATE;
  event_timezone TEXT;
  event_start TIMESTAMPTZ;
  event_end TIMESTAMPTZ;
  event_slug TEXT;
BEGIN
  IF to_regclass('public.event_detail_data') IS NOT NULL THEN
    FOR rec IN SELECT * FROM public.event_detail_data ORDER BY id LOOP
      -- Legacy CMS dates use Indonesian month names. Never replace live dates
      -- with the old Makassar fixture; reject unknown formats before any commit.
      date_parts := regexp_match(lower(rec.tanggal), '([0-9]{1,2})[[:space:]]+([a-z]+)[[:space:]]+([0-9]{4})');
      time_parts := regexp_match(rec.waktu, '([0-9]{1,2})[:.]([0-9]{2})[[:space:]]*[-–][[:space:]]*([0-9]{1,2})[:.]([0-9]{2})');
      IF date_parts IS NULL OR time_parts IS NULL THEN
        RAISE EXCEPTION 'Cannot parse date/time for legacy event %', rec.id;
      END IF;
      event_date := make_date(date_parts[3]::INTEGER,
        array_position(ARRAY['januari','februari','maret','april','mei','juni',
          'juli','agustus','september','oktober','november','desember'], date_parts[2]),
        date_parts[1]::INTEGER);
      IF event_date IS NULL OR NULLIF(trim(rec.judul_event), '') IS NULL THEN
        RAISE EXCEPTION 'Missing date/title for legacy event %', rec.id;
      END IF;
      event_timezone := CASE
        WHEN rec.waktu ~* 'WITA' OR rec.judul_event ILIKE '%makassar%' THEN 'Asia/Makassar'
        WHEN rec.waktu ~* 'WIT\y' THEN 'Asia/Jayapura'
        ELSE 'Asia/Jakarta'
      END;
      event_start := (event_date + make_time(time_parts[1]::INTEGER, time_parts[2]::INTEGER, 0)) AT TIME ZONE event_timezone;
      event_end := (event_date + make_time(time_parts[3]::INTEGER, time_parts[4]::INTEGER, 0)) AT TIME ZONE event_timezone;
      event_slug := trim(BOTH '-' FROM regexp_replace(lower(trim(rec.judul_event)), '[^a-z0-9]+', '-', 'g'))
        || '-' || date_parts[3];
      parsed_capacity := NULLIF(regexp_replace(COALESCE(rec.kapasitas, ''), '[^0-9]', '', 'g'), '')::INTEGER;

      INSERT INTO events (
        slug, title, category, type, status, description, poster_url,
        location, start_at, end_at, timezone, capacity, cta_url,
        is_featured, updated_at
      )
      VALUES (
        event_slug,
        rec.judul_event,
        'Offline Podcast',
        'offline',
        CASE WHEN event_end < now() THEN 'ended'::event_status_enum
          WHEN event_start <= now() THEN 'live'::event_status_enum
          ELSE 'upcoming'::event_status_enum END,
        rec.deskripsi,
        rec.poster_event_url,
        rec.lokasi,
        event_start,
        event_end,
        event_timezone,
        NULLIF(parsed_capacity, 0),
        rec.url_button,
        TRUE,
        COALESCE(rec.updated_at, now())
      )
      ON CONFLICT (slug) DO NOTHING;
    END LOOP;
  END IF;
END $$;

-- 4. Seed fallback upcoming + past events (previously hardcoded in past-events.tsx)

INSERT INTO events (
  slug, title, category, type, status, description, poster_url,
  location, start_at, end_at, timezone, capacity, cta_url, is_featured
)
VALUES
  (
    'escape-goes-to-makassar-2026',
    'ESCAPE GOES TO: MAKASSAR',
    'Offline Podcast',
    'offline',
    CASE WHEN '2026-05-03 17:00:00+08'::TIMESTAMPTZ < now()
      THEN 'ended'::event_status_enum ELSE 'upcoming'::event_status_enum END,
    'Escape Room Live hadir di Balai Manunggal, Makassar — venue megah yang siap menjadi saksi percakapan paling berkesan tahun ini. Cek jadwal, pilih kursimu, dan bersiaplah untuk hadir langsung.',
    '/images/event.png',
    'Balai Manunggal',
    '2026-05-03 13:00:00+08',
    '2026-05-03 17:00:00+08',
    'Asia/Makassar',
    1000,
    'https://drsn.me/escapemakassar2026',
    TRUE
  ),
  (
    'escape-medan-rumah-tangga',
    'Escape Medan: Rumah Tangga',
    'Offline Podcast',
    'offline',
    'ended',
    'Terkadang ada banyak hal yang masih tabu dalam rumah tangga, pada escape medan, kita membahas seputar kehidupan rumah tangga dalam kacamata islam itu seperti apa.',
    '/images/medan.png',
    'Medan',
    '2025-05-05 13:00:00+07',
    NULL,
    'Asia/Jakarta',
    800,
    NULL,
    FALSE
  ),
  (
    'escape-bandung-rumah-tangga',
    'Escape Bandung: Rumah Tangga',
    'Offline Podcast',
    'offline',
    'ended',
    'Pengendalian terhadap diri sendiri terkadang menjadi hal yang sangat sulit. Escape Bandung membahas betapa pentingnya pengendalian diri terutama dalam menahan Ego.',
    '/images/bandung.png',
    'Bandung',
    '2025-09-26 13:00:00+07',
    NULL,
    'Asia/Jakarta',
    1500,
    NULL,
    FALSE
  ),
  (
    'escape-jakarta-rumah-tangga',
    'Escape Jakarta: Rumah Tangga',
    'Offline Podcast',
    'offline',
    'ended',
    'Untuk bisa membantu orang lain, kita harus menyelamatkan diri kita terlebih dahulu, kadang kita harus pergi ke tempat yang lebih tinggi untuk dapat melihat secara jelas masalah yang kita hadapi.',
    '/images/jakarta.png',
    'Jakarta',
    '2025-11-11 13:00:00+07',
    NULL,
    'Asia/Jakarta',
    1000,
    NULL,
    FALSE
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Add `event_id` FK to `hero_event_data` and link dashboard + offline heroes

ALTER TABLE hero_event_data
  ADD COLUMN IF NOT EXISTS event_id UUID NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hero_event_data_event_id_fkey') THEN
    ALTER TABLE hero_event_data
      ADD CONSTRAINT hero_event_data_event_id_fkey
      FOREIGN KEY (event_id) REFERENCES events (id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS hero_event_data_event_id_idx
  ON hero_event_data (event_id)
  WHERE event_id IS NOT NULL;

UPDATE hero_event_data
SET event_id = (SELECT id FROM events WHERE is_featured = TRUE ORDER BY start_at DESC LIMIT 1)
WHERE page_context IN ('dashboard', 'offline')
  AND event_id IS NULL;

-- 6. Keep the untouched legacy table so older deployments continue to read it.
-- The updated application reads and writes events exclusively.

COMMIT;
