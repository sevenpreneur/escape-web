-- Align the admin allowlist constraint with Prisma without changing existing UUIDs.
-- Copy the legacy merchandise catalog without overwriting CMS edits or deleting
-- original rows needed by older deployments. Safe to run more than once.
BEGIN;

-- Constraints --
DO $$
BEGIN
  IF to_regclass('public.admin_users') IS NOT NULL THEN
    ALTER TABLE public.admin_users ALTER COLUMN created_at SET DEFAULT now();

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.admin_users'::regclass
        AND conname = 'admin_users_email_key'
    ) THEN
      ALTER TABLE public.admin_users
        ADD CONSTRAINT admin_users_email_key UNIQUE (email);
    END IF;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.merchandise') IS NOT NULL THEN
    INSERT INTO public.merchandise_items (
      id, foto_url, nama_produk, kategori, harga, order_index, is_active, updated_at
    )
    SELECT id, image_url, name, category, price, sort_order, TRUE, COALESCE(created_at, now())
    FROM public.merchandise
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

COMMIT;
