# AGENTS.md — TIF Exam Tracker (Production)

This file is the binding rulebook for every AI agent and human contributor working on
this repository. Read it before reading code, before writing code, and before marking
any task complete.

The single source of truth for product behaviour, screens, data, APIs and tasks is
`design+screen+task.md`. This file defines how work must be performed; the blueprint
defines what must be built.

Precedence order when documents conflict:

1. `design+screen+task.md` (behaviour, contracts, IDs)
2. `AGENTS.md` (engineering rules)
3. `README.txt` and the legacy static trial (historical reference only)

If a conflict cannot be resolved from these documents, stop and raise an Open Question
in `design+screen+task.md`. Do not invent business behaviour.

---

## 1. PROJECT CONTEXT

**Product name:** TIF Exam Tracker

**Product purpose:** A production web application that tracks CAAT (Civil Aviation
Authority of Thailand) knowledge-exam progress for Thai Inter Flying (TIF) students.
Staff record exam attempts, attach and verify official Result Slips, monitor the
18-month completion window per exam category, return incorrect submissions for
correction, and export monthly and compliance reports. Administrators manage student
records and staff accounts.

**Target users:**

- Administrator (ผู้ดูแลระบบ)
- Staff / เจ้าหน้าที่ (including instructors who supervise student progress)
- Student (นักเรียน) — designed but disabled in the initial production phase

**Initial account holders (provisioned manually, never seeded with a committed password):**

| Role | Email |
| --- | --- |
| Administrator (owner) | `sirirumppa.ara@tif.ac.th` |
| Staff | `keerthan.kar@tif.ac.th` |
| Staff | `prapatsorn.sab@tif.ac.th` |
| Staff | `natdanai.man@tif.ac.th` |
| Staff | `nattapon.sue@tif.ac.th` |

**Main modules:** authentication and accounts, student registry, exam catalogue,
attempt capture, Result Slip storage, verification workflow, corrections and revision
history, progress and completion-window tracking, dashboard and reporting, audit trail,
notifications.

**Project scope — Phase 1 (initial production):** staff and administrator functionality
only. Students do not sign in. Email delivery is not enabled; in-app notifications are.

**Project scope — Phase 2A (approved and implemented 2026-11-09):** the read-only student
progress portal and the administrator switch that enables or disables student sign-in.
A student sees only their own record. Correction, self-submission and email remain out
of scope.

**Project scope — Phase 2B (designed, feature-flagged, not approved for enablement):**
student correction/resubmission, student self-submission, automated email notifications.

**Hard constraints:**

- Deployment target is Vercel; database and object storage are Supabase (PostgreSQL and
  private Storage). Region: `ap-southeast-1` unless the data-residency decision changes.
- UI copy is English in v1. Thai localisation is deferred.
- No gradients. No emoji as UI icons. White page background (see blueprint section 6.9).
- Result Slips are confidential personal documents. They must never be publicly
  addressable and must never be committed to the repository.
- The existing static trial at the repository root is reference material. It is not the
  production system. Do not extend it, do not "fix" it, and do not copy its
  browser-local persistence model into production.
- The production application lives in `web/`. The repository root keeps documentation
  and the legacy trial.

---

## 2. TECH STACK

The versions below are the approved baseline. Do not upgrade a major version without
explicit approval recorded in the blueprint change log.

| Concern | Choice |
| --- | --- |
| Framework | Next.js 15.x, App Router |
| Language | TypeScript 5.7+, `strict: true`, `noUncheckedIndexedAccess: true` |
| Runtime | Node.js 22 LTS (Vercel Node runtime, not Edge, for auth/storage/crypto) |
| UI | React 19, Tailwind CSS v4, shadcn/ui, Radix primitives |
| Icons | `lucide-react` only |
| Database | PostgreSQL 15+ (Supabase) |
| ORM | Drizzle ORM + `drizzle-kit` migrations |
| DB driver | `postgres` (postgres.js), `prepare: false` on the Supabase pooler |
| Validation | Zod 3.x |
| Authentication | Auth.js v5 (`next-auth@5`) Credentials provider, JWT sessions |
| Password hashing | `@node-rs/argon2` (Argon2id) |
| Object storage | Supabase Storage, private bucket, signed URLs only |
| File validation | MIME allowlist + magic-byte sniffing + size limit |
| Unit / integration tests | Vitest |
| E2E tests | Playwright Test |
| Code quality | ESLint 9 flat config, Prettier 3 |
| Toasts | `sonner` via shadcn/ui |
| Logging | Small internal JSON logger (`lib/logger.ts`), no PII |

**Do not add without an approved requirement and a change-log entry:**

- Prisma, tRPC, GraphQL, Redux/Zustand, React Query, styled-components, another UI kit.
- `moment`, `axios`, `lodash` (write the small helper instead).
- A Supabase browser client or `@supabase/ssr`. The browser never talks to the database.
- A date library. Date-only logic is implemented and unit-tested in `lib/dates.ts`.
- Background queue infrastructure. Cron route handlers and the `notifications` table are
  sufficient at the approved scale.

**Dependency policy:** every new dependency needs (a) a requirement ID, (b) a note in
the blueprint change log, (c) a licence check, (d) a bundle-size sanity check.

---

## 3. REPOSITORY STRUCTURE

```
/                                   Repository root — documentation + legacy trial
  AGENTS.md
  design+screen+task.md
  README.txt                        Legacy trial notes (reference only)
  index.html, app.js, ...           Legacy static trial (do not modify)
  web/                              Production Next.js application
    src/
      app/
        (auth)/sign-in/page.tsx
        (app)/layout.tsx            Authenticated shell + session/role gate
        (app)/dashboard/page.tsx
        (app)/students/...
        (app)/results/new/page.tsx
        (app)/verification/...
        (app)/records/page.tsx
        (app)/reports/page.tsx
        (app)/catalogue/page.tsx
        (app)/links/page.tsx
        (app)/notifications/page.tsx
        (app)/settings/accounts/page.tsx
        (app)/settings/profile/page.tsx
        (app)/audit/page.tsx
        (student)/my/...            Phase 2, feature-flagged
        api/auth/[...nextauth]/route.ts
        api/slips/[attemptId]/route.ts
        api/reports/[report]/route.ts
        api/health/route.ts
        api/cron/cleanup/route.ts
        forbidden/page.tsx
        error.tsx
        not-found.tsx
      modules/
        auth/                       Auth config, password hashing, policy helpers
        accounts/                   Staff account administration
        students/                   Registry, search, profiles
        catalogue/                  Categories, subjects, courses
        attempts/                   Attempt capture, verification, corrections
        slips/                      Upload/finalise/download validation
        progress/                   Window and progress calculations
        reporting/                  Dashboard, CSV, compliance
        notifications/              In-app notifications
        audit/                      Append-only audit writes and queries
      components/
        ui/                         shadcn/ui generated primitives (owned, customised)
        app/                        Shared application components
      lib/
        db/                         Drizzle client, schema, relations
        env.ts, dates.ts, logger.ts, action-result.ts, rate-limit.ts, request-id.ts
      db/
        migrations/                 drizzle-kit output (committed)
        seed/                       Catalogue seed + development fixtures
    e2e/                            Playwright specs and fixtures
    drizzle.config.ts
    next.config.ts
    playwright.config.ts
    vitest.config.ts
    .env.example
```

Rules:

- All production paths in the blueprint are relative to `web/`.
- Nothing in `src/app/` may contain business logic or direct database access.
- Nothing in `src/modules/` may import from `src/app/`.
- Only `src/lib/db` and module repositories may import Drizzle.
- No barrel files that re-export entire modules; import from the specific file.

---

## 4. ARCHITECTURE RULES

**Dependency direction:**

```
app (routing, composition)
  -> modules (services, schemas, feature components)
      -> lib (db, env, dates, logging, storage adapter)
```

**Module anatomy:** each module exposes

- `*.service.ts` — business rules, authorization decisions, transactions.
- `*.repository.ts` — SQL/Drizzle only; no business decisions.
- `*.schema.ts` — Zod input/output contracts.
- `actions.ts` — `"use server"` entry points; thin wrappers that validate, authorize,
  call the service, map errors, audit, and revalidate.
- `components/` — feature UI.

**Server vs client components:**

- Server Components are the default. Pages fetch data on the server.
- Client Components are allowed only when interaction or browser APIs are required:
  search input with debounce, file dropzone with upload progress, dialogs, tabs with
  local state, month picker, toast region.
- Every Client Component must be marked `"use client"` and must receive the minimum
  serialisable data required. Never pass secrets, service-role keys or full user records.
- Do not convert a page to a Client Component to avoid writing a server query.

**Data access:**

- Authenticated pages are dynamic (`cookies()` usage enforces this). Do not add global
  `revalidate` to private pages and do not cache private data across users.
- Use `cache()` per request for the current user and repeated queries within one render.
- Every list query is paginated and bounded. `select *` without a limit is forbidden.
- Mutations use Server Actions, not client `fetch` to internal APIs.
- Route Handlers exist only for: Auth.js, slip download redirect, CSV download, health,
  cron cleanup, the signed upload URL request and the student portal switch (API-026;
  a Server Action redirect is not followed reliably in this application, DC-006).

**Error handling:**

- Expected failures return a typed `ActionResult`; they do not throw.
- Unexpected failures are logged with a request ID and converted to a generic message.
- Never surface raw database errors, SQL, storage paths, stack traces or secrets.
- Each route segment has `loading.tsx` and `error.tsx` where content is asynchronous.

**Abstraction:** no repository/service layer for lookup tables that are only read once;
no generic "BaseService"; no event bus; no CQRS. Keep the design in the blueprint.

---

## 5. CODING STANDARDS

**TypeScript**

- `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
- `any` is forbidden. If an external type is genuinely unknown, use `unknown` and narrow
  with a Zod schema or a type guard. Document the reason in a comment.
- Non-null assertions (`!`) require a preceding runtime check and a comment.
- Prefer discriminated unions for state. Use `Result`-style types for expected failure.
- All exported functions and server actions have explicit return types.
- No `as` casts to silence errors. Parse at boundaries.

**Naming**

- Files and directories: `kebab-case.ts` / `kebab-case.tsx`.
- Components and types: `PascalCase`.
- Functions and variables: `camelCase`.
- Database identifiers: `snake_case`.
- Server actions: `verbNounAction` (for example `createAttemptAction`).
- Booleans: `is*`, `has*`, `can*`. Never `flag`.
- IDs must match the blueprint (`REQ-`, `SCR-`, `BR-`, `TASK-`, ...). Never renumber.

**Functions and components**

- One responsibility per service function. Keep them testable without React.
- Components: props typed, no implicit `children` beyond React's type.
- Extract a component only when reused twice or when it materially improves readability.
- No comments that restate code. Comments explain business rules, constraints or
  non-obvious decisions, and cite the rule ID (for example `// BR-004`).

**Validation**

- Every server entry point parses its input with a Zod schema from the module.
- FormData is parsed into a plain object first, then validated.
- Trim strings, normalise email to lowercase, reject control characters.
- Validate enums against the database lookup, not a duplicated hard-coded list.

**Environment**

- Only `lib/env.ts` reads `process.env`. It validates with Zod at import time and fails
  fast in production.
- Secrets are server-only. No secret may be prefixed `NEXT_PUBLIC_`.
- Never log environment values.

**Logging**

- `logger.info/warn/error` with structured fields: `requestId`, `actorId`, `action`,
  `entityType`, `entityId`, `durationMs`, `errorCode`.
- Never log passwords, password hashes, slip contents, full email bodies, tokens or
  signed URLs. Names and emails may be logged only as hashed identifiers.

---

## 6. UI/UX RULES

Before writing any UI, read blueprint sections 6.9 (Design System), 6.10 (Screen
Inventory) and 6.11 (Detailed Screen Specification) for the screen being built.

Mandatory:

- Use semantic design tokens from `globals.css`. No raw hex values in components.
- White page background outside the approved SCR-001 sign-in screen (DC-005). Navy
  structural surfaces. Gold only as an accent line or accessible dark-gold text.
- No gradients except the approved SCR-001 hero vignette and panel gradient (DC-005). No
  emoji as icons. Use `lucide-react`.
- No dead buttons. Every button maps to an action ID in the blueprint.
- Implement every state specified: initial, loading, loaded, empty, error,
  unauthorized, forbidden, validation error, submitting, success, partial failure.
- Tables: semantic `<table>` with `<caption>`, `<th scope>`, sorting whitelist, pagination,
  horizontal scroll region with `tabindex="0"` and an accessible name on small screens.
- Forms: label above control, required marker, helper text, inline error text,
  `aria-invalid`, `aria-describedby`, error summary on submit, focus moved to the first
  invalid field.
- Dialogs: Radix-based focus trap, `Escape` closes, focus returns to the trigger,
  title and description are announced.
- Toasts: success and failure toasts are announced via an ARIA live region; no toast
  replaces the persistent inline state required by the blueprint.
- Responsive: implement the desktop, tablet and mobile behaviour in the blueprint.
  Never hide a critical action on mobile without an alternative entry point.
- Accessibility: WCAG 2.2 AA, keyboard reachable, visible focus, contrast ratios as
  specified, reduced-motion support, 200% zoom usable.
- Copy: sentence case, no exclamation marks, no marketing language, dates as
  `dd MMM yyyy` in `Asia/Bangkok`.

Do not redesign a screen because of personal preference. If the design is wrong, update
the blueprint with a change-log entry first.

---

## 7. DATABASE RULES

- Schema changes only through `drizzle-kit generate` and committed SQL migrations.
  Never edit a migration that has been applied to any shared environment.
- Use expand/contract for breaking changes. Destructive changes require a backup and an
  approved change-log entry.
- Every table has `created_at timestamptz not null default now()`. Mutable tables also
  have `updated_at` maintained by trigger or service.
- Foreign keys are mandatory for relational integrity. `on delete cascade` is forbidden
  for `students`, `exam_attempts`, `result_slips`, `attempt_revisions` and `audit_log`.
  Use `restrict` or `set null` deliberately.
- Hard delete is forbidden for students, attempts, slips, revisions and audit rows.
  Students are archived. Nothing else is deletable.
- `audit_log` is append-only. A database trigger rejects `UPDATE` and `DELETE`.
- Dates that represent a calendar day use `date` and travel as `YYYY-MM-DD` strings.
  Timestamps are `timestamptz` in UTC and formatted for `Asia/Bangkok` at the edges.
- Unique constraints must exist for: student number, student email, account email,
  `(student_id, category_code, subject_id, attempt_no)`, `(attempt_id, revision_no)`,
  and one current slip per attempt.
- Every foreign-key column and every filtered/sorted column has an index. Confirm with
  `EXPLAIN (ANALYZE, BUFFERS)` for the queries in blueprint 6.19.
- Multi-row writes use a transaction. Audit rows are written in the same transaction as
  the mutation they describe.
- Optimistic concurrency uses `exam_attempts.version`; never update a verification
  without checking the expected version and current status.
- Connection pooling: runtime uses the Supabase Supavisor **session** pooler on port
  5432 with `prepare: false`; migrations use the same session pooler. The transaction
  pooler (6543) is not used: with `postgres.js`, aborted Server Component renders left
  pooled backends stuck in `active/ClientRead`, which exhausted the project pool and
  hung every later request (DC-004). Revisit only with a different driver or a verified
  fix.
- The database client is cached on `globalThis` in every environment. Next.js evaluates
  the module once per server bundle; without the cache each route chunk opens its own
  pool and exhausts the Supabase connection limit (DC-004).
- No row-level security reliance for authorization. All access is server-side through
  the application; the database is never exposed to the browser. This decision is
  recorded in the blueprint and must be revisited if a browser database client is ever
  introduced.

---

## 8. SECURITY RULES

- Authenticate every protected page and every server action. A layout check alone is not
  sufficient for actions.
- Authorize on the server with the policy module. Hiding a button is not authorization.
- Read the role and active status from the database for each request; do not trust a
  role stored in a long-lived token without revalidation.
- Students (Phase 2A) may access only their own student record, attempts and
  notifications. The linked `student_id` always comes from the session, never from a URL.
  Enforce ownership in the service, not only in the route.
- Result Slips: private bucket, no public URL, signed URL TTL of 60 seconds issued only
  after authorization. Never store signed URLs in the database, logs or audit rows.
- Uploads: size at most 10 MiB; MIME allowlist `application/pdf`, `image/png`,
  `image/jpeg`, `image/webp`, `image/gif`; verify magic bytes; sanitise filenames; store
  under UUID paths; never render SVG or HTML; reject when validation fails and delete the
  quarantine object.
- Never send a file through a Server Action. Use the signed-upload flow because Vercel
  limits request bodies (about 4.5 MB) below the 10 MiB product limit.
- CSV exports: UTF-8 BOM, CRLF, quote every cell, prefix any cell beginning with
  `=`, `+`, `-`, `@`, tab or carriage return with an apostrophe. Audit the export.
- Input: Zod at every boundary; parameterised queries only; never interpolate SQL.
- Output: rely on React escaping; never use `dangerouslySetInnerHTML`; link
  `rel="noopener noreferrer"` with `target="_blank"`.
- CSRF: covered by Auth.js and Next.js Server Actions origin checks. Do not add a custom
  token scheme.
- Rate limit sign-in (5 failures per email per 15 minutes and 20 per IP per 15 minutes)
  and report exports per user. Return generic authentication errors.
- Security headers and a nonce-based CSP are mandatory (see blueprint 6.18). The CSP must
  allow `frame-src` and `img-src` for the Supabase storage host only.
- Service-role keys are server-only, loaded in `lib/env.ts`, and guarded with
  `import "server-only"` in the storage module.
- Never commit `.env*` (except `.env.example`), fixtures containing real student data, or
  exported CSV files.

---

## 9. TASK EXECUTION RULES

Before starting any task:

1. Read `AGENTS.md` (this file).
2. Read `design+screen+task.md` — document control, the task section, and every related
   requirement, screen, rule, entity and API.
3. Confirm the task status is `Pending`. `Blocked` tasks must not be started.
4. Confirm every dependency task is `Done`.
5. Read the existing code for the module and the adjacent patterns.
6. Read the acceptance criteria and test cases for the task.
7. Check the change log for design changes that affect the task.

During implementation:

- Stay inside the task scope. Do not add features, screens, fields or endpoints.
- Do not change a confirmed business rule. If design must change, stop, update the
  blueprint (section and change log), then implement.
- Do not modify the legacy trial files.
- Do not add dependencies unless section 2 allows it.
- Do not disable lint rules, TypeScript checks or tests to make progress.

After implementation:

- Run the task's verification steps and record actual output.
- Update the task status only when all acceptance criteria pass and required tests pass.
- Append a `walkthrough.md` entry (section 11).
- If a test cannot run, leave the task `In Progress` and record the limitation. Never
  claim a result that was not observed.

Scope update (2026-11-07, owner instruction): Phase 1 implementation is approved to
begin. Execute tasks TASK-001 to TASK-050 in dependency order. Phase 2 (TASK-032) remains
Blocked. Integration and E2E tasks require real test database and storage credentials and
must not be marked Done without them; static, unit and build verification can proceed.

---

## 10. TESTING RULES

Every implementation task must be verified before it can be marked `Done`.

Test levels:

| Level | Tool | Scope |
| --- | --- | --- |
| Unit | Vitest | Pure domain logic: dates, window, progress, CSV, validation, policy |
| Integration | Vitest + test database | Server actions, transactions, constraints, audit, storage adapter |
| E2E | Playwright | Real browser, real server, test database, test storage bucket |
| Static | `tsc --noEmit`, ESLint, `next build` | Types, lint, production build |

Mandatory commands (run from `web/`):

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

Rules:

- Unit tests must not touch the network, database or filesystem.
- Integration tests run against a dedicated test database, created and migrated by the
  test harness, and rolled back or truncated between tests.
- E2E tests never mock server responses. Auth, database and storage are real.
- Test fixtures are the only place where fake data is allowed. Production code must never
  contain mock data paths or demo-mode branches. The legacy trial's demo students must
  not be ported.
- Every bug fix adds a regression test that fails before the fix.
- Tests must be deterministic: no dependency on wall-clock time (inject `today`), no
  ordering assumptions, unique student numbers per run.
- Do not delete or `.skip` a test to make the suite pass. If a test is wrong, fix the
  test and record why in the walkthrough.

---

## 11. WALKTHROUGH RULES

`walkthrough.md` lives at the repository root and records real implementation work.
It is created at the start of the first implementation task. It does not exist yet and
must not be created by the documentation phase.

Rules:

- Append only. Never edit, reorder or delete an existing entry.
- Record only what actually happened, with real command output.
- Use `Asia/Bangkok` timestamps with an explicit timezone label.
- Never include secrets, passwords, tokens, signed URLs, full student emails, slip
  contents or real student data.
- If something failed, record it. A truthful failure is required; a fabricated pass is a
  violation.

Entry template:

```md
## 2026-11-07 14:32 (Asia/Bangkok) — TASK-017 — Students list

STATUS: Done
PRIORITY: High
MODULE: students

IMPLEMENTATION SUMMARY:
<what was built, in 2-5 sentences>

FILES CREATED:
- web/src/...

FILES MODIFIED:
- web/src/...

TESTS EXECUTED:
- `npm run test:unit` — 24 passed, 0 failed
- `npm run test:e2e -- students.spec.ts` — 5 passed, 0 failed
- `npm run typecheck` — passed

PLAYWRIGHT RESULTS:
<suite, browser, pass/fail counts, and any relevant failure output>

ACCEPTANCE CRITERIA RESULTS:
- AC-017-01: Pass — <evidence>
- AC-017-02: Pass — <evidence>

ISSUES FOUND:
- <issue>

ISSUES FIXED:
- <issue and fix>

REMAINING ISSUES:
- <issue or "None">

BLOCKERS:
- <blocker or "None">

DESIGN CHANGES:
- <change ID or "None">
```

---

## 12. DEFINITION OF DONE

A task is `Done` only when all of the following are true:

- [ ] Implementation matches the task scope and the referenced screen/API/rule specs.
- [ ] Every acceptance criterion for the task is verified and passes.
- [ ] Required unit, integration and E2E tests pass, with results recorded.
- [ ] `npm run lint`, `npm run typecheck` and `npm run build` pass.
- [ ] No regression introduced by the change (related suites re-run).
- [ ] Authorization and validation exist on the server, not only in the UI.
- [ ] Audit entries are written for every mutation implemented by the task.
- [ ] Documentation matches the implementation (no undocumented deviation).
- [ ] Task status is updated in `design+screen+task.md`.
- [ ] `walkthrough.md` entry appended with real results.

A task is not Done because code compiles, because the dev server starts, or because a
button has a handler.

The project is Done only after the final regression plan in blueprint section 10 passes
and every task is `Done` or explicitly deferred with approval.

---

## 13. DOCUMENTATION RULES

- `design+screen+task.md` is the master blueprint. Keep it in sync with the code.
- Stable IDs are contracts. Never renumber or reuse an ID.
- Any behavioural change requires, in this order: change-log entry, blueprint update,
  code change, test update.
- Every change-log entry includes date/time/timezone, change ID, section, previous
  design, new design, reason, affected requirements, screens, APIs and tasks, and
  approval status.
- Open Questions are recorded, not silently resolved. Assumptions are labelled.
- Do not add features to the blueprint to make a checklist pass.
- Proposed and Assumed items must never be presented as Confirmed.
