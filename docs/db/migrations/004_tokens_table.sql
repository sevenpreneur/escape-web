-- Migration 004: Introduce `tokens` table to persist issued 365-day JWT
-- session tokens for server-side validation and logout revocation.
-- Safe to run more than once.

BEGIN;

CREATE TABLE IF NOT EXISTS public.tokens (
  id          SERIAL       PRIMARY KEY,
  user_id     UUID         NOT NULL,
  token       TEXT         NOT NULL,
  is_active   BOOLEAN      NOT NULL  DEFAULT TRUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL  DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.tokens'::regclass
      AND conname = 'tokens_token_key'
  ) THEN
    ALTER TABLE public.tokens
      ADD CONSTRAINT tokens_token_key UNIQUE (token);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.tokens'::regclass
      AND conname = 'tokens_user_id_fkey'
  ) THEN
    ALTER TABLE public.tokens
      ADD CONSTRAINT tokens_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.users (id)
      ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS tokens_user_id_idx
  ON public.tokens (user_id);

ALTER TABLE public.tokens DISABLE ROW LEVEL SECURITY;

COMMIT;
