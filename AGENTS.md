# AGENTS.md

Instructions for coding agents working in this repo. Read this before making changes.

## What this is

Escape Web is the official marketing site and lightweight `/admin` CMS for **Escape** (offline podcast events, online YouTube episodes/playlists, and official merchandise).

- **Public pages:** `/` (homepage), `/offline` (offline events & past events), `/online` (online hero, YouTube playlists, Spotify banner), `/merchandise`, `/about`, `/auth/login` (Google OAuth login).
- **Admin CMS:** `/admin` redirects unauthenticated visitors to `/auth/login` (and authenticated admins to `/admin/dashboard/events`); `/admin/dashboard` redirects to `/admin/dashboard/events` (events and homepage/offline heroes), with separate `/admin/dashboard/merchandise` and `/admin/dashboard/online` pages (online hero, playlists, Spotify banner).

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 (with `babel-plugin-react-compiler`) + TypeScript 5
- **Backend / API:** **tRPC v11** (`@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`) + **TanStack React Query** + **Zod** (`/api/trpc/[trpc]`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Database / ORM:** PostgreSQL on **Neon** via **Prisma v7** (`prisma/schema.prisma`, `@prisma/adapter-pg` + `pg.Pool` singleton in `src/lib/db.ts`, generated pure-TS client in `src/generated/prisma`)
- **Auth:** Application-level **Google OAuth** (`@react-oauth/google` + `/api/auth/callback/google`) issuing 365-day **JWT** (`jose`) stored in HTTP-only `session_token` cookies and persisted in `public.tokens`, backed by `public.users` (`role`: `user` | `admin`)
- **Media storage:** **Cloudflare R2** (presigned `PUT` URLs via `aws4fetch` in `src/lib/r2.ts`), served publicly through `cdn.sevenpreneur.com` (`src/lib/cdn.ts`)

## Running locally

1. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` and `DIRECT_URL` (Neon Postgres connection strings)
   - `GOOGLE_OAUTH_ID`, `GOOGLE_OAUTH_SECRET`, and `JWT_SECRET`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
2. Install dependencies with `npm install` (runs `prisma generate` via `postinstall`) and run `npm run dev`.
3. Verify changes before finishing with `npx prisma generate`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` (note: `npm run build` runs `prisma generate && next build`; routes hitting DB at build time require `DATABASE_URL`).

## Project structure

| Path | Owns |
|---|---|
| `docs/db/escape-ddl.sql` | Canonical PostgreSQL schema (tables, enums, constraints, indexes, seed data) |
| `docs/db/migrations/` | Numbered SQL migration scripts to apply to live Neon DB |
| `prisma/schema.prisma`, `prisma.config.ts` | Prisma v7 schema (kept in sync with `docs/db/escape-ddl.sql`) and CLI config |
| `scripts/setup-db.mjs` | Applies `docs/db/escape-ddl.sql` to a fresh database using `DATABASE_URL` |
| `src/lib/db.ts` | Singleton `PrismaClient` (`@prisma/adapter-pg` + `pg.Pool`) |
| `src/lib/queries.ts` | Read-only public queries and event date/time formatters |
| `src/lib/auth/` | Application-level JWT signing/verification (`jwt.ts`), Google OAuth verification (`google.ts`), and cookie session helpers (`session.ts`) |
| `src/proxy.ts` | Next.js 16 Proxy redirecting unauthenticated `/admin` requests to `/auth/login` |
| `src/lib/r2.ts`, `src/lib/cdn.ts`, `src/lib/storage.ts`, `src/lib/storage-folders.ts` | R2 presigned upload helpers, allowed upload folders, and CDN URL builder |
| `src/trpc/init.ts` | tRPC initialization, JWT-authenticated context, `publicProcedure`, `loggedInProcedure`, and `adminProcedure` |
| `src/trpc/routers/` | Action-first CRUDL routers (`create`, `read`, `update`, `delete`, `list`) plus `auth` merged in `_app.ts`; feature procedures live in `<feature>/<action>.<feature>.ts`; endpoint mapping in `README.md` |
| `src/trpc/client.tsx`, `src/trpc/query-client.ts`, `src/trpc/server.ts` | Client `TRPCReactProvider` (`httpBatchLink` + React Query), vanilla client, and Server Component caller (`getServerTRPC`) |
| `src/app/api/trpc/[trpc]/route.ts` | Next.js App Router fetch adapter serving `/api/trpc` |
| `src/app/api/auth/` | Application auth route handlers (`/api/auth/callback/google`, `/api/auth/logout`, `/api/auth/session`) |
| `src/app/auth/login/page.tsx` | Google OAuth login page |
| `src/components/sections/` | Server & client page sections for public routes |
| `src/components/admin/` | Admin dashboard shell (`admin-shell.tsx`) and CRUD modals (`modals/`) |
| `src/components/admin/pages/` | Separate event, merchandise, and online CMS managers; shared controls and CMS-scoped styles live alongside the shell |

## Database

- `docs/db/escape-ddl.sql` is the canonical schema source of truth. Any schema change must update `docs/db/escape-ddl.sql`, keep `prisma/schema.prisma` in sync (then run `npm run db:generate`), **and** add an idempotent numbered migration under `docs/db/migrations/` (e.g., `001_events_table.sql`) to apply against Neon.
- Keep `PRIMARY KEY` inline inside `CREATE TABLE`, and declare all other constraints (`UNIQUE`, `CHECK`, `FOREIGN KEY`) in `ALTER TABLE` blocks under the `-- Constraints --` section.
- **`events` is the single source of truth for all events** (upcoming, live, ended/past, draft, cancelled; offline/online/hybrid). Do not reintroduce singleton tables like the removed `event_detail_data` or hardcode event lists in components.
- **`hero_event_data` links to `events` via `event_id` (`ON DELETE SET NULL`).** Hero text/image fields act as display overrides per `page_context` (`dashboard`, `offline`, `online`), falling back to the linked event's `poster_url` and `cta_url` when left blank.
- Application users live in `public.users` with `role` (`'user'` | `'admin'`) and `is_active`, and issued 365-day JWTs are tracked in `public.tokens` (`ON DELETE CASCADE`) for server-side validation and logout revocation. Only active users with `role = 'admin'` and an active token row can access `/admin` and admin tRPC procedures.

## Media storage

- Never upload directly from the browser with static credentials; always request a presigned URL through the `create.uploadURL` tRPC procedure in `src/trpc/routers/storage/create.storage.ts` (protected by `adminProcedure`).
- Allowed folders are defined in `src/lib/storage-folders.ts` and stored under the `escape/` prefix in the shared R2 bucket.
- Never commit secrets or `.env*` files other than `.env.example`.

## Conventions

- Public Server Components can call `src/lib/queries.ts` directly or use `getServerTRPC()` from `src/trpc/server.ts` (zero HTTP overhead). Client-side queries and admin mutations go through tRPC (`useTRPC()` / `useTRPCClient()`) with `httpBatchLink` batching and React Query caching.
- Every admin mutation/read procedure must use `adminProcedure` in `src/trpc/init.ts` (enforces verified JWT from `Authorization: Bearer` or `session_token` cookie + active `users` row with `role = 'admin'`) and validate input with `zod`.
- Map procedures by CRUDL action, following `Documents/sevenpreneur`: `create.event`, `read.event`, `update.event`, `delete.event`, `list.events`. Keep create/update separate and update CMS query keys when renaming procedures.
- Access the database through the `prisma` singleton (`src/lib/db.ts` or `ctx.prisma` in tRPC procedures). If raw SQL is ever needed, use Prisma's tagged template `$queryRaw` — never interpolate user input into SQL strings.
- Keep fallback values in public section components so pages render cleanly even if a DB row has nullable fields unset.
- Event slugs are automatic server-generated values. Do not expose them in CMS forms; preserve existing slugs on updates and handle duplicate titles on creation.
