# TIF Exam Tracker — production application

Next.js 15 App Router application in `web/`. The repository root keeps the legacy static
trial and the master documents (`AGENTS.md`, `design+screen+task.md`, `walkthrough.md`).

## Stack

Next.js 15 · React 19 · TypeScript strict · Tailwind CSS v4 · Radix/shadcn primitives ·
Drizzle ORM + postgres.js · Auth.js v5 Credentials · Argon2id · Supabase Storage
(private bucket) · Zod · Vitest · Playwright.

## Environment

Copy `.env.example` to `.env.local` and provide real values. Never commit `.env.local`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase Supavisor session pooler (`prepare:false`, port 5432) |
| `DIRECT_URL` | Session pooler or direct PostgreSQL connection, used by migrations and seeds |
| `TEST_DATABASE_URL` | Dedicated integration-test database |
| `AUTH_SECRET` | Auth.js signing secret, 32+ characters |
| `AUTH_URL`, `APP_BASE_URL` | Public origin, e.g. `https://tracker.example` |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for the private `result-slips` bucket |
| `SUPABASE_SLIP_BUCKET` | Defaults to `result-slips` |
| `CRON_SECRET` | Bearer token for `/api/cron/cleanup` |
| `HEALTH_TOKEN` | Optional bearer token for `/api/health` |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Bootstrap-account seed |
| `SEED_STAFF_PASSWORD` | Optional, defaults to the admin password |

The Supabase Storage bucket must be **private** with a 10 MiB limit and MIME allowlist
`application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`.

## Local development

```sh
npm install
npm run db:migrate
npm run db:seed          # catalogue, courses, settings
npm run db:seed:admin    # initial accounts from SEED_* variables
npm run dev
```

Local PostgreSQL can be used instead of Supabase for development. Point `DATABASE_URL`
and `DIRECT_URL` at it; storage still uses Supabase.

## Commands

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
npm run start
```

Integration tests use `TEST_DATABASE_URL` through `src/test/integration-setup.ts`. Run
migrations against that database before the suite.

## Sign-in pages

- `/sign-in` is for staff and administrator accounts only.
- `/student/sign-in` is a separate page for student accounts. It is the target of the
  `/links` card, the student link on `/sign-in`, and anonymous `/my/*` requests.
- Each page sends its audience to the server; the server rejects a credential whose role
  does not match the page and creates no session. The old `/sign-in?student=1` URL
  redirects to `/student/sign-in`.
- Students who sign out return to `/student/sign-in`; staff and administrators return to
  `/sign-in`.

## Student portal (Phase 2A)

- Administrators enable or disable student sign-in on `/settings/accounts`. The value is
  stored in `system_settings.feature.student_portal`; `STUDENT_PORTAL_ENABLED` is only the
  default used before the first save.
- Create a portal account from the student profile: **Portal access → Create portal
  account**. There is one account per student; the temporary password must be changed at
  first sign-in.
- Students land on `/my/progress` and can read only their own progress, deadlines, returned
  reasons and attempt history.
- Staff and administrators can open or copy the student sign-in link from `/links`
  (`/student/sign-in`).
- Disabling the switch ends existing student sessions on their next request. Archiving a
  student deactivates the linked account.

## Student self-submission (Phase 2B)

- A second switch on `/settings/accounts` enables **Student self-submission**. The value
  is stored in `system_settings.feature.student_submission`; `STUDENT_SUBMISSION_ENABLED`
  is only the default used before the first save. Both switches are off by default.
- A linked student opens `/my/results/new` (sidebar: **Submit my result**), chooses an
  assigned exam type and subject, enters the exam date, attempt number, result, optional
  score and note, and uploads the official Result Slip.
- The record is always created as **Awaiting verification** and never counts as progress
  until staff or an administrator approves it at `/verification`, exactly as for a staff
  submission. Duplicate `(student, exam type, subject, attempt number)` rows are rejected.
- The student record is derived only from `users.student_id` in the session; the form has no
  student field. The upload route and the action both check the flag server-side.
- Student correction of returned results (SCR-018) remains disabled.

## Operations

- Runtime uses the Supavisor **session** pooler on port 5432. The transaction pooler is
  not used: cancelled Server Component renders left pooled backends stuck in
  `active/ClientRead` and later queries timed out (DC-004).
- The `postgres.js` pool is cached on `globalThis` and shared by every route bundle with
  `max` 5, so a server instance never opens one pool per chunk.
- `GET /api/health` returns database/storage state, migration count and version. Add
  `HEALTH_TOKEN` to require `Authorization: Bearer <token>`.
- `GET /api/cron/cleanup` requires `Authorization: Bearer <CRON_SECRET>`. It prunes rate
  limit events and unreferenced quarantine objects older than 24 hours. `vercel.json`
  schedules it daily at 18:00 UTC (01:00 Asia/Bangkok).
- `scripts/storage-check.ts` verifies the signed-upload/download/delete flow against the
  configured bucket.
- `scripts/check-indexes.ts` checks the expected indexes and prints query plans.

## Deployment (Vercel)

1. Import the repository, set the project root to `web`.
2. Add the environment variables above for Production and Preview separately. Preview
   must use a different Supabase project and synthetic data.
3. Run `drizzle-kit migrate` with `DIRECT_URL` before promotion; never use the pooled URL
   for migrations.
4. Deploy, then call `/api/health` and confirm `{"status":"ok"}`.
5. Roll back the application by promoting the previous deployment. Migrations are
   forward-only; recover a failed migration from the pre-migration backup and re-apply
   with a reviewed migration. Destructive changes require an approved change-log entry.

## Security notes

- Result Slips are private: no public URLs, signed URLs live 60 seconds, and storage paths
  never appear in logs or audit rows.
- Uploads are validated by magic bytes, declared MIME type and size before any database row
  is created.
- Sessions are revalidated against the database on every request; deactivation takes effect
  immediately.
- The CSP is nonce-based and allows Supabase only for images, frames and connections.
- Audit rows are append-only; a database trigger rejects updates and deletes.
