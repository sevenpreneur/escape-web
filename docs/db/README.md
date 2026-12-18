# Database setup and migrations

Use `.env` or `.env.local` for local credentials. `DATABASE_URL` is the pooled
application connection; `DIRECT_URL` is the direct connection used by
Prisma and the SQL scripts. Existing process environment values take precedence.

For an existing Escape database, run `npm run db:migrate`. The runner applies
the numbered, idempotent SQL files under `docs/db/migrations/` in order and uses
a session advisory lock to prevent concurrent runs. Each file owns its transaction.
Test migrations on a branch of production before applying them to production.

For an empty database, run `node scripts/setup-db.mjs` instead. This applies the
canonical `escape-ddl.sql`, including the initial seed data. It is not intended
to run against an existing database.

Migration 001 copies Indonesian legacy event dates and times into `events`,
including the existing Surabaya event, then links the hero records. Migration
002 adds the admin email uniqueness constraint and copies legacy merchandise
with the original product UUIDs. Neither migration overwrites existing catalog
entries on a repeated run. Existing admin UUIDs are preserved. Migration 003
creates `public.users` with `user_role_enum` (`'user'`, `'admin'`), copies
existing `admin_users` rows as admins, and seeds initial admin accounts.
Migration 004 creates `public.tokens` to store issued 365-day JWT session
tokens for server-side validation and logout revocation.

The old `event_detail_data` and `merchandise` tables are retained untouched as
archives and for compatibility with older deployments. The current application
uses `events` and `merchandise_items`. Avoid `prisma db push` against production:
it does not perform these data mappings and may propose deleting legacy tables.

After migration, run `npm run db:generate`, `npx tsc --noEmit`, `npm run lint`,
and `npm run build`.
