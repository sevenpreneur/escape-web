-- Migration 003: Introduce `users` table with role enum (`user`, `admin`)
-- for application-level Google OAuth + JWT authentication.
-- Existing rows in `public.admin_users` (if present) are migrated with role = 'admin'
-- while keeping the legacy table untouched for older deployments.
-- Safe to run more than once.

BEGIN;

-- 1. Create user_role_enum (idempotent)

DO $$
BEGIN
  CREATE TYPE user_role_enum AS ENUM ('user', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Create `users` table

CREATE TABLE IF NOT EXISTS public.users (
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

-- 3. Constraints & Indexes

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.users'::regclass
      AND conname = 'users_email_key'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_email_key UNIQUE (email);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS users_role_idx
  ON public.users (role);

ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- 4. Migrate existing admin allowlist emails into `users` with role = 'admin'

DO $$
BEGIN
  IF to_regclass('public.admin_users') IS NOT NULL THEN
    INSERT INTO public.users (id, email, full_name, role, is_active, created_at, updated_at)
    SELECT
      id,
      lower(trim(email)),
      lower(trim(email)),
      'admin'::user_role_enum,
      TRUE,
      COALESCE(created_at, now()),
      now()
    FROM public.admin_users
    WHERE NULLIF(trim(email), '') IS NOT NULL
    ON CONFLICT (email) DO UPDATE
      SET role = 'admin'::user_role_enum,
          updated_at = now();
  END IF;
END $$;

-- 5. Seed initial admin user(s)

INSERT INTO public.users (email, full_name, role, is_active)
VALUES
  ('akmal@sevenpreneur.com', 'akmal@sevenpreneur.com', 'admin'::user_role_enum, TRUE)
ON CONFLICT (email) DO UPDATE
  SET role = 'admin'::user_role_enum,
      is_active = TRUE,
      updated_at = now();

COMMIT;
