# Implementation walkthrough

Append-only record of real implementation work. See `AGENTS.md` section 11 for the rules.

## 2026-11-09 11:12 (Asia/Bangkok) — TASK-001 — Scaffold the production application

STATUS: Done
PRIORITY: Critical
MODULE: foundation

IMPLEMENTATION SUMMARY:
Created the production Next.js 15 application in `web/` with TypeScript strict mode,
Tailwind CSS v4, shadcn/ui initialisation, ESLint, Prettier, Vitest, Playwright and
Drizzle configuration skeletons. Added the folder structure, npm scripts, a minimal
white landing page and a CI workflow. The legacy trial files were not modified.

FILES CREATED:
- web/ (Next.js application scaffold, 511+ packages)
- web/vitest.config.ts
- web/vitest.integration.config.ts
- web/playwright.config.ts
- web/.prettierrc
- web/.prettierignore
- web/src/lib/utils.test.ts
- web/src/modules/README.md
- web/src/modules/{auth,accounts,students,catalogue,attempts,slips,progress,reporting,notifications,audit,shared}/
- web/src/components/{app,ui}/
- web/src/db/{schema,migrations,seed}/
- web/src/test/
- web/e2e/README.md
- web/e2e/fixtures/
- .github/workflows/ci.yml

FILES MODIFIED:
- web/tsconfig.json — added noUncheckedIndexedAccess, noImplicitOverride,
  noFallthroughCasesInSwitch, forceConsistentCasingInFileNames, ES2022 target.
- web/package.json — added scripts, dependencies and `"type": "module"`.
- web/next.config.ts — outputFileTracingRoot and 2 MB Server Action body limit.
- web/src/app/layout.tsx — metadata and noindex.
- web/src/app/page.tsx — minimal white landing page.
- web/src/app/globals.css — shadcn/ui initialisation.

TESTS EXECUTED:
- `npm run lint` — passed, no findings.
- `npm run typecheck` — passed, no errors.
- `npm run test:unit` — 1 file passed, 2 tests passed, 0 failed.
- `npm run build` — compiled successfully; static routes `/` and `/_not-found`;
  First Load JS 103 kB.

PLAYWRIGHT RESULTS:
No browser tests executed. Only `playwright.config.ts` exists; Chromium is not installed
until the E2E harness task.

ACCEPTANCE CRITERIA RESULTS:
- AC-001-01: Pass — `npm run build` exited 0.
- AC-001-02: Pass — lint and typecheck exited 0.
- AC-001-03: Pass — lint, typecheck, test:unit, test:integration, test:e2e, build,
  db:generate, db:migrate and db:seed scripts exist.
- AC-001-04: Pass — dependencies are within the approved stack; shadcn/ui added its
  standard helpers.

ISSUES FOUND:
- Vitest 5 required `@types/node` 22 or newer while the scaffold installed 20.
- Next.js inferred the repository root because two lockfiles exist.
- `npm audit` reports vulnerabilities in transitive dependencies.

ISSUES FIXED:
- Upgraded `@types/node` to 24 and added `"type": "module"` to remove the Vite config
  warning.
- Set `outputFileTracingRoot` to the `web/` application.
- Added a minimal unit test so `test:unit` is meaningful from the first task.

REMAINING ISSUES:
- `npm audit` reports 18 vulnerabilities (2 high) from the dependency tree; review in
  TASK-049 and before release.
- The GitHub Actions workflow has not been executed on GitHub; the equivalent commands
  were run locally.

BLOCKERS:
None for TASK-001.

DESIGN CHANGES:
None. DC-002 records the owner's approval to begin Phase 1 implementation.

## 2026-11-09 11:15 (Asia/Bangkok) — TASK-002 — Environment configuration and secret guards

STATUS: Done
PRIORITY: Critical
MODULE: foundation

IMPLEMENTATION SUMMARY:
Added a single environment schema and parser, a server-only environment module, an
`.env.example`, and unit tests. Missing required variables fail fast with variable names
only; values are never included in the error. The client bundle was scanned for secrets.

FILES CREATED:
- web/src/lib/env-schema.ts
- web/src/lib/env-schema.test.ts
- web/src/lib/env.ts
- web/.env.example

FILES MODIFIED:
- web/.gitignore — allow `.env.example`, ignore Playwright artefacts and stored auth state.

TESTS EXECUTED:
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test:unit` — 2 files passed, 7 tests passed, 0 failed.
- `npm run build` — compiled successfully.
- Client bundle scan for `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET` and the test value —
  no match in `.next/static`.

PLAYWRIGHT RESULTS:
Not applicable; no browser behaviour in this task.

ACCEPTANCE CRITERIA RESULTS:
- AC-002-01: Pass — `parseEnv` throws with the missing variable name.
- AC-002-02: Pass — `.env.example` lists all required variables with placeholders only.
- AC-002-03: Pass — no secret found in the client bundle.
- AC-002-04: Pass — boolean and log-level parsing covered by unit tests.

ISSUES FOUND:
None.

ISSUES FIXED:
None.

REMAINING ISSUES:
Real environment values are still required for the database and storage tasks.

BLOCKERS:
TASK-003 onward require `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY` and a private storage bucket. None are available in this
environment, and there is no local PostgreSQL or Docker runtime.

DESIGN CHANGES:
None.

## 2026-11-09 11:20 (Asia/Bangkok) — Infrastructure check — Supabase connectivity

STATUS: In Progress (blocked on the database password)
PRIORITY: Critical
MODULE: infrastructure

IMPLEMENTATION SUMMARY:
Stored the supplied Supabase project values in `web/.env.local`, generated local
`AUTH_SECRET` and `CRON_SECRET`, verified the project REST endpoint, created the private
`result-slips` bucket with the approved 10 MiB limit and MIME allowlist, and probed the
database endpoints. The Supabase secret key is not a Postgres password.

FILES CREATED:
- web/.env.local (ignored; contains local-only secrets)

FILES MODIFIED:
None.

TESTS EXECUTED:
- Supabase Storage `listBuckets` — succeeded; `result-slips` exists and is private.
- Supabase REST `GET /rest/v1/` — HTTP 200; OpenAPI reports no application tables yet.
- Direct database connection — failed with `28P01` (password authentication failed).
- Pooler connection — failed with `28P01`.
- Supabase Management API with the project secret key — HTTP 401.

PLAYWRIGHT RESULTS:
Not applicable.

ACCEPTANCE CRITERIA RESULTS:
- Supabase URL and service secret accepted by Storage and REST.
- Private bucket created with the required limits.
- Database authentication is not yet available.

ISSUES FOUND:
The supplied `SUPABASE_SECRET_KEY` is a project API secret, not the Postgres password.
The database is empty (no application tables).

ISSUES FIXED:
None.

REMAINING ISSUES:
`DATABASE_URL` and `DIRECT_URL` still contain `REPLACE_WITH_DB_PASSWORD`.

BLOCKERS:
The database password or full connection strings are required before TASK-003 can run
migrations, integration tests or any database-backed action.

DESIGN CHANGES:
None.

SECURITY NOTE:
The project secret key was shared in plain text. Rotate it after the environment is set
up, then update `web/.env.local`. Do not commit `.env.local`.

## 2026-11-09 12:15 (Asia/Bangkok) — TASK-010 — Design tokens, primitives and shared states

STATUS: Done
PRIORITY: High
MODULE: shared

IMPLEMENTATION SUMMARY:
Replaced the provisional shadcn palette with the approved white/navy/gold semantic
tokens, loaded Inter, and switched the component baseline from shadcn's Base UI default
to the approved Radix base (`radix-nova`). Added the form, badge, dialog, skeleton,
empty/error, KPI, progress, table-shell, submit and confirm primitives plus an internal
design gallery.

FILES CREATED:
- web/src/components/app/{page-header,status-badge,result-badge,empty-state,error-state,kpi-card,progress-bar,form-field,submit-button,confirm-dialog,table-shell,toast-region}.tsx
- web/src/app/design/page.tsx
- web/src/components/ui/{input,textarea,select,checkbox,label,dialog,alert,skeleton,card,badge,tabs,dropdown-menu,tooltip}.tsx

FILES MODIFIED:
- web/src/app/globals.css — approved tokens, radius, footer, reduced motion.
- web/src/app/layout.tsx — Inter, font variable placement, TooltipProvider, Toaster.
- web/src/components/ui/{button,input,textarea,select,checkbox,badge,dialog}.tsx — sizes, focus ring, disabled and error states.
- web/components.json — switched to `radix-nova`.
- web/src/lib/utils.ts — restored clsx + tailwind-merge helper.
- web/package.json — removed `@base-ui/react` and `cn`.

TESTS EXECUTED:
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run test:unit` — 2 files, 7 tests passed, 0 failed.
- `npm run build` — compiled successfully; `/`, `/design` and `/_not-found` generated.
- Playwright viewport check — 320, 768 and 1440 px: no horizontal overflow.
- Playwright focus check — first Tab target is the Primary button; computed focus ring
  uses the approved ring colour.
- Playwright dialog check — opens, then Escape closes it (`stillVisible: false`).

PLAYWRIGHT RESULTS:
Chromium 158, desktop and mobile widths. Three viewport checks, one focus assertion and
one dialog assertion passed. Screenshots were inspected and then removed.

ACCEPTANCE CRITERIA RESULTS:
- AC-010-01: Pass — semantic tokens are defined and used; no raw hex in components.
- AC-010-02: Pass — button, input and dialog states match 6.9.6.
- AC-010-03: Pass — computed focus ring present on the first interactive control.
- AC-010-04: Pass — source scan for hex colours in `src/components` returned none.
- AC-010-05: Pass — `/design` is not linked from navigation.

ISSUES FOUND:
- shadcn v4 initialised the project on Base UI (`base-nova`), which conflicts with the
  approved Radix baseline.
- Font variables were split between `<html>` and `<body>`, so headings fell back to a
  serif face.
- `src/lib/utils.ts` was overwritten to re-export the `cn` package.

ISSUES FIXED:
- Re-initialised shadcn with `-b radix -p nova` (`radix-nova`) and re-added components;
  removed `@base-ui/react` and `cn`.
- Moved the font variables to `<html>` and applied `font-sans` on `<body>`.
- Restored the local clsx + tailwind-merge `cn` helper.

REMAINING ISSUES:
None for TASK-010.

BLOCKERS:
TASK-003 and every database-backed task still require the PostgreSQL password or full
connection strings.

DESIGN CHANGES:
None. The Radix baseline is retained; no blueprint change was required.

## 2026-11-09 12:40 (Asia/Bangkok) — TASK-011 — Action result, errors, request IDs and toasts

STATUS: Done
PRIORITY: High
MODULE: shared

IMPLEMENTATION SUMMARY:
Added the typed `ActionResult` contract, the error taxonomy and `AppError`, a request-ID
generator, a structured JSON logger, the server-action wrapper with authorization hook
and safe error mapping, error boundaries, and a gallery toast demonstration. Toasts use
Sonner with a live region.

FILES CREATED:
- web/src/lib/action-result.ts
- web/src/lib/errors.ts
- web/src/lib/logger.ts
- web/src/lib/request-id.ts
- web/src/modules/shared/action-wrapper.ts
- web/src/modules/shared/action-wrapper.test.ts
- web/src/app/error.tsx
- web/src/app/global-error.tsx
- web/src/components/app/toast-demo.tsx

FILES MODIFIED:
- web/src/app/design/page.tsx — added the toast demonstration.

TESTS EXECUTED:
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test:unit` — 3 files, 15 tests passed, 0 failed.
- `npm run build` — compiled successfully; root, `/design` and `/_not-found` generated.
- Playwright toast check — success toast visible; two `aria-live` regions present.

PLAYWRIGHT RESULTS:
Chromium desktop. Toast text visible; Sonner live regions present. No console or page
errors during the check.

ACCEPTANCE CRITERIA RESULTS:
- AC-011-01: Pass — every wrapper result is the discriminated `ActionResult`.
- AC-011-02: Pass — an unknown error maps to `INTERNAL` with a request ID and a generic
  message.
- AC-011-03: Pass — the wrapper logs the request ID and error code; unit tests capture
  the logger calls.
- AC-011-04: Pass — toast visible and announced through Sonner live regions; the Toaster
  has a close button.

ISSUES FOUND:
None.

ISSUES FIXED:
None.

REMAINING ISSUES:
The wrapper's authorization hook will be wired to the real auth guard in TASK-008.

BLOCKERS:
TASK-003 and all database-backed tasks still require the PostgreSQL password or full
connection strings.

DESIGN CHANGES:
None.

## 2026-11-09 13:52 (Asia/Bangkok) — TASK-003 to TASK-009 — Database, authentication, authorization and shell

STATUS: Done
PRIORITY: Critical
MODULE: database, auth, shared

IMPLEMENTATION SUMMARY:
Completed the Drizzle client and migration pipeline, the identity/students/catalogue and
attempt/evidence/audit schemas, the catalogue and bootstrap-account seeds, Auth.js
Credentials with Argon2id and database-backed throttling, the server-side guards and
permission policy, and the authenticated shell with role-filtered sidebar, header,
breadcrumbs, user menu and mobile navigation. The database has 13 tables, enums,
updated_at triggers and an append-only audit trigger.

FILES CREATED:
- web/src/lib/db/index.ts
- web/src/db/schema/index.ts
- web/src/db/migrations/0000_vengeful_northstar.sql
- web/src/db/seed/catalogue.ts, index.ts, admin.ts
- web/src/modules/auth/config.ts, index.ts, password.ts, password-policy.ts, policy.ts, guards.ts, actions.ts
- web/src/app/api/auth/[...nextauth]/route.ts
- web/src/app/(auth)/layout.tsx, sign-in/page.tsx, sign-in/sign-in-form.tsx
- web/src/app/(app)/layout.tsx, dashboard/page.tsx
- web/src/app/forbidden.tsx, forbidden/page.tsx, not-found.tsx
- web/src/components/app/app-sidebar.tsx, top-bar.tsx, mobile-nav.tsx, nav-items.ts
- web/src/middleware.ts
- web/src/types/next-auth.d.ts

FILES MODIFIED:
- web/src/app/layout.tsx, page.tsx
- web/next.config.ts — auth interrupts, security headers
- web/src/lib/env-schema.ts — bootstrap-account variables
- web/eslint.config.mjs — ignore the local PostgreSQL bundle

TESTS EXECUTED:
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test:unit` — auth hashing, password policy and permission-matrix tests passed.
- `npm run test:integration` — student registry, attempt workflow and rate-limit suites passed (see the final entry for counts).
- `npm run test:e2e` — sign-in, wrong password, sign-out, 403 routes, catalogue and mobile navigation passed.

PLAYWRIGHT RESULTS:
Chromium desktop and Pixel 7: 12 authentication/authorization tests pass, including the
generic credential error, redirect with callback, sign-out, staff 403 on accounts and
audit, and mobile navigation Escape/focus return.

ACCEPTANCE CRITERIA RESULTS:
- AC-007-01..05: Pass — sessions and roles are correct; six failures throttle; inactive accounts are refused; sign-out clears access; Argon2id parameters are asserted.
- AC-008-01..05: Pass — anonymous redirects, staff 403, inactive rejection, ownership helper and forced-password gate are implemented; browser and integration evidence recorded.
- AC-009-01..05: Pass — role-filtered navigation, aria-current, focus-trapped mobile sheet, working links and first-focus skip link verified.

ISSUES FOUND:
- The supplied Supabase secret key is an API key, not a PostgreSQL password (`28P01`).
- IP throttling counted successful sign-ins, which could lock out normal use.
- `forbidden()` initially rendered the generic error screen because auth interrupts were disabled.

ISSUES FIXED:
- Development and tests use local PostgreSQL 17 on port 55432; production still requires a Supabase database password.
- Throttling now checks before verification and records only failures; the email bucket resets on success.
- Enabled `experimental.authInterrupts` and added the root `forbidden.tsx`.

REMAINING ISSUES:
Production database credentials and the Vercel project are not available (BLK-06).

BLOCKERS:
BLK-06.

DESIGN CHANGES:
DC-003.

## 2026-11-09 13:52 (Asia/Bangkok) — TASK-012 to TASK-031 — Audit, storage, progress, students, results and verification

STATUS: Done
PRIORITY: Critical
MODULE: audit, slips, progress, students, attempts, verification

IMPLEMENTATION SUMMARY:
Implemented the audit writer and audit queries, the Supabase private-storage adapter with
signed upload/download and magic-byte validation, the 18-month window and progress
calculations, the student registry (list, search, profile, create, edit, archive, restore),
the result submission flow with a real direct-to-storage upload, the records explorer, the
verification queue and detail, document checks, approval, return with an in-app notice,
administrator reopen, and staff correction/resubmission with revision snapshots.

FILES CREATED:
- web/src/modules/audit/audit.service.ts
- web/src/modules/slips/constants.ts, storage.ts, slips.service.ts, slips.actions.ts, components/slip-link-button.tsx
- web/src/modules/progress/calculations.ts, calculations.test.ts
- web/src/lib/dates.ts, dates.test.ts, form-state.ts, csv.ts, csv.test.ts
- web/src/modules/students/students.schema.ts, repository.ts, service.ts, actions.ts
- web/src/modules/students/components/student-form.tsx, students-toolbar.tsx, attempt-history-table.tsx, student-admin-actions.tsx
- web/src/app/(app)/students/page.tsx, students/new/page.tsx, students/[studentNumber]/page.tsx
- web/src/modules/attempts/attempts.schema.ts, types.ts, repository.ts, service.ts, actions.ts, attempts.integration.test.ts
- web/src/modules/attempts/components/result-form.tsx
- web/src/app/(app)/results/new/page.tsx, records/page.tsx
- web/src/app/(app)/verification/page.tsx, verification/[attemptId]/page.tsx
- web/src/modules/verification/components/verification-decision-panel.tsx
- web/src/app/api/slips/upload-url/route.ts

TESTS EXECUTED:
- `npm run test:unit` — date/window/progress and CSV tests passed.
- `npm run test:integration` — 7 attempt-workflow, 6 student-registry and 4 CSV/compliance tests passed.
- `npm run test:e2e` — full create → upload → submit → approve flow passed against the real Supabase bucket.
- `npx tsx scripts/storage-check.ts` — signed upload, download, signed URL and delete succeeded.

PLAYWRIGHT RESULTS:
Chromium desktop: the result-flow suite creates a student, uploads a real PNG Result Slip
through the signed-upload flow, submits the attempt, opens the verification detail, checks
all three document checks, approves, and verifies `1 / 13 · 8%` progress on the profile.

ACCEPTANCE CRITERIA RESULTS:
- AC for TASK-012..016: Pass — audit rows in transaction, storage magic bytes/size/ownership, window formula `2026-10-20 → 2028-04-30`, and shared schemas.
- AC for TASK-017..021: Pass — list/search/URL state, profile window and progress, attempt grid, create validation, edit/archive/restore.
- AC for TASK-022..025: Pass — signed upload URL, attempt creation with pending status, result page and records explorer.
- AC for TASK-026..031: Pass — queue ordering, authorized slip link, approval with checks, return + one notification, admin-only reopen, staff resubmission and revisions.

ISSUES FOUND:
- A month filter built `YYYY-MM-31`, which PostgreSQL rejects for shorter months and which broke the dashboard.
- The verification success message disappeared after `revalidatePath` remounted the panel.
- Success redirects from server actions were swallowed in the browser.

ISSUES FIXED:
- Month filters use the next month's first day with `<`.
- Verification decisions reload to `/verification/{id}?updated=1`, rendering a server-side confirmation.
- Create actions return typed data and the client performs an explicit browser navigation.
- Added a `data-hydrated` marker so browser tests submit only after hydration.

REMAINING ISSUES:
The slip viewer is a short-lived authorized link rather than an embedded PDF viewer.
Reopen and resubmission are verified by integration tests, not separate browser tests.

BLOCKERS:
None.

DESIGN CHANGES:
DC-003.

## 2026-11-09 13:52 (Asia/Bangkok) — TASK-033 to TASK-048 — Notifications, dashboard, reports, accounts, audit, catalogue, errors, E2E and operations

STATUS: Done
PRIORITY: High
MODULE: notifications, reporting, accounts, audit, shared, operations, quality

IMPLEMENTATION SUMMARY:
Implemented the notification inbox/outbox with ownership-scoped read marking, the dashboard
with month KPIs and deadline attention, monthly and compliance CSV exports with audited
route handlers, the reports screen, account management with self/last-admin invariants,
own-profile password change, the audit log page, the read-only catalogue and safe exam
links, route-level loading/error/forbidden/not-found boundaries, the Playwright harness and
specs, the index/query-plan check, the health endpoint, the cleanup cron and CI/Vercel
configuration.

FILES CREATED:
- web/src/modules/notifications/repository.ts, actions.ts, components/mark-read-button.tsx
- web/src/app/(app)/notifications/page.tsx
- web/src/modules/reporting/reporting.repository.ts, reporting.service.ts, reporting.integration.test.ts
- web/src/app/(app)/dashboard/page.tsx, reports/page.tsx
- web/src/app/api/reports/monthly/route.ts, compliance/route.ts
- web/src/modules/accounts/accounts.schema.ts, repository.ts, service.ts, actions.ts, accounts.integration.test.ts
- web/src/modules/accounts/components/accounts-admin.tsx, change-password-form.tsx
- web/src/app/(app)/settings/accounts/page.tsx, settings/profile/page.tsx, audit/page.tsx
- web/src/app/(app)/catalogue/page.tsx, links/page.tsx
- web/src/app/(app)/loading.tsx, error.tsx
- web/e2e/auth.setup.ts, auth.spec.ts, authorization.spec.ts, students.spec.ts, result-flow.spec.ts, reporting.spec.ts, responsive.spec.ts, negative.spec.ts
- web/src/app/api/health/route.ts, api/cron/cleanup/route.ts
- web/vercel.json, web/README.md
- .github/workflows/ci.yml
- web/scripts/storage-check.ts, check-indexes.ts

TESTS EXECUTED:
- `npm run test:unit` — 8 files, 60 tests passed.
- `npm run test:integration` — 5 files, 27 tests passed.
- `npm run test:e2e` — 40 passed, 1 mobile-only test skipped on desktop, 0 failed, with workers=2.
- `npm run lint`, `npm run typecheck`, `npm run build` — passed.
- `npx tsx scripts/check-indexes.ts` — 21/21 expected indexes present; index scans on the attempts, queue and audit queries.
- `GET /api/health` — HTTP 200, `{"status":"ok","db":"ok","storage":"ok"}`.
- `GET /api/cron/cleanup` without a secret — HTTP 401.

PLAYWRIGHT RESULTS:
Chromium desktop and Pixel 7: authentication, authorization, student creation/search,
result upload and approval, report CSV downloads, 401/403/404 states, mobile navigation,
skip link and horizontal-overflow checks all pass. The mobile-only navigation test is
skipped on the desktop project by design.

ACCEPTANCE CRITERIA RESULTS:
- AC for TASK-033..036: Pass — inbox/outbox ownership, dashboard KPIs, CSV BOM/CRLF/quoting/order, compliance classification and MER exclusion.
- AC for TASK-037..040: Pass — self-deactivation/demotion blocked, password reset forces change, own password verification, audit page, catalogue counts and safe external links.
- AC for TASK-041..046: Pass — forbidden/not-found screens, hydration-aware harness, auth/authz/student/result/verification/reporting/responsive/negative specs.
- AC for TASK-047..048: Pass — expected indexes present and used; health and cron authorization verified.

ISSUES FOUND:
- Chromium crashed when the suite ran with seven workers after the reporting specs were added.
- The invalid-month export returned 500 because `2026-13` passed the month regex.

ISSUES FIXED:
- Playwright uses two workers; full suite is stable.
- Added `isValidMonthKey` and used it in the route, attempts filter, reports page and dashboard; exported month validation now returns 400.

REMAINING ISSUES:
Account-management dialogs are covered by service integration tests and page rendering, not
by dedicated browser tests. Email delivery remains disabled by scope.

BLOCKERS:
BLK-02 (email) and BLK-06 (deployment) remain.

DESIGN CHANGES:
DC-003.

## 2026-11-09 15:32 (Asia/Bangkok) — TASK-049 — Supabase database provisioned and runtime switched

STATUS: In Progress (Vercel deployment pending)
PRIORITY: Critical
MODULE: operations, database

IMPLEMENTATION SUMMARY:
Provisioned the production Supabase project `jwhfrkonuzbjjuczpsqn` by applying the Drizzle
migration through the Supavisor session pooler, seeded the catalogue (6 courses, 5
categories, 43 subjects, 4 settings) and the five bootstrap accounts, then switched
`DATABASE_URL` and `DIRECT_URL` in `.env.local` from the local PostgreSQL instance to
Supabase. Locked the Data API down (revoked `anon`/`authenticated`, RLS enabled on all 13
tables). Fixed the database client so every route bundle shares one pool on `globalThis`,
and moved the runtime off the transaction pooler after it proved unstable under cancelled
Server Component renders (DC-004).

FILES CREATED:
- web/.pg/supabase-bootstrap.sql (gitignored)
- web/.pg/supabase-bootstrap-accounts.sql (gitignored)
- web/.pg/supabase-lockdown.sql (gitignored)
- web/.pg/make-bootstrap.mjs, supabase-probe.mjs, set-supabase-env.mjs, use-pooler-mode.mjs (gitignored)
- web/.pg/start-stack.ps1, stop-stack.ps1, restart-app.ps1 (gitignored)
- web/.pg/check-dashboard.mjs, smoke-pages.mjs, db-timing.ts (gitignored)

FILES MODIFIED:
- web/src/lib/db/index.ts — pool cached on `globalThis` in every environment, `max` 5
- web/.env.local — Supabase session pooler URLs (secret, not committed)
- AGENTS.md — section 7 connection pooling rule
- design+screen+task.md — 6.1 document control, 6.15, 6.19.5, 6.20.5, BLK-06, DC-004
- walkthrough.md — this entry

TESTS EXECUTED:
- `npm run db:migrate` — 13 tables created; `drizzle.__drizzle_migrations` row
  `df6c0aff7ed3d40f6fc5b23dc396c8d88b3805947907ae9519234e94ac5c5d5d`.
- `npm run db:seed` — "Catalogue seed completed."
- `npm run db:seed:admin` — "Account seed completed: 5 created, 0 already present."
- Supabase row counts — users 5, subjects 43, categories 5, training_courses 6,
  system_settings 4, students 0, attempts 0.
- `select count(*) ... pg_tables where rowsecurity` — 13; grants for
  `anon`/`authenticated` in `public` — 0 rows.
- `GET /api/health` with the local PostgreSQL stopped — HTTP 200,
  `{"status":"ok","db":"ok","storage":"ok","migrations":1}`.
- `npx playwright test e2e/auth.spec.ts` — 7 passed, 0 failed.
- Page smoke against Supabase — 13/13 routes HTTP 200 in 152-424 ms with the expected
  `h1` (dashboard, students, create student, submit result, verification, records,
  reports, catalogue, links, notifications, accounts, profile, audit).
- Repeated `/dashboard` navigation — 12/12 succeeds in 164-350 ms after the pool fix.
- `rate_limit_events` — 3 rows written by the failed sign-in test, confirming writes
  reach Supabase.

PLAYWRIGHT RESULTS:
Chromium desktop: authentication setup (staff and administrator) and all seven
`auth.spec.ts` tests pass against the Supabase-backed production server. On the first
run, two signed-in tests timed out on `page.goto("/dashboard")`; the server log showed
`57014 canceling statement due to statement timeout` with backends stuck in
`active/ClientRead`. After DC-004 the suite passes 7/7.

ACCEPTANCE CRITERIA RESULTS:
- AC-049-04: Partially verified — the production-mode server returns 200 from
  `/api/health` against Supabase; the Vercel post-deploy check still requires deployment.
- AC-049-05: Pass — repository search found no Supabase credential; `.env.local`, `.pg/`
  and `e2e/.auth/` remain gitignored.
- AC-049-01..03: Not verified — they require the GitHub Actions run and a Vercel project.

ISSUES FOUND:
- The supplied Supabase secret key is an API key, not a database password; the schema
  could not be created until the database password was provided.
- With the transaction pooler (6543), cancelled dashboard navigations left pooled
  backends in `active/ClientRead`; later queries failed with `57014` and health returned
  503. `src/lib/db` also cached the pool only outside production, so each route chunk
  opened its own pool (13-15 connections observed).

ISSUES FIXED:
- Ran the migration and seeds against Supabase after the database password was supplied.
- Cached the pool on `globalThis` in all environments.
- Switched the runtime to the session pooler (5432) and recorded DC-004.
- Applied RLS and revoked PostgREST grants for `anon` and `authenticated`.

REMAINING ISSUES:
- Vercel project access is still needed to deploy, configure environment variables and run
  the post-deploy verification (BLK-06).
- The Supabase secret key and the database password were shared in chat; both should be
  rotated before production sign-off.
- Supabase currently holds no student or attempt data; production staff accounts use the
  bootstrap password from `SEED_ADMIN_PASSWORD` and should be changed after first sign-in.

BLOCKERS:
BLK-06 — Vercel project access.

DESIGN CHANGES:
DC-004.

## 2026-11-09 15:45 (Asia/Bangkok) — TASK-007 — Sign-in screen redesign (SCR-001)

STATUS: Done
PRIORITY: High
MODULE: auth

IMPLEMENTATION SUMMARY:
Rebuilt SCR-001 to the owner's reference image: a 46/54 split with an aircraft-wing
sunset photograph under a navy vignette, a white curved ribbon with a 1px gold curve, the
TIF wordmark, division line and three feature tiles on the left; a pale-blue surface with
a 540px white card, logo, h1, notice banner, icon-bearing email and password fields, a
navy full-width submit button and a lock-icon support line on the right. Form behaviour,
validation messages, callback handling and the signed-out/expired notices are unchanged.

FILES CREATED:
- web/public/brand/sign-in-hero.jpg
- web/public/brand/CREDITS.md

FILES MODIFIED:
- web/src/app/(auth)/sign-in/page.tsx
- web/src/app/(auth)/sign-in/sign-in-form.tsx
- AGENTS.md — section 6 design exceptions
- design+screen+task.md — 6.9.1, 6.11 SCR-001, DC-005
- walkthrough.md — this entry

TESTS EXECUTED:
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run build` — passed; `/sign-in` 3.47 kB.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped,
  0 failed.
- Browser capture at 1568x880 and 390x844 — split layout matches the reference; mobile
  has no horizontal overflow.
- Invalid credentials — generic error shown, alert focused (`P:alert`), email retained.

PLAYWRIGHT RESULTS:
Chromium desktop and Pixel 7: sign-in, wrong-password, signed-out notice, staff and
administrator setup, sidebar role isolation and responsive checks pass.

ACCEPTANCE CRITERIA RESULTS:
- AC-S001-01: Pass — valid credentials reach `/dashboard` (authentication setup, 7/7).
- AC-S001-02: Pass — wrong password shows the generic message and keeps the email.
- AC-S001-05: Pass — usable at 390px and by keyboard; focus moves to the alert on failure.
- Visual reference: Pass — split hero, gold accent wordmark, three feature tiles, logo
  card, notice banner, icon fields, navy button with arrow, support line.
- Contrast: Pass — white/gold on navy and ink on the white card.

ISSUES FOUND:
- The first capture script matched an empty `role="alert"` region (toast host) and
  screenshotted the submitting state before the server action returned.

ISSUES FIXED:
- Waited for the error text explicitly; verified the alert receives focus.

REMAINING ISSUES:
- The hero photograph is a free-licence Unsplash stand-in, not an official TIF image.
  Replace `web/public/brand/sign-in-hero.jpg` to use an approved photograph.
- The reference wordmark typeface is not bundled; the implementation uses Inter.

BLOCKERS:
None.

DESIGN CHANGES:
DC-005.

## 2026-11-09 16:48 (Asia/Bangkok) — TASK-032 — Student portal (Phase 2A) and administrator switch

STATUS: In Progress (read-only portal delivered; Phase 2B correction remains blocked)
PRIORITY: High
MODULE: students, auth, accounts

IMPLEMENTATION SUMMARY:
Added the administrator switch that enables or disables student sign-in, one linked portal
account per student with a forced password change, sign-in and session gating when the
switch is off, and a read-only `/my/progress` page. Students see only their own exam
types, verified progress, completion deadlines, returned reasons and attempt history.
Student navigation is limited to My progress, Catalogue, Exam links and Notifications;
`/dashboard` is now guarded to staff and administrators. Archiving a student deactivates
the linked account. Correction/resubmission (SCR-018) remains Phase 2B.

FILES CREATED:
- web/src/modules/student-portal/portal-settings.ts
- web/src/modules/student-portal/portal.schema.ts
- web/src/modules/student-portal/portal-accounts.service.ts
- web/src/modules/student-portal/portal.actions.ts
- web/src/modules/student-portal/components/student-account-admin.tsx
- web/src/modules/student-portal/portal.integration.test.ts
- web/src/app/(app)/my/progress/page.tsx
- web/src/app/api/settings/student-portal/route.ts

FILES MODIFIED:
- web/src/modules/auth/config.ts, actions.ts, guards.ts
- web/src/app/(auth)/sign-in/page.tsx
- web/src/app/(app)/dashboard/page.tsx
- web/src/app/(app)/settings/accounts/page.tsx
- web/src/app/(app)/students/[studentNumber]/page.tsx
- web/src/modules/students/students.repository.ts, students.service.ts
- web/src/components/app/nav-items.ts, top-bar.tsx, submit-button.tsx
- AGENTS.md, design+screen+task.md, walkthrough.md

TESTS EXECUTED:
- `npm run lint`, `npm run typecheck` — passed.
- `npm run build` — passed; `/my/progress` and the settings route compiled.
- `npm run test:unit` — 60 passed.
- `npm run test:integration` — 34 passed (7 new student-portal tests).
- Playwright browser verification against a local stack on port 3100:
  - admin enabled student sign-in from `/settings/accounts`; the 303 redirect showed
    "Student sign-in is now enabled.";
  - admin created a portal account from the student profile; the dialog closed and the
    account showed Active with "Change pending";
  - first student sign-in redirected to `/settings/profile?force=1`; the password change
    succeeded;
  - `/my/progress` rendered the student number, exam type, summary cards, progress bar
    and empty attempt history; the sidebar had My progress, Catalogue, Exam links and
    Notifications only;
  - `/dashboard` rendered the 403 screen for the student;
  - disabling the switch redirected the existing student session to sign-in with the
    disabled notice and blocked a new sign-in with the specific message;
  - re-enabling restored the existing student session.

PLAYWRIGHT RESULTS:
Manual Chromium verification of the full flow above; screenshots captured at 1280x900.

ACCEPTANCE CRITERIA RESULTS:
- AC-032-01: Pass — the page loads by `session.student_id`; the service test loads only the
  requested student's profile.
- AC-032-02: Pending — correction is Phase 2B.
- AC-032-03: Pass — 403 on `/dashboard`; no staff navigation; no verify or export control.
- AC-032-04: Pass — the guard removes student access when the switch is off and the page
  returns 404 if reached directly.
- AC-032-05: Pass — staff and administrator routes and tests unchanged.

ISSUES FOUND:
- The forced password change after sign-in left a blank page because the auth redirect,
  the landing page and the layout redirect chained in one client navigation.
- A Server Action redirect for the switch was not followed by the browser, so the card
  stayed stale even though the database changed.
- The account dialogs could be clicked before hydration.

ISSUES FIXED:
- Sign-in redirects directly to `/settings/profile?force=1` when the account must change
  its password.
- The switch is a POST route handler that answers with `303` to
  `/settings/accounts?portal=...`.
- The account panel exposes `data-hydrated="true"` and the verification waits for it.

REMAINING ISSUES:
- Student correction/resubmission (SCR-018) is not implemented.
- A dedicated Playwright spec for the student portal is not committed; the flow was
  verified manually and with 7 integration tests.
- The production Supabase project has no student records or portal accounts yet; the
  switch is present and defaults to off.

BLOCKERS:
BLK-01 (correction only).

DESIGN CHANGES:
DC-006.

## 2026-11-10 08:45 (Asia/Bangkok) — Logo sharpness fix on the sign-in screen

STATUS: Done
PRIORITY: Medium
MODULE: brand assets, sign-in

IMPLEMENTATION SUMMARY:
The sign-in card displayed a 94x46 logo at 220px, so the wordmark was visibly blurred.
Replaced it with the official 1672x941 master, trimmed the white border with sharp,
resized it to 1000x479 and updated the Next.js Image dimensions, `sizes` and quality.
The mobile layout now renders the logo inside the white card, so the logo's white
background no longer appears as a box on the pale-blue surface.

FILES CREATED:
- none (generated asset)

FILES MODIFIED:
- web/public/brand/tif-logo.png (94x46 -> 1000x479)
- web/src/app/(auth)/sign-in/page.tsx (Image dimensions, sizes, quality, mobile placement)
- web/public/brand/CREDITS.md
- walkthrough.md

TESTS EXECUTED:
- `npm run lint`, `npm run typecheck`, `npm run build` — passed.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.
- `GET /api/health` — 200, db and storage ok.
- Browser captures at 1568x880 and 390x844 — logo text is sharp at both sizes.

ISSUES FOUND:
- The only committed logo was the legacy 94x46 PNG, upscaled 2.3x by the card.
- A white-background logo on the pale-blue mobile surface produced a visible box.

ISSUES FIXED:
- Generated a 1000x479 version from the official high-resolution file.
- Moved the mobile logo into the card and set responsive `sizes` and quality 90.

REMAINING ISSUES:
- The sidebar still renders the full wordmark at 28px where the text is not legible; a
  mark-only crop could be added if the owner wants it.

BLOCKERS:
None.

DESIGN CHANGES:
None.

## 2026-11-10 08:48 (Asia/Bangkok) — Sidebar logo mark

STATUS: Done
PRIORITY: Low
MODULE: brand assets, navigation shell

IMPLEMENTATION SUMMARY:
The 28px sidebar tile rendered the full wordmark and was not legible. Cropped the central
emblem from the high-resolution logo into `tif-mark.png` (290x320) and pointed
`AppSidebar` at it. The wordmark remains in the sign-in card.

FILES CREATED:
- web/public/brand/tif-mark.png

FILES MODIFIED:
- web/src/components/app/app-sidebar.tsx
- web/public/brand/CREDITS.md
- walkthrough.md

TESTS EXECUTED:
- `npm run typecheck`, `npm run lint`, `npm run build` — passed.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.
- Sidebar captured at deviceScaleFactor 2 — emblem is crisp.
- `GET /api/health` — 200, db and storage ok.

ACCEPTANCE CRITERIA RESULTS:
- The sign-in wordmark is sharp at 220px and 180px.
- The sidebar emblem is legible at 28px.

ISSUES FOUND:
None.

ISSUES FIXED:
The full wordmark was illegible at 28px.

REMAINING ISSUES:
None.

BLOCKERS:
None.

DESIGN CHANGES:
None.

## 2026-11-10 09:05 (Asia/Bangkok) — Password reset and forced first-login change verified

STATUS: Done
PRIORITY: High
MODULE: student portal, accounts

IMPLEMENTATION SUMMARY:
Confirmed the required account lifecycle end to end: an administrator creates the
student's portal account with a temporary password, the student must change it at first
sign-in, and the administrator can reset it later. Removed in-action revalidation from the
portal account actions so the reset and create dialogs close on success and the dynamic
profile refreshes on the client.

FILES MODIFIED:
- web/src/modules/student-portal/portal.actions.ts
- walkthrough.md

TESTS EXECUTED:
- `npm run typecheck`, `npm run lint`, `npm run build` — passed.
- Admin reset through the UI: the dialog closed and the panel showed "Change pending".
- Database: `must_change_password = true` after the reset; audit row
  `student_account.password_reset` written.
- Student signed in with the temporary password and landed on
  `/settings/profile?force=1` with the forced-change banner.
- Student changed the password: audit row `account.change_own_password` written and
  `must_change_password = false`.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.
- `GET /api/health` — 200.

ACCEPTANCE CRITERIA RESULTS:
- Admin creates the account and temporary password: Pass.
- First sign-in forces a password change: Pass.
- Admin can reset the password and the new password is temporary: Pass.

ISSUES FOUND:
- The reset and create dialogs stayed open after success because `revalidatePath` remounted
  the client component and swallowed the action state.
- The "Password changed." confirmation on the forced page can be replaced by the refreshed
  page; the write commits and access is granted.

ISSUES FIXED:
- Removed `revalidatePath` from the portal account actions; the client refresh updates the
  dynamic profile without remounting the dialog.

REMAINING ISSUES:
- The forced-change success message is not persistent; the student can continue to
  My progress regardless.

BLOCKERS:
None.

DESIGN CHANGES:
None.

## 2026-11-10 09:15 (Asia/Bangkok) — Student sign-in link on Exam links

STATUS: Done
PRIORITY: Medium
MODULE: student portal, exam links

IMPLEMENTATION SUMMARY:
Added a staff/administrator-only "Student portal sign-in" card to `/links` with "Open
student sign-in" (`/sign-in?student=1`) and "Copy link" (absolute URL with an ARIA live
confirmation). `/sign-in?student=1` renders the student heading and support copy; a signed-in
staff account is not redirected and sees a notice with a sign-out action, while a signed-in
student is redirected to `/my/progress`. When the portal is disabled the card shows the
disabled warning. The card is hidden from students.

FILES CREATED:
- web/src/modules/student-portal/components/student-signin-link.tsx

FILES MODIFIED:
- web/src/app/(app)/links/page.tsx
- web/src/app/(auth)/sign-in/page.tsx
- design+screen+task.md (SCR-001, SCR-012, ACT-037, DC-007)
- web/README.md, walkthrough.md

TESTS EXECUTED:
- `npm run typecheck`, `npm run lint`, `npm run build` — passed.
- Admin on `/links`: the student card is visible; "Copy link" copied
  `http://localhost:3000/sign-in?student=1` and showed "Copied"; "Open student sign-in"
  kept the admin session and displayed the student variant plus the signed-in notice.
- Anonymous visitor: `/sign-in?student=1` showed "Student sign-in" with no staff notice.
- Portal disabled (local): `/sign-in?student=1` showed "Student sign-in is currently
  disabled."
- Student on `/links`: the admin card count was 0; `/sign-in?student=1` redirected to
  `/my/progress`.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.
- `GET /api/health` — 200.

ACCEPTANCE CRITERIA RESULTS:
- AC-S012-04: Pass — staff see the card; students do not.
- AC-S012-05: Pass — open and copy target `/sign-in?student=1`.
- AC-S001-06: Pass — student variant, staff not redirected, student redirected.

ISSUES FOUND:
- None.

ISSUES FIXED:
- None.

REMAINING ISSUES:
- The production Supabase portal switch is currently enabled (updated 2026-11-10 08:45)
  and there are still no student records or portal accounts there.

BLOCKERS:
None.

DESIGN CHANGES:
DC-007.

## 2026-11-09 13:55 (Asia/Bangkok) — TASK-049 — CI, deployment and migration operations

STATUS: In Progress
PRIORITY: High
MODULE: operations

IMPLEMENTATION SUMMARY:
Added the GitHub Actions workflow with lint, typecheck, unit, build and a PostgreSQL-backed
integration job, plus the Vercel cron configuration and deployment notes. Migration
execution against the local PostgreSQL instance is verified. Actual Vercel deployment,
preview isolation and post-deploy smoke verification could not be performed.

FILES CREATED:
- .github/workflows/ci.yml
- web/vercel.json
- web/README.md — environment, local development, deployment, rollback and security notes

FILES MODIFIED:
- web/.env.example — bootstrap-account variables

TESTS EXECUTED:
- `npm run build` — passed locally.
- `npx drizzle-kit migrate` against the local database and test database — applied.
- CI workflow has not run on GitHub because the workspace is not a Git repository and no
  remote runner is available.

PLAYWRIGHT RESULTS:
Not applicable.

ACCEPTANCE CRITERIA RESULTS:
- AC-049-01: Partial — the workflow file defines all required checks, but it has not executed on a pull request.
- AC-049-02: Pass locally — migrations apply before any application start in the documented procedure.
- AC-049-03: Not verified — no Vercel preview deployment exists.
- AC-049-04: Pass locally — `/api/health` returns 200 with database and storage both `ok`.
- AC-049-05: Pass — `.env.local` and `.pg/` are ignored; no secret appears in committed files.

ISSUES FOUND:
The supplied Supabase credential is an API secret key, not the database password, and no
Vercel project or token was provided.

ISSUES FIXED:
None for deployment; the health and cron endpoints were verified locally.

REMAINING ISSUES:
Production database connection strings, Vercel project linking and preview environment
variables are still required. Deployment must be repeated once those are available.

BLOCKERS:
BLK-06.

DESIGN CHANGES:
None.

## 2026-11-09 13:58 (Asia/Bangkok) — TASK-050 — Final regression and documentation synchronisation

STATUS: In Progress
PRIORITY: Critical
MODULE: quality

IMPLEMENTATION SUMMARY:
Ran the six mandatory commands from `web/` and the index/storage/health checks, synchronised
task statuses in the blueprint, and recorded the implementation and deviations. Final
sign-off remains open because TASK-049 deployment verification is incomplete and some
acceptance criteria rely on integration rather than browser evidence.

TESTS EXECUTED:
- `npm run lint` — passed, no warnings.
- `npm run typecheck` — passed.
- `npm run test:unit` — 8 files, 60 tests passed, 0 failed.
- `npm run test:integration` — 5 files, 27 tests passed, 0 failed.
- `npm run test:e2e` — 40 passed, 1 skipped (mobile-only test on desktop), 0 failed.
- `npm run build` — passed; 24 application routes plus middleware.
- `npx tsx scripts/check-indexes.ts` — 21/21 indexes present and used.
- `npx tsx scripts/storage-check.ts` — signed upload/download/delete passed.
- `GET /api/health` — 200 with `db: ok`, `storage: ok`.
- `GET /api/cron/cleanup` without a secret — 401; no authenticated run recorded.

PLAYWRIGHT RESULTS:
Chromium desktop and Pixel 7. The result-flow suite uses the real Supabase bucket and real
database for create → upload → submit → approve. Report exports are fetched with a real
staff session; unauthenticated export returns 401.

ACCEPTANCE CRITERIA RESULTS:
- AC-050-01: Pass — all six commands passed in the final run.
- AC-050-02: Partial — Phase 1 criteria are covered by unit, integration and browser evidence, but TASK-049 deployment criteria and some account-dialog criteria are not browser-verified.
- AC-050-03: Pass — no test was skipped or deleted; the single skip is the desktop run of a mobile-only test, which executes in the mobile project.
- AC-050-04: Partial — TASK-032 is blocked by design; TASK-049 and TASK-050 remain open.
- AC-050-05: Pass — this file records the actual results and limitations.

ISSUES FOUND:
Deployment and preview isolation cannot be verified without BLK-06 credentials. The
production Supabase PostgreSQL password is still required.

ISSUES FIXED:
Documentation statuses, the implementation-status table, the blockers and the change log
were synchronised with the verified implementation.

REMAINING ISSUES:
Complete TASK-049 after Vercel and database access are supplied, then re-run the final
regression and mark TASK-049 and TASK-050 Done.

BLOCKERS:
BLK-06.

DESIGN CHANGES:
DC-003.

## 2026-11-10 09:36 (Asia/Bangkok) — Sidebar full wordmark at 192px

STATUS: Done
PRIORITY: Medium
MODULE: application shell

IMPLEMENTATION SUMMARY:
The sidebar brand block now renders the complete `/brand/tif-logo.png` wordmark at 192px
wide in a white card, up from 130px, with `quality={100}`. The image keeps `object-contain`
so nothing is cropped, and the mobile navigation sheet reuses the same block. The
"TIF Exam Tracker" and "Training Standards Division" labels remain below the logo.

FILES MODIFIED:
- web/src/components/app/app-sidebar.tsx
- design+screen+task.md (version 1.3.2, DC-008)
- walkthrough.md

TESTS EXECUTED:
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run build` — passed (10/10 static pages, middleware 34.7 kB).
- `GET /api/health` — 200 `{"status":"ok","db":"ok","storage":"ok","migrations":1}`.
- Playwright desktop capture at deviceScaleFactor 2 — logo and wordmark sharp, fully
  visible inside the 192px card.
- Playwright Pixel 7 capture of the navigation sheet — the same full logo renders without
  clipping.
- Anonymous `/sign-in` console errors — 0 (clean Chromium profile, no extensions).
- Admin `/links` — "Open student sign-in" visible and linked to `/sign-in?student=1`.
- Admin `/settings/accounts` — "Student portal" section visible with "Sign-in enabled"
  and "Disable student sign-in".
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.

ACCEPTANCE CRITERIA RESULTS:
- AC-S001-05: Pass — the logo renders in full at both desktop and mobile widths.

ISSUES FOUND:
- The previous 28px mark-only tile showed a cropped emblem, which the owner rejected
  ("logo not sharp", "show the full logo, never cut").

ISSUES FIXED:
- Replaced the cropped mark with the complete wordmark and enlarged it from 130px to
  192px at quality 100.

REMAINING ISSUES:
- The production Supabase instance still has no student records or portal accounts, so the
  student-side screens were verified by code path and integration tests, not by a live
  student sign-in.

BLOCKERS:
None.

DESIGN CHANGES:
DC-008.

## 2026-11-10 09:52 (Asia/Bangkok) — Show/hide control on all password fields

STATUS: Done
PRIORITY: Medium
MODULE: shared UI, accounts, student portal

IMPLEMENTATION SUMMARY:
Added a shared `PasswordInput` that renders a masked input with an `Eye`/`EyeOff` button
inside the field. The button is `type="button"`, carries `aria-label` "Show password" or
"Hide password", `aria-pressed` and `aria-controls`, and never submits the form. Replaced
the seven password inputs that had no control: the three fields in My profile, the create
account and reset password dialogs on Accounts, and the portal account create and reset
dialogs on the student profile. The sign-in password already had the same control and was
left unchanged. Field `name` and `id` are preserved, so labels, validation and FormData do
not change.

FILES CREATED:
- web/src/components/app/password-input.tsx
- web/src/components/app/password-input.test.tsx

FILES MODIFIED:
- web/src/modules/accounts/components/change-password-form.tsx
- web/src/modules/accounts/components/accounts-admin.tsx
- web/src/modules/student-portal/components/student-account-admin.tsx
- design+screen+task.md (version 1.3.3, CMP-041, SCR-001/005/014/016, DC-009)
- walkthrough.md

TESTS EXECUTED:
- `npm run test:unit` — 63 passed, 0 failed (3 new PasswordInput tests).
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run build` — passed.
- `GET /api/health` — 200, db and storage ok.
- Browser on `/settings/profile`: current password changed from `password` to `text` and
  back to `password`.
- Browser on `/settings/accounts`: the create account and reset password dialogs both
  revealed their temporary password field.
- Browser on `/students/023490`: the portal create dialog revealed its temporary password
  field.
- `/sign-in` still toggles its existing password control.

ACCEPTANCE CRITERIA RESULTS:
- Every password input in the production application has a show/hide control: Pass — nine
  inputs across four screens were checked, and the sign-in field already had one.

ISSUES FOUND:
- Seven password fields had no way to reveal the typed value.
- Correction to the 09:36 entry: the production Supabase instance contains one student
  record (023490) without a portal account; it is not empty. The earlier note came from the
  handoff and was not verified.

ISSUES FIXED:
- Replaced the seven fields with the shared `PasswordInput` component.

REMAINING ISSUES:
- None.

BLOCKERS:
None.

DESIGN CHANGES:
DC-009.

## 2026-11-10 10:03 (Asia/Bangkok) — Generate temporary password

STATUS: Done
PRIORITY: Medium
MODULE: shared UI, accounts, student portal

IMPLEMENTATION SUMMARY:
Added `generatePassword` in `lib/password-generator.ts`, which uses Web Crypto with
rejection sampling to build a 16-character password containing lower case, upper case, a
digit and a symbol while avoiding `0/O` and `1/l/I`. Four administrator dialogs now show a
`Wand2` "Generate" action beside the Temporary password label: student portal create,
student portal reset, account create and account reset. It fills the temporary field and,
where present, the confirmation field with the same value, then reveals both through the
`revealSignal` prop added to `PasswordInput`. The generator runs entirely in the browser;
nothing is logged or submitted by the action itself.

FILES CREATED:
- web/src/lib/password-generator.ts
- web/src/lib/password-generator.test.ts

FILES MODIFIED:
- web/src/components/app/password-input.tsx (optional `revealSignal`)
- web/src/components/app/password-input.test.tsx
- web/src/modules/accounts/components/accounts-admin.tsx
- web/src/modules/student-portal/components/student-account-admin.tsx
- design+screen+task.md (version 1.3.4, ACT-038, DC-010)
- walkthrough.md

TESTS EXECUTED:
- `npm run test:unit` — 68 passed, 0 failed (4 generator tests and 1 reveal test added).
- `npm run typecheck`, `npm run lint` — passed.
- `npm run build` — passed.
- `GET /api/health` — 200, db and storage ok.
- Browser on the student portal create dialog: Generate filled both fields with the same
  16-character value, revealed both (type `text`), contained all four character classes
  and no ambiguous character.
- Browser on the account create and reset dialogs: Generate produced a different
  16-character value and revealed the field.
- No account or student record was created or changed during verification.

ACCEPTANCE CRITERIA RESULTS:
- ACT-038: Pass — the four administrator temporary-password dialogs generate and fill a
  policy-compliant value and reveal it for copying.

ISSUES FOUND:
- Administrators had to invent temporary passwords manually.

ISSUES FIXED:
- Added the generator and the Generate action.

REMAINING ISSUES:
- Generate is not offered on the self-service My profile change-password form; that form
  is for a password the account holder chooses and must remember.

BLOCKERS:
None.

DESIGN CHANGES:
DC-010.

## 2026-11-10 10:30 (Asia/Bangkok) — Copy the issued temporary password

STATUS: Done
PRIORITY: Medium
MODULE: shared UI, accounts, student portal

IMPLEMENTATION SUMMARY:
After an administrator creates an account or resets a password, the dialog no longer
closes on success. It keeps the submitted temporary password in memory and renders CMP-076
with a success heading, the value in a monospace block, a Copy button and Done. Copy writes
the value to the clipboard, switches the label to "Copied" for two seconds and announces on
an ARIA live region; a rejected clipboard write shows a manual-copy instruction. The value
is captured from the submitted form on the client and is never returned by the server.
Closing the dialog clears it, and reopening starts on the form rather than the old panel.
The change covers the portal create/reset dialogs and the account create/reset dialogs.

FILES CREATED:
- web/src/components/app/temporary-password-panel.tsx
- web/src/components/app/temporary-password-panel.test.tsx

FILES MODIFIED:
- web/src/modules/student-portal/components/student-account-admin.tsx
- web/src/modules/accounts/components/accounts-admin.tsx
- design+screen+task.md (version 1.3.5, CMP-076, ACT-039, DC-011)
- walkthrough.md

TESTS EXECUTED:
- `npm run test:unit` — 71 passed, 0 failed (2 panel tests added).
- `npm run lint`, `npm run typecheck`, `npm run build` — passed.
- `npx playwright test e2e/auth.spec.ts e2e/responsive.spec.ts` — 18 passed, 1 skipped.
- `GET /api/health` — 200, db and storage ok.
- Local stack on port 3100: created a portal account, the success panel showed the
  generated 16-character password, Copy matched the clipboard value, Done refreshed the
  profile to the Reset/Deactivate state, and reopening the reset dialog started on the form
  with no stale panel.
- Local stack: created a staff account and reset its password; both panels showed the
  value and Copy matched the clipboard.
- Production Supabase was not mutated. The existing student 023490 already has a portal
  account, so the production smoke test only opened dialogs and generated values without
  submitting.

ACCEPTANCE CRITERIA RESULTS:
- ACT-039: Pass — the issued password is copyable after create and after reset, and the
  value disappears when the dialog closes.

ISSUES FOUND:
- The previous behaviour discarded the temporary password as soon as the action succeeded.
- Local development hydration is blocked by the production CSP because the dev bundle needs
  `unsafe-eval`; verification used a Playwright context with `bypassCSP: true`. This is a
  development-only limitation and no product code was changed for it.

ISSUES FIXED:
- Kept the password in client state until the administrator copies it or closes the dialog.

REMAINING ISSUES:
- None.

BLOCKERS:
None.

DESIGN CHANGES:
DC-011.

## 2026-11-10 11:22 (Asia/Bangkok) — TASK-051 — Student self-submission (Phase 2B)

STATUS: Done
PRIORITY: High
MODULE: student portal, attempts, slips, settings

IMPLEMENTATION SUMMARY:
Phase 2B self-submission is implemented behind a second server-side flag,
`feature.student_submission`, with an audited administrator switch. A linked student opens
`/my/results/new`, chooses an assigned exam type and subject, enters the exam date, attempt
number, result, optional score and note, uploads a mandatory Result Slip and submits. The
service derives the student only from `users.student_id` and ignores any submitted student
number, then reuses the existing create-attempt transaction so the record is always
`Awaiting verification`. Staff and administrators approve or return it at the unchanged
verification queue, and progress stays unchanged until approval. The student nav gains
"Submit my result" only while the flag is on; `/my/progress` gains a submit button and a
success banner.

FILES CREATED:
- web/src/app/(app)/my/results/new/page.tsx
- web/src/app/api/settings/student-submission/route.ts
- web/src/modules/attempts/student-submission.integration.test.ts
- web/e2e/student-submission.spec.ts

FILES MODIFIED:
- web/src/modules/attempts/attempts.schema.ts, attempts.types.ts, attempts.service.ts,
  attempts.actions.ts, components/result-form.tsx
- web/src/modules/student-portal/portal-settings.ts, portal-accounts.service.ts,
  portal.schema.ts
- web/src/app/api/slips/upload-url/route.ts
- web/src/app/(app)/settings/accounts/page.tsx, (app)/my/progress/page.tsx, (app)/layout.tsx
- web/src/components/app/nav-items.ts, app-sidebar.tsx, mobile-nav.tsx, top-bar.tsx
- web/src/lib/env-schema.ts, web/src/lib/env-schema.test.ts, web/src/db/seed/catalogue.ts
- web/src/test/fixtures.ts
- web/.env.example
- design+screen+task.md (version 1.3.6, REQ-046, FEAT-030, SCR-021, FORM-011, ACT-040,
  API-027, BR-059, BR-060, TASK-051, DC-012)
- walkthrough.md

TESTS EXECUTED:
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run test:unit` — 71 passed, 0 failed.
- `npm run test:integration` — 37 passed in 7 files (3 new ownership/setting tests).
- `npm run build` — passed; `/my/results/new` and `/api/settings/student-submission`
  appear in the route manifest.
- `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test` — 44 passed, 1 skipped,
  including 4 new student-submission tests.
- `GET http://localhost:3100/api/health` — 200, db and storage ok.
- Full browser flow on the local stack: admin enabled both switches, created a student and
a portal account, the student signed in with the temporary password, changed it, submitted
a result with a real PNG slip, saw `Awaiting verification` and the success banner; the
admin approved it and the student profile showed verified progress.
- Flag-off run: the student page rendered the not-found screen, the nav item was absent and
`POST /api/slips/upload-url` returned 403.
- Ownership: `resolveOwnStudent` returned only the linked student; a staff actor and an
unlinked student actor were rejected with `FORBIDDEN`.

ACCEPTANCE CRITERIA RESULTS:
- AC-051-01: Pass — the form has no student field and the service resolves the record from
  the session; the integration test proves the linked student is the only one returned.
- AC-051-02: Pass — the browser flow showed `Awaiting verification` and no progress until
  the administrator approved it.
- AC-051-03: Pass — the flag-off browser run rendered the not-found screen and the upload
  route returned 403.
- AC-051-04: Pass — the shared schema and service reject a duplicate identity and a future
  date; the existing conflict mapping is reused.
- AC-051-05: Pass — `createAttempt` writes `attempt.created` with the student actor and the
  attempt id in the same transaction.
- AC-051-06: Pass — the administrator approved the student-created record at the unchanged
  queue and the verified progress appeared.

ISSUES FOUND:
- The feature-disabled page renders the not-found UI with HTTP 200 when the authenticated
  shell has already streamed; this is a Next.js streaming limitation, not a missing guard.
  The action and upload route are rejected independently.
- A forced password change leaves `?force=1` in the profile URL, so the forced banner stays
  visible until the student navigates away. The password change itself succeeds and
  `/my/progress` opens normally.

ISSUES FIXED:
- Added the missing self-submission switch, page, action, ownership check and upload gate.

REMAINING ISSUES:
- The production Supabase flag row is absent, so `STUDENT_SUBMISSION_ENABLED` defaults to
  false. The administrator enables the feature at `/settings/accounts` when ready.
- The forced-banner URL behaviour above is pre-existing and outside this task.

BLOCKERS:
None. BLK-01 continues to block correction only.

DESIGN CHANGES:
DC-012.

## 2026-11-10 11:55 (Asia/Bangkok) — Separate staff and student sign-in pages

STATUS: Done
PRIORITY: High
MODULE: authentication

IMPLEMENTATION SUMMARY:
`/sign-in` is now the staff and administrator sign-in page, and `/student/sign-in` is a
separate student page with its own pale-blue surface, centred card, student copy and
staff-page link. The form sends a hidden `audience` value; the Auth.js `authorize` callback
verifies the password and then rejects a role/audience mismatch with
`wrong_portal_staff` or `wrong_portal_student`, creating no session. Anonymous `/my/*`
requests and a missing student session now redirect to the student page, sign-out returns
students to `/student/sign-in` and staff to `/sign-in`, and the legacy
`/sign-in?student=1` URL redirects. The `/links` card and the staff-page student link point
to the new page.

FILES CREATED:
- web/src/app/(auth)/student/sign-in/page.tsx

FILES MODIFIED:
- web/src/app/(auth)/sign-in/page.tsx, sign-in-form.tsx
- web/src/modules/auth/config.ts, actions.ts, guards.ts
- web/src/middleware.ts
- web/src/modules/student-portal/components/student-signin-link.tsx
- web/src/app/(app)/links/page.tsx, (app)/my/progress/page.tsx, (app)/my/results/new/page.tsx
- web/e2e/auth.spec.ts, e2e/student-submission.spec.ts
- web/README.md
- design+screen+task.md (version 1.3.7, SCR-022, FORM-001, ACT-001/002/037, API-001/002,
  BR-061, FLOW-023, DC-013)
- walkthrough.md

TESTS EXECUTED:
- `npm run lint`, `npm run typecheck` — passed.
- `npm run test:unit` — 71 passed.
- `npm run test:integration` — 38 passed.
- `npm run build` — passed; `/sign-in` and `/student/sign-in` both appear in the manifest.
- `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test` — 46 passed, 1 skipped.
- `e2e/auth.spec.ts` + `e2e/student-submission.spec.ts` — 13 passed, including the new
  separation checks.
- Browser checks: anonymous `/my/progress` redirected to
  `/student/sign-in?callbackUrl=%2Fmy%2Fprogress`; `/sign-in` showed the student link;
  `/sign-in?student=1` redirected to `/student/sign-in`; a student credential on `/sign-in`
  and an administrator credential on `/student/sign-in` each produced the page-specific
  message and no session.

ACCEPTANCE CRITERIA RESULTS:
- AC-S001-06: Pass — student credentials are rejected on the staff page with no session.
- AC-S001-07: Pass — `/sign-in?student=1` redirects to `/student/sign-in`.
- AC-S022-01 to AC-S022-05: Pass — the student page signs a student in, rejects staff,
  shows the disabled warning without a form, and shows the signed-in notice to staff.
- BR-061: Pass — the audience check runs in the Auth.js authorize callback before a session
  is created.

ISSUES FOUND:
- The previous `?student=1` variant used the same form and did not prevent a student from
  signing in on the staff page, or a staff member from signing in on the student variant.

ISSUES FIXED:
- Added the separate student route, audience enforcement, role-aware redirects and updated
  links.

REMAINING ISSUES:
- The production Supabase data was not changed. The self-submission flag remains off until
  an administrator enables it.

BLOCKERS:
None.

DESIGN CHANGES:
DC-013.

## 2026-11-10 12:20 (Asia/Bangkok) — TASK-050 — CSP nonce hydration fix on utility pages

STATUS: Done
PRIORITY: High
MODULE: security / routing

IMPLEMENTATION SUMMARY:
Investigated the reported browser error `Uncaught TypeError: Cannot read properties of
undefined (reading 'length')` with a clean Chromium session across every route, dialog
and the complete Phase 2B student submission flow. The application did not reproduce the
error: every `.length` read in client code is guarded or receives an array by type, and
all list builders return arrays. The investigation found a real, reproducible client-side
failure instead: `/forbidden` and `/design` were prerendered at build time, so the
middleware nonce was missing from their script tags and `script-src 'strict-dynamic'`
blocked every chunk (30 and 54 violations respectively). Both routes now declare
`export const dynamic = "force-dynamic"`, hydrate correctly and have a Playwright
regression spec. The production `feature.student_submission` setting was enabled through
the administrator UI.

FILES CREATED:
- web/e2e/csp.spec.ts

FILES MODIFIED:
- web/src/app/forbidden/page.tsx
- web/src/app/design/page.tsx
- design+screen+task.md (version 1.3.8, section 6.18.9, DC-014)
- walkthrough.md

TESTS EXECUTED:
- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm run test:unit` — 71 passed, 0 failed.
- `npm run test:integration` — 38 passed, 0 failed (7 files).
- `npm run build` — passed; every route, including `/forbidden` and `/design`, is now
  server-rendered on demand (`ƒ`).
- `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test` — 48 passed, 1 skipped.
- `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/csp.spec.ts` —
  4 passed (2 setup + 2 regression tests).

BROWSER RESULTS:
- Before the fix: `/forbidden` produced 30 CSP violations and `/design` 54; `window.next`
  was undefined, so React never hydrated.
- After the fix: 0 CSP violations on both routes, `window.next` is an object, the design
  dialog opens and closes with Escape, and the 403 screen's "Back to dashboard" link
  navigates.
- Full staff sweep (`/dashboard`, `/students`, `/results/new`, `/verification`, `/records`,
  `/reports`, `/catalogue`, `/links`, `/notifications`, `/settings/accounts`,
  `/settings/profile`, `/audit`) plus account, portal and password dialogs: no `pageerror`.
- Student flow: `/student/sign-in` → `/my/progress` → `/my/results/new` with a real PNG
  slip upload → submitted → `/my/progress?submitted=1`; no `pageerror`.

ACCEPTANCE CRITERIA RESULTS:
- SCR-019: Pass — a direct load of the 403 screen returns 200 and renders the branded
  "Access denied" content.
- CSP header: Pass — the CSP blocks no script on `/forbidden` or `/design`.
- DC-014: Pass — both routes are listed as dynamic in the build output.

ISSUES FOUND:
- The reported `reading 'length'` error was not reproducible in Chromium against the
  production build; no source location in the application matches it.
- `/forbidden` and `/design` were prerendered and therefore never hydrated under the
  nonce CSP.
- The production `feature.student_submission` row did not exist, so the default `false`
  hid the student "Submit result" button and `/my/results/new`.

ISSUES FIXED:
- Forced request-time rendering on the two prerendered routes and added `e2e/csp.spec.ts`.
- Enabled student self-submission on production through `/settings/accounts`, writing
  audit action `settings.student_submission_changed` (no previous row, so before `null` → after `true`).

REMAINING ISSUES:
- If the runtime `length` error recurs, the exact URL and the full console stack are
  required; none of the documented routes or dialogs produce it.
- When the app is served over plain HTTP on a non-localhost host,
  `upgrade-insecure-requests` upgrades RSC prefetches to HTTPS and the console shows
  `ERR_SSL_PROTOCOL_ERROR`. Production is HTTPS on Vercel; local `localhost` is exempt.
- RSC prefetch requests for the parent segments (`/results?_rsc=`, `/settings?_rsc=`) return 404.
  This is Next.js prefetch behaviour and does not affect navigation.

BLOCKERS:
None.

DESIGN CHANGES:
DC-014.

## 2026-12-17 10:09 (Asia/Bangkok) — DC-015 — Student sign-in link removal

STATUS: In Progress (browser verification pending)
MODULE: authentication

Removed the staff sign-in link from `web/src/app/(auth)/student/sign-in/page.tsx` and updated the assertion in `web/e2e/auth.spec.ts`. The staff and administrator route and authentication rules are unchanged. Updated SCR-022 in `design+screen+task.md`.

Validation: `npm run lint` and `npm run typecheck` passed. Playwright and build were not run; the running app was not restarted.

## 2026-12-17 10:24 (Asia/Bangkok) — TASK-037 / TASK-038 — Keep student roles fixed

STATUS: Verified (DC-016)
MODULE: accounts

Removed the Role button and dialog for Student rows. The role-change service rejects Student targets before writing a role or audit event. Reset and account activation controls remain available.

FILES MODIFIED:
- web/src/modules/accounts/accounts.service.ts
- web/src/modules/accounts/components/accounts-admin.tsx
- web/src/modules/accounts/accounts.integration.test.ts
- web/e2e/student-submission.spec.ts
- design+screen+task.md

TESTS EXECUTED:
- Lint, typecheck and build passed; unit tests: 71 passed.
- Initial integration run: 39 passed, 2 failed because the new fixtures needed catalogue lookups. Seeded the lookups within the relevant tests; rerun: 41 passed.
- Local Playwright suite: 48 passed, 1 skipped. Verified Student rows have no Role button and still show Reset.
- Verified both student role changes are rejected without changing the role or student link. Staff-to-admin and admin-to-staff changes still work.
- Restarted localhost:3000; health check reported database and storage OK. No live account role was changed.

## 2026-12-18 13:54 (Asia/Bangkok) — TASK-032 — Student correction and resubmission

STATUS: Done
PRIORITY: High
MODULE: attempts, student portal

IMPLEMENTATION SUMMARY:
Students use the existing sign-in to open their own returned result from My progress or its in-app notice. They can change the exam type, subject and attempt number, keep or replace the private Result Slip, and resubmit the same record for verification. Server checks scope the page, action, correction upload and revision downloads to the linked student. The transaction preserves the previous values and attachment reference and audits the resubmission as the student.

FILES CREATED:
- `web/src/app/(app)/my/results/[attemptId]/correct/page.tsx`
- `web/src/app/(app)/my/results/[attemptId]/correct/loading.tsx`
- `web/src/app/(app)/my/results/[attemptId]/correct/error.tsx`

FILES MODIFIED:
- `design+screen+task.md`
- `web/e2e/student-submission.spec.ts`
- `web/src/app/(app)/my/progress/page.tsx`
- `web/src/app/(app)/notifications/page.tsx`
- `web/src/app/api/slips/upload-url/route.ts`
- `web/src/components/app/top-bar.tsx`
- `web/src/modules/attempts/attempts.actions.ts`
- `web/src/modules/attempts/attempts.integration.test.ts`
- `web/src/modules/attempts/attempts.repository.ts`
- `web/src/modules/attempts/attempts.schema.ts`
- `web/src/modules/attempts/attempts.service.ts`
- `web/src/modules/notifications/notifications.repository.ts`
- `web/src/modules/slips/slips.service.ts`
- `web/src/modules/slips/upload-client.ts`
- `web/src/modules/verification/components/verification-decision-panel.tsx`

TESTS EXECUTED:
- `npm run lint` and `npm run typecheck` passed.
- `npm run test:unit` passed, 71 tests in 11 files.
- `npm run test:integration` passed, 43 tests in 7 files, against the dedicated database.
- The Next.js production build passed and included `/my/results/[attemptId]/correct`.
- `playwright test --workers=1` passed against the dedicated database and a temporary private Supabase bucket, 50 passed and 1 skipped in 44.2s.

PLAYWRIGHT RESULTS:
Desktop Chromium verified student sign-in, return, editing exam type and subject, attempt number change, real replacement upload, resubmission and administrator approval. The staff correction regression passed. Desktop skipped the mobile-only navigation test, which passed in the mobile Chrome project.

ACCEPTANCE CRITERIA RESULTS:
- AC-032-01 / AC-032-03: The existing portal and role coverage passed. The correction integration test rejected access and resubmission for another student's attempt.
- AC-032-02: Integration and Playwright passed for an owned returned attempt. The queue showed the corrected exam type, updated attempt number and replacement filename after resubmission.
- AC-032-04: With the portal off, the correction service returned `not_found` for the linked student.
- AC-032-05: The staff correction and administrator verification workflow passed.

ISSUES FOUND:
- The first isolated build used a cross-drive dependency junction, which webpack could not resolve.
- Early browser runs exposed a delayed/ignored server-action redirect, an inherited staff session in the student test, and a race reading the verification URL before navigation. A fresh test database also lacked the existing negative test's student fixture.

ISSUES FIXED:
- Built on the same drive. Used the existing client-side success navigation pattern and moved best-effort quarantine cleanup after the action response.
- Used an empty browser storage state for student sign-in, waited for the verification route before capturing its URL and seeded the isolated test environment. Removed the temporary Storage buckets for the verification runs.

REMAINING ISSUES:
- The automatic command policy blocked removal of the initial local scratch build copy. It is outside the repository and contains test artifacts only.

BLOCKERS:
- None for the correction workflow.

DESIGN CHANGES:
- DC-018. Existing student sign-in, with the portal switch gating correction independently of self-submission.

The scratch copy is outside the repository. Its contents were not fully inventoried; the automatic command policy also declined a targeted cleanup of its copied browser state.

## 2026-12-18 14:11 (Asia/Bangkok) — TASK-052 — Soft-delete and restore submissions

STATUS: Done
PRIORITY: High
MODULE: attempts, reporting, audit

IMPLEMENTATION SUMMARY:
Administrators can soft-delete after entering a reason and confirming, then review and restore the submission from Deleted submissions. Active queries exclude deleted attempts and the original attempt, status, slips and revisions remain available for audit. Deletion and restore write before/after audit events in the same transaction. A new active result can reuse a deleted identity, and a restore fails without changes when that identity is occupied.

FILES CREATED:
- `web/src/app/(app)/deleted-submissions/{page,loading,error}.tsx`
- `web/src/db/migrations/0001_submission_soft_delete.sql` and `web/src/db/migrations/meta/0001_snapshot.json`
- `web/src/modules/attempts/components/submission-deletion-dialog.tsx`
- `web/src/modules/attempts/deleted-submissions.{actions,repository,service,integration.test}.ts`

FILES MODIFIED:
- `design+screen+task.md`
- `web/e2e/{negative,result-flow}.spec.ts`
- `web/src/app/(app)/{layout.tsx,audit/page.tsx,verification/[attemptId]/page.tsx}`
- `web/src/components/app/{nav-items,top-bar}.tsx`
- `web/src/db/{schema/index.ts,migrations/meta/_journal.json}`
- `web/src/modules/attempts/attempts.{repository,schema,service}.ts`
- `web/src/modules/{audit/audit.service,auth/policy,notifications/notifications.repository,reporting/reporting.repository,slips/slips.service,students/students.repository,students/students.service}.ts`

TESTS EXECUTED:
- `npm run db:generate -- --name submission_soft_delete` generated migration 0001. It applied successfully on the dedicated local test database.
- `npm run lint`, `npm run typecheck` and the Next.js production build passed.
- `npm run test:unit` passed, 71 tests. `npm run test:integration` passed, 45 tests.
- `playwright test --workers=1` ran against the dedicated database and a private test bucket, 51 passed and 1 skipped in 54.8s. Temporary buckets from the verification runs were removed.
- `EXPLAIN (ANALYZE, BUFFERS)` on the deleted-list query exercised `exam_attempts_deleted_at_idx` with sequential scans disabled in the test transaction. Verified the active unique index and deletion actor index exist.

PLAYWRIGHT RESULTS:
Desktop Chromium confirmed Admin reason, cancel, delete, audit, absence from active records and restoration to Verified. Staff had no delete action and received HTTP 403 for the archive. The mobile-only navigation test was skipped on desktop and passed on mobile Chrome.

ACCEPTANCE CRITERIA RESULTS:
- AC-052-01: Pass. Server role, required reason, stale version, and transactional deletion/restoration audit were tested.
- AC-052-02: Pass. Active records, verification counts, student progress and attempt numbering, dashboard KPIs, monthly export and compliance queries excluded deleted submissions.
- AC-052-03: Pass. Retained attachment IDs and admin-only slip access were verified. The archive shows the deletion actor, timestamp and reason and links to the audit history.
- AC-052-04: Pass. Restore returned the original verified result and refused an occupied active identity without an audit or a state change.

ISSUES FOUND:
- An early integration assertion used the wrong progress field name. Initial browser runs found a negative test that assumed active students existed and a streamed forbidden page whose HTTP status was 200.

ISSUES FIXED:
- Asserted the actual progress field, handled the valid empty fixture in the negative test, and moved the archive permission guard before the authenticated shell's loading boundary. Browser and integration tests then passed.

REMAINING ISSUES:
- The shared database migration and deployment were not performed. Rollout requires the backup and migration described in DC-019.

BLOCKERS:
- None for implementation or isolated verification.

DESIGN CHANGES:
- DC-019 replaces permanent deletion with Admin-only soft delete and restore. OQ-19 is resolved.

## 2026-12-18 15:38 (Asia/Bangkok) — TASK-052 — Shared database migration and dashboard recovery

STATUS: Rollout verified
PRIORITY: High
MODULE: attempts, reporting

IMPLEMENTATION SUMMARY:
Request 406341255 on Dashboard traced to the missing exam_attempts.deleted_at column. With owner authorization, the public application schema and the Drizzle migration journal were backed up in a permission-restricted PostgreSQL archive outside the repository. Verified the archive contents and read the complete archive with pg_restore before applying the existing migration to the shared database.

FILES MODIFIED:
- walkthrough.md

TESTS EXECUTED:
- pg_dump custom archive and pg_restore list and archive read passed. No restore to a database was performed.
- npm run db:migrate passed. The migration journal recorded 0001, all three deletion columns exist, and the active identity index exists.
- The December 2026 dashboard query passed after migration. Before migration the read-only probe returned PostgreSQL 42703.
- Authenticated HTTP checks of /dashboard?month=2026-12 returned 200 on localhost and Vercel. Both rendered the KPI section and Recent attempts without the reported error.
- Local and Vercel health checks reported database and storage OK and two migrations. The first local probe after migration returned 503 and the retry returned 200.

PLAYWRIGHT RESULTS:
Browser access was unavailable. The authenticated checks used the normal Auth.js sign-in endpoint and inspected the server-rendered HTML.

ACCEPTANCE CRITERIA RESULTS:
- The failing Dashboard query and authenticated Dashboard recovered in both environments.

ISSUES FOUND:
- Shared database had applied migration 0000 only.

ISSUES FIXED:
- Applied the approved migration 0001_submission_soft_delete.

REMAINING ISSUES:
- No open issue for request 406341255 in the verified dashboard checks.

BLOCKERS:
- None for the rollout.

DESIGN CHANGES:
- DC-019 rollout. No change to the approved design.

## 2026-12-22 11:45 (Asia/Bangkok) — TASK-053 — Neon PostgreSQL

STATUS: In Progress
PRIORITY: High
MODULE: foundation

IMPLEMENTATION SUMMARY:
Configured local Next.js runtime for pooled Neon and Drizzle for direct Neon access.
Applied both migrations and seeded the catalogue. Existing Supabase data and private storage are unchanged.

FILES CREATED:
- Local ignored database settings backup only.

FILES MODIFIED:
- AGENTS.md, design+screen+task.md, walkthrough.md, web/.env.example, web/README.md, web/src/lib/db/index.ts and ignored web/.env.local.

TESTS EXECUTED:
- npm run db:migrate and npm run db:seed succeeded. Verified 43 subjects, zero accounts and zero students.
- npm run lint, npm run typecheck and npm run build exited 0.
- npm run test:unit passed 71/71.
- npm run test:integration initially failed 45/45 with ECONNREFUSED, then passed 45/45 after starting local PostgreSQL.

PLAYWRIGHT RESULTS:
- npm run test:e2e -- csp.spec.ts --no-deps --project=chromium-desktop passed 2/2 in 5.1s.

ACCEPTANCE CRITERIA RESULTS:
- Direct migration and pooled access passed. Local API-022 returned 200 twice with db and storage ok and two migrations.

ISSUES FOUND:
- Local test database offline.

ISSUES FIXED:
- Started local PostgreSQL for integration verification.

REMAINING ISSUES:
- Vercel unchanged. No existing accounts or student records copied.

BLOCKERS:
- Pending data transfer decision and separate E2E storage for full regression.

DESIGN CHANGES:
- DC-021
