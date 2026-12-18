-- PostgreSQL Database for Escape (Neon)
--
-- Authentication is handled at the application level via Google OAuth + JWT
-- cookies backed by `public.users`. The tables below back the public site and `/admin` CMS.

------------------
-- Enumerations --
------------------

-- Enumeration for user roles

CREATE TYPE user_role_enum AS ENUM (
  'user',
  'admin'
);

-- Enumerations for the events table

CREATE TYPE event_type_enum AS ENUM (
  'offline',
  'online',
  'hybrid'
);

CREATE TYPE event_status_enum AS ENUM (
  'draft',
  'upcoming',
  'live',
  'ended',
  'cancelled'
);

------------
-- Tables --
------------

-- Application users (Google OAuth sign-in)
-- Users with role = 'admin' and is_active = TRUE can access `/admin` and CMS mutations.

CREATE TABLE users (
  id             UUID            PRIMARY KEY  DEFAULT gen_random_uuid(),
  email          TEXT            NOT NULL,
  full_name      TEXT            NOT NULL,
  avatar_url     TEXT                NULL,
  role           user_role_enum  NOT NULL     DEFAULT 'user',
  is_active      BOOLEAN         NOT NULL     DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ         NULL,
  created_at     TIMESTAMPTZ     NOT NULL     DEFAULT now(),
  updated_at     TIMESTAMPTZ     NOT NULL     DEFAULT now()
);

-- Issued JWT session tokens (enables server-side validation and logout revocation)

CREATE TABLE tokens (
  id          SERIAL       PRIMARY KEY,
  user_id     UUID         NOT NULL,
  token       TEXT         NOT NULL,
  is_active   BOOLEAN      NOT NULL  DEFAULT TRUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL  DEFAULT now()
);

-- Events catalog (replaces the singleton event_detail_data table and hardcoded past events)

CREATE TABLE events (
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

CREATE TABLE hero_event_data (
  id                    SERIAL       PRIMARY KEY,
  page_context          TEXT         NOT NULL,
  event_id              UUID             NULL,
  background_photo_url  TEXT             NULL,
  teks_logo             TEXT             NULL,
  teks_judul            TEXT             NULL,
  png_image_url         TEXT             NULL,
  teks_detail           TEXT             NULL,
  button1_text          TEXT             NULL,
  button1_url           TEXT             NULL,
  button2_text          TEXT             NULL,
  button2_url           TEXT             NULL,
  updated_at            TIMESTAMPTZ      NULL  DEFAULT now()
);

-- Merchandise catalog

CREATE TABLE merchandise_items (
  id           UUID         PRIMARY KEY  DEFAULT gen_random_uuid(),
  foto_url     TEXT             NULL,
  nama_produk  TEXT             NULL,
  kategori     TEXT             NULL,
  harga        TEXT             NULL,
  order_index  INTEGER          NULL     DEFAULT 0,
  is_active    BOOLEAN          NULL     DEFAULT TRUE,
  updated_at   TIMESTAMPTZ      NULL     DEFAULT now()
);

-- Online YouTube playlist items

CREATE TABLE playlist_items (
  id                   UUID         PRIMARY KEY  DEFAULT gen_random_uuid(),
  nama_playlist        TEXT             NULL,
  youtube_playlist_id  TEXT             NULL,
  category             TEXT             NULL,
  duration             TEXT             NULL,
  deskripsi            TEXT             NULL,
  thumbnail_url        TEXT             NULL,
  order_index          INTEGER          NULL     DEFAULT 0,
  is_active            BOOLEAN          NULL     DEFAULT TRUE,
  updated_at           TIMESTAMPTZ      NULL     DEFAULT now()
);

-- Promotional banner (singleton row read via ORDER BY id LIMIT 1)

CREATE TABLE promotional_banner_data (
  id           SERIAL       PRIMARY KEY,
  foto_url     TEXT             NULL,
  headline     TEXT             NULL,
  deskripsi    TEXT             NULL,
  teks_button  TEXT             NULL,
  url_button   TEXT             NULL,
  updated_at   TIMESTAMPTZ      NULL  DEFAULT now()
);

-----------------
-- Constraints --
-----------------

ALTER TABLE users
  ADD CONSTRAINT users_email_key
  UNIQUE (email);

ALTER TABLE tokens
  ADD CONSTRAINT tokens_token_key
  UNIQUE (token);

ALTER TABLE tokens
  ADD CONSTRAINT tokens_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users (id)
  ON DELETE CASCADE;

ALTER TABLE events
  ADD CONSTRAINT events_slug_key
  UNIQUE (slug);

ALTER TABLE events
  ADD CONSTRAINT events_end_after_start_check
  CHECK (end_at IS NULL OR end_at >= start_at);

ALTER TABLE events
  ADD CONSTRAINT events_capacity_positive_check
  CHECK (capacity IS NULL OR capacity > 0);

ALTER TABLE hero_event_data
  ADD CONSTRAINT hero_event_data_page_context_key
  UNIQUE (page_context);

ALTER TABLE hero_event_data
  ADD CONSTRAINT hero_event_data_event_id_fkey
  FOREIGN KEY (event_id) REFERENCES events (id)
  ON DELETE SET NULL;

-------------
-- Indexes --
-------------

CREATE INDEX users_role_idx
  ON users (role);

CREATE INDEX tokens_user_id_idx
  ON tokens (user_id);

CREATE INDEX events_status_start_at_idx
  ON events (status, start_at DESC);

CREATE INDEX events_featured_idx
  ON events (is_featured)
  WHERE is_featured = TRUE;

CREATE INDEX hero_event_data_event_id_idx
  ON hero_event_data (event_id)
  WHERE event_id IS NOT NULL;

------------------------
-- Row Level Security --
------------------------

ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE tokens DISABLE ROW LEVEL SECURITY;
ALTER TABLE events DISABLE ROW LEVEL SECURITY;
ALTER TABLE hero_event_data DISABLE ROW LEVEL SECURITY;
ALTER TABLE merchandise_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE promotional_banner_data DISABLE ROW LEVEL SECURITY;

---------------
-- Seed Data --
---------------

INSERT INTO users (email, full_name, role, is_active)
VALUES
  ('akmal@sevenpreneur.com', 'akmal@sevenpreneur.com', 'admin'::user_role_enum, TRUE)
ON CONFLICT (email) DO UPDATE
  SET role = 'admin'::user_role_enum,
      is_active = TRUE,
      updated_at = now();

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

INSERT INTO hero_event_data (page_context, event_id)
VALUES
  ('dashboard', (SELECT id FROM events WHERE slug = 'escape-goes-to-makassar-2026')),
  ('offline',   (SELECT id FROM events WHERE slug = 'escape-goes-to-makassar-2026')),
  ('online',    NULL)
ON CONFLICT (page_context) DO NOTHING;

INSERT INTO promotional_banner_data (headline, teks_button)
SELECT
  'ESCAPE SEKARANG TERSEDIA DI SPOTIFY!',
  'Dengarkan Sekarang!'
WHERE NOT EXISTS (SELECT 1 FROM promotional_banner_data LIMIT 1);
