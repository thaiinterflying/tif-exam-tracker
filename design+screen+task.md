# TIF Exam Tracker — Production Design, Screen and Task Blueprint

> Master implementation blueprint for the production rebuild of the TIF Exam Tracker.
> This file is the single source of truth for product behaviour, screens, data, APIs,
> business rules, tasks, acceptance criteria and test plans. Read `AGENTS.md` first.

---

## 6.1 DOCUMENT CONTROL

| Field | Value |
| --- | --- |
| Document version | 1.3.9 |
| Product name | TIF Exam Tracker |
| Organisation | Thai Inter Flying (TIF), Training Standards Division |
| Document created | 2026-11-07 |
| Last updated | 2026-11-10 12:20 (Asia/Bangkok) |
| Timezone | `Asia/Bangkok` (UTC+7) for all business dates and displayed timestamps |
| Document status | Phase 1 implemented; student portal read-only and self-submission implemented and feature-flagged; staff and student sign-in pages separated; Vercel deployment and final sign-off pending |
| Planning status | Phase 1 complete; TASK-032 student portal and correction and TASK-051 self-submission delivered; TASK-049 and TASK-050 In Progress |
| Confirmed requirements | 18 |
| Derived requirements | 13 |
| Proposed requirements (accepted for Phase 1) | 6 |
| Assumed requirements | 5 |
| Blocked requirements | 4 |
| Total requirements | 46 |
| Total features | 30 |
| Total screens | 22 |
| Total flows | 22 |
| Total implementation tasks | 51 |
| Task acceptance criteria | 246 |
| Task-level test cases | 189 |
| Playwright test cases | 40 |
| Component IDs | 60 |
| Forms | 11 |
| UI actions | 36 |
| Business rules | 61 |
| Data entities | 13 |
| API and route contracts | 26 |
| Legacy trial source | Repository root (`index.html`, `app.js`, `features.js`, `progress.js`, `reports.js`, `accounts.js`, `slips.js`, `corrections.js`, `catalogue.js`, `supabase-cloud.js`, `style.css`) |
| Production application root | `web/` |

### 6.1.1 ID conventions

| Prefix | Meaning | Format example |
| --- | --- | --- |
| `REQ-` | Requirement | `REQ-004` |
| `FEAT-` | Feature | `FEAT-012` |
| `FLOW-` | User or business flow | `FLOW-007` |
| `SCR-` | Screen | `SCR-008` |
| `CMP-` | Component | `CMP-018` |
| `FORM-` | Form | `FORM-005` |
| `ACT-` | User-facing action | `ACT-010` |
| `BR-` | Business rule | `BR-004` |
| `ENT-` | Data entity | `ENT-007` |
| `API-` | Server action or route handler contract | `API-009` |
| `TASK-` | Implementation task | `TASK-028` |
| `AC-` | Acceptance criterion | `AC-028-03` |
| `AC-R###` | Requirement-level acceptance criterion | `AC-R008-02` |
| `TEST-` | Task-level test case | `TEST-028-02` |
| `TEST-PW-` | Playwright test case | `TEST-PW-014` |
| `OQ-` | Open question | `OQ-04` |
| `BLK-` | Blocker | `BLK-02` |
| `A-` | Assumption | `A-07` |
| `DD-` | Design decision | `DD-03` |
| `DC-` | Design change log entry | `DC-001` |

IDs are permanent contracts. Never renumber, reuse or silently delete an ID. If an item
is withdrawn, mark it `Withdrawn` and keep the row.

### 6.1.2 Requirement status vocabulary

| Status | Meaning |
| --- | --- |
| `Confirmed` | Stated by the product owner or demonstrably implemented in the approved trial and confirmed by the owner. |
| `Derived` | Required for a confirmed requirement to work safely in production. |
| `Proposed` | Added by the design team for a stated reason; approved for Phase 1 only when listed in section 2.3. |
| `Assumed` | A design assumption needed to proceed; must be validated before the dependent work is released. |
| `Blocked` | Cannot be implemented or enabled until an owner decision is recorded. |

### 6.1.3 Reading order for an implementing agent

1. `AGENTS.md`.
2. Section 6.1 (this), 6.3 (requirements), 6.5 (roles), 6.6 (workflows).
3. The screen specification for the task (6.11), the form (6.12), the actions (6.13).
4. The business rules (6.14), the data model (6.15), the API contracts (6.16).
5. The task (section 7), including acceptance criteria and test cases.
6. The traceability row (section 11) for the requirement being implemented.

### 6.1.4 Open questions summary

All decisions required from the product owner are listed in section 14. Until answered,
the affected requirement or task remains `Blocked` as recorded there. The design never
assumes an answer to a blocked question.

### 6.1.5 Blockers summary

| Blocker | Description | Affected |
| --- | --- | --- |
| BLK-01 | Resolved for implementation in DC-018. Verification of the ownership controls is tracked in TASK-032. | REQ-042, TASK-032, SCR-018 |
| BLK-02 | Email delivery service not selected or approved | REQ-043, FEAT-023 email channel |
| BLK-03 | MER window, retake limit, result validity and credit rules unconfirmed | REQ-044, BR-006, BR-043 |
| BLK-04 | Production data residency and SharePoint/Microsoft decision pending | REQ-045, DD-03 |
| BLK-05 | MFA and sign-in policy not decided | REQ-039, OQ-06 |
| BLK-06 | Vercel project access is not available, so deployment and post-deploy verification cannot run. The Supabase production database credential was supplied on 2026-11-09 and the schema is provisioned. | TASK-049, TASK-050 production verification |

### 6.1.6 Implementation status at 2026-11-09

| Area | Status | Evidence |
| --- | --- | --- |
| Application build | Pass | `npm run lint`, `npm run typecheck`, `npm run build` |
| Unit tests | 60 passed | `npm run test:unit` (8 files) |
| Integration tests | 27 passed | `npm run test:integration` against `tif_exam_tracker_test` |
| Browser tests | 40 passed, 1 mobile-only test skipped on desktop | `npm run test:e2e` (Chromium desktop and Pixel 7), workers=2 |
| Supabase Storage | Verified | Signed upload, download, signed URL and delete against the private `result-slips` bucket |
| Database | Local PostgreSQL 17 for development and tests | Supabase PostgreSQL password was not supplied |
| Student portal | Delivered | Admin switch, linked student accounts, own `/my/progress` and DC-018 returned-result correction |
| Deployment | Not executed | BLK-06 |

---

## 6.2 PRODUCT DISCOVERY

### 6.2.1 Product vision

Give TIF Training Standards a single, auditable record of every CAAT knowledge-exam
attempt, so staff can confirm a student's official result once and rely on it everywhere:
progress, deadline compliance, corrections and monthly reporting.

### 6.2.2 Product purpose

The static trial proved the operating model but stores records in one browser, treats a
role selector as authorization and keeps Result Slips in IndexedDB. The production
system replaces that with a server-rendered application, real accounts, a shared
PostgreSQL source of truth, private document storage and an audit trail, while keeping
the same exam model that staff already use.

### 6.2.3 Problems to solve

| Problem | Evidence in the trial | Consequence without the product |
| --- | --- | --- |
| Records are device-local | Trial stores state in `localStorage`; slips in IndexedDB | Two staff cannot work on the same student; data is lost with browser storage |
| No real authorization | Header "Preview as Admin/Staff/Student" selector | Any user can change role; no defensible access control |
| Result Slips are not centrally controlled | File stays in the browser | Verification cannot be evidenced; loss on device change |
| No audit trail | Free-text activity strings in `state.audit` | No who/what/when record for corrections or approvals |
| Verification is single-step | Approve/return in a dialog with three checkboxes | No concurrency control, no reviewer timestamp discipline |
| Reporting is export-only | CSV built from local array | No compliance view, no deadline watchlist |
| Derived rules live in UI code | Window and progress logic embedded in `features.js` | Rules cannot be tested independently or reused |

### 6.2.4 Target users and goals

| User | Context | Primary goal |
| --- | --- | --- |
| Administrator | Owner of the tracker; manages accounts and records | Keep the registry and accounts correct; investigate any change |
| Staff / instructor | Submits and verifies results daily | Record a result with evidence, clear the queue, see who is at risk of missing the window |
| Student (Phase 2) | Checks own progress | See verified progress, deadlines and returned submissions without emailing staff |

### 6.2.5 Business goals

1. One authoritative record per exam attempt, evidenced by a stored official Result Slip.
2. No verified pass without a reviewed document.
3. Every category window is visible before it lapses.
4. Every correction is traceable to a reason, an actor and a timestamp.
5. Monthly reporting is a repeatable export, not a manual reconstruction.

### 6.2.6 Value proposition

- For staff: one queue instead of scattered spreadsheets, and a defensible verification step.
- For the standards owner: reliable compliance evidence and an audit trail.
- For students: later, a read-only view that removes "what is my progress?" requests.

### 6.2.7 Primary use cases

1. Staff records a new exam attempt and attaches the Result Slip.
2. Staff verifies the slip against the submission and approves or returns it.
3. Staff finds a student and checks progress, window deadline and attempt history.
4. Staff reviews returned submissions with the student and resubmits.
5. Standards owner exports the monthly report and reviews students at risk.
6. Administrator creates a student, assigns exam types and manages staff accounts.
7. Administrator investigates who changed a record and why.

### 6.2.8 Expected outcomes and success criteria

These are proposed operational targets, not confirmed business commitments.

| Outcome | Measure | Target |
| --- | --- | --- |
| Verification is evidenced | Verified records with a current slip and all three checks | 100% |
| Queue stays current | Awaiting-verification records older than 5 working days | 0 |
| Deadline visibility | Active students with a deadline inside 90 days that appear in the watchlist | 100% |
| Traceability | Mutations with a matching audit entry | 100% |
| Reporting | Monthly export produced without manual correction | Every month |
| Performance | Authenticated page p95 server response | Under 800 ms |
| Reliability | Successful mutations without a 5xx | 99.5% monthly |

### 6.2.9 Scope

**In scope (Phase 1):** authentication, roles, student registry, catalogue, attempt
capture, private slip storage, verification, corrections by staff, revision history,
progress and completion-window computation, dashboard, monthly CSV, compliance report,
audit log, account administration, notifications inbox, exam links, health check.

**Out of scope (Phase 1):**

- Student sign-in and student-facing screens (designed, blocked).
- Automated email delivery.
- ASPEQ or CAAT API integration; results are entered manually.
- OCR of Result Slips, automatic score capture or automatic result determination.
- Finance, scheduling, flight training records and licence issuance.
- Bulk roster import (deferred; see section 2.1).
- Mobile native applications.
- Thai localisation.
- Dark theme (tokens designed, not enabled).

### 6.2.10 Constraints

- Vercel hosting, Node runtime, Supabase `ap-southeast-1` region.
- Small user base: 1 administrator, 4 staff initially, up to 15 staff later.
- Student population assumed at most 1,000 active records.
- Result Slips are confidential; no public bucket, no repository storage.
- No self-registration; accounts are provisioned by an administrator.
- The legacy trial files are read-only reference.

### 6.2.11 Assumptions

| ID | Assumption | Validation point |
| --- | --- | --- |
| A-01 | Single-tenant deployment for one TIF standards team | Before release |
| A-02 | Staff accounts use `@tif.ac.th` addresses | OQ-05 |
| A-03 | Students are identified by a TIF student number, unique and stable | OQ-08 |
| A-04 | One exam attempt is uniquely identified by student, category, subject and attempt number | Confirmed by trial uniqueness rule |
| A-05 | Staff enter official results manually from the ASPEQ result screen or slip | OQ-09 |
| A-06 | The 18-month window is measured from the recorded first attempt, not from enrolment | Confirmed by trial and referenced CAAT rule |
| A-07 | English UI copy is acceptable for v1 | OQ-12 |
| A-08 | No ASPEQ password is ever stored; only the optional username | Confirmed by trial |
| A-09 | Up to 10 concurrent staff users and 1,000 students | Scale planning |
| A-10 | Uploaded slips are at most 10 MiB and are not virus-scanned in Phase 1 | OQ-13 |
| A-11 | Staff may correct returned records in Phase 1 because students cannot sign in | Confirmed as a Phase 1 necessity |
| A-12 | No data is migrated from the trial's browser storage; production starts empty | OQ-14 |

### 6.2.12 Design decisions

| ID | Decision | Rationale |
| --- | --- | --- |
| DD-01 | Production app in `web/`; legacy trial untouched at root | Preserves reference material and avoids mixing build tooling with static files |
| DD-02 | Auth.js Credentials with Argon2id in Phase 1; Entra ID deferred | No Microsoft approval needed to ship; accounts are provisioned manually |
| DD-03 | Neon PostgreSQL + private Supabase Storage instead of Cloudinary | Slips are confidential; Cloudinary is delivery-optimised for public media. Supabase Storage supports private buckets with signed URLs |
| DD-04 | Server-only database access; no browser Supabase client | Removes the publishable-key/RLS attack surface from the browser; all authorization is server-side |
| DD-05 | Direct-to-storage signed uploads, never multipart through a Server Action | Vercel request bodies are about 4.5 MB, below the 10 MiB product limit |
| DD-06 | Date-only strings and `Asia/Bangkok` today; no date library | Prevents off-by-one-day bugs in deadline logic |
| DD-07 | Student portal feature-flagged off; staff handle corrections in Phase 1 | Matches the approved production scope |
| DD-08 | No hard delete; archive students and keep all attempt evidence | Audit and compliance requirement |
| DD-09 | Optimistic concurrency via `exam_attempts.version` | Prevents two staff verifying the same record simultaneously |
| DD-10 | English UI, dates `dd MMM yyyy` | Matches the trial; Thai deferred |

### 6.2.13 Trial-to-production mapping

| Trial behaviour | Production treatment |
| --- | --- |
| `localStorage` state and IndexedDB slips | PostgreSQL and private object storage |
| Admin/Staff/Student selector | Auth.js session with database-checked role |
| Demo students `DEMO-001..003` | Removed; fixtures live only in tests |
| `✓` and `✕` glyphs in the attempt grid | Lucide `Check` and `X` icons with text labels |
| `state.audit` free-text strings | Structured append-only `audit_log` |
| Client-side validation | Zod on the server plus matching client hints |
| Inline PDF `<object>` preview | Authorized signed URL in a sandboxed viewer |
| Student correction flow | Phase 2, feature-flagged; staff equivalent in Phase 1 |
| Demo ASPEQ credentials | Never present; usernames only |
| Hard delete of students (RLS granted) | Archive only; delete permission removed |

---

## 6.3 EXPANDED REQUIREMENTS

### 6.3.1 Requirement summary

| Group | IDs | Count |
| --- | --- | --- |
| Confirmed | REQ-001 to REQ-017 | 17 |
| Derived | REQ-018 to REQ-030 | 13 |
| Proposed (Phase 1) | REQ-031 to REQ-036 | 6 |
| Assumed | REQ-037 to REQ-041 | 5 |
| Blocked | REQ-042 to REQ-045 | 4 |

### 6.3.2 Confirmed requirements

**REQ-001 — Student registry**
- Status: Confirmed | Priority: Critical | Roles: Administrator (write), Staff (read)
- Description: Maintain a student record with student number, full name, email, training
  course, one or more assigned CAAT knowledge exam types, optional ASPEQ username and
  active/archived status.
- Source: Trial `accounts.js`, `app.js`; `README.txt`.
- Business reason: every attempt, progress figure and deadline belongs to a student.
- Functional requirements: create with mandatory fields; unique student number and email
  (case-insensitive); normalise email to lowercase; course from the controlled list;
  at least one exam type; search by name, number, course or exam type; view profile;
  edit by administrator; archive by administrator.
- Dependencies: REQ-002.
- Features: FEAT-004, FEAT-005, FEAT-006.
- Acceptance criteria:
  - AC-R001-01: A duplicate student number or email is rejected with a field-level error.
  - AC-R001-02: A student cannot be created without a course and at least one exam type.
  - AC-R001-03: Search finds a student by partial name, number or course.

**REQ-002 — Exam catalogue**
- Status: Confirmed | Priority: Critical | Roles: all authenticated (read)
- Description: Display the five exam categories and their subjects. ATPL(A) and CPL(A)
  share 13 subjects; IR(A) has 7; PPL(A) has 9; MER has one item. MER duration is 60
  minutes; question count and pass requirement are not published.
- Source: Trial `app.js` subject arrays; `catalogue.js`; footer text.
- Business reason: the catalogue determines valid subjects and progress denominators.
- Functional requirements: read-only category selector; subject code and name; catalogue
  source label; no editing in Phase 1.
- Dependencies: none.
- Features: FEAT-007.
- Acceptance criteria:
  - AC-R002-01: All five categories are present with the exact subject counts above.
  - AC-R002-02: No subject outside the selected category can be chosen when recording an
    attempt.
  - AC-R002-03: The source label and MER caveat are visible.

**REQ-003 — Attempt capture**
- Status: Confirmed | Priority: Critical | Roles: Staff, Administrator
- Description: Record one attempt per student, category, subject and attempt number with
  exam date, official result (Pass or Fail), optional score and note, and a mandatory
  Result Slip. New attempts start as `Awaiting verification`.
- Source: Trial `app.js` submit form; `slips.js` validation.
- Business reason: failed attempts also start or extend a timeline and must be recorded.
- Functional requirements: student and category drive the subject list; exam date not in
  the future (Asia/Bangkok); attempt number integer 1 or greater; score optional between
  0 and 100 with two decimals; result Pass or Fail; slip mandatory; submitter recorded;
  duplicate combination rejected.
- Dependencies: REQ-001, REQ-002, REQ-005, REQ-015.
- Features: FEAT-008, FEAT-009, FEAT-010.
- Acceptance criteria:
  - AC-R003-01: A valid submission creates an `Awaiting verification` record with a stored slip.
  - AC-R003-02: A future exam date and a duplicate attempt are rejected.
  - AC-R003-03: A missing or invalid slip blocks submission.

**REQ-004 — Verification workflow**
- Status: Confirmed | Priority: Critical | Roles: Staff, Administrator
- Description: Staff review the slip and must confirm three checks: student identity,
  exam details, and result with legible document. Approving sets `Verified`; returning
  sets `Returned` and requires a reason.
- Source: Trial `slips.js` (`reviewAllowed`, `finish`).
- Business reason: only verified results may count towards progress.
- Functional requirements: queue; review detail; three checks; mandatory reason on
  return; reviewer identity and timestamp; invalid transitions rejected; optimistic
  version check.
- Dependencies: REQ-003, REQ-005.
- Features: FEAT-011, FEAT-012, FEAT-013.
- Acceptance criteria:
  - AC-R004-01: Approve is disabled until all three checks pass and a slip exists.
  - AC-R004-02: Return without a reason is rejected on the server.
  - AC-R004-03: A verified record cannot be verified twice; a stale version shows a
    conflict message.

**REQ-005 — Result Slip management**
- Status: Confirmed | Priority: Critical | Roles: Staff, Administrator; Student (own, Phase 2)
- Description: Accept PDF, PNG, JPEG, WebP and GIF up to 10 MiB, store them privately,
  preview them during review, replace them on correction and keep previous versions.
- Source: Trial `slips.js`; `supabase/schema.sql` bucket definition.
- Business reason: the slip is the evidence for a verified result.
- Functional requirements: MIME allowlist; magic-byte verification; size limit; UUID
  storage path; no public URL; signed URL issued after authorization with 60-second TTL;
  one current slip per attempt; archived slips retrievable by staff.
- Dependencies: none.
- Features: FEAT-009, FEAT-015.
- Acceptance criteria:
  - AC-R005-01: SVG, HTML and executables are rejected.
  - AC-R005-02: A slip has no anonymous access path.
  - AC-R005-03: Replacing a slip keeps the previous file available to staff.

**REQ-006 — Correction and resubmission**
- Status: Confirmed | Priority: High | Roles: Staff (Phase 1), Student (own, Phase 2)
- Description: A `Returned` submission can be edited and resubmitted as the same exam
  attempt. The previous values and the previous slip are archived as a revision.
- Source: Trial `corrections.js`.
- Business reason: data-entry errors must be correctable without losing history.
- Functional requirements: editable fields; mandatory slip present; uniqueness re-checked;
  status resets to `Awaiting verification`; reviewer fields cleared; revision snapshot;
  audit entry; notification.
- Dependencies: REQ-004, REQ-005.
- Features: FEAT-013, FEAT-014, FEAT-015.
- Acceptance criteria:
  - AC-R006-01: Resubmitting a returned record creates a revision containing the old values.
  - AC-R006-02: A verified record cannot be edited by staff or students.
  - AC-R006-03: The resubmitted record re-enters the verification queue.

**REQ-007 — Progress calculation**
- Status: Confirmed | Priority: High | Roles: all authenticated with scope
- Description: For each assigned category, progress is the number of distinct subjects
  with a verified pass divided by the number of subjects in that category.
- Source: Trial `app.js` student table; `features.js` timeline.
- Business reason: staff need one consistent progress figure.
- Functional requirements: only `Verified` + `Pass` counts; distinct subject; denominator
  from the active catalogue; percentage rounded to a whole number for display; unassigned
  categories with history remain visible and are labelled.
- Dependencies: REQ-002, REQ-004.
- Features: FEAT-016.
- Acceptance criteria:
  - AC-R007-01: An unverified pass does not change progress.
  - AC-R007-02: Two passes in the same subject count once.
  - AC-R007-03: Progress never exceeds 100% after a catalogue change.

**REQ-008 — Completion window**
- Status: Confirmed | Priority: High | Roles: all authenticated with scope
- Description: Each category has an 18-month completion window that starts at the end of
  the month of the first recorded attempt for that student and category. The deadline is
  the last day of the eighteenth following month. Failed attempts start the window too.
- Source: Trial `progress.js`; CAAT FCL.025(b)(2) reference shown in the trial.
- Business reason: students must complete all papers within the regulatory window.
- Functional requirements: per category; includes failed attempts; provisional when the
  earliest attempt is unverified; MER has no automatic deadline; status labels; day count.
- Dependencies: REQ-003.
- Features: FEAT-017.
- Acceptance criteria:
  - AC-R008-01: First attempt 2026-10-20 produces a deadline of 2028-04-30.
  - AC-R008-02: A first attempt on the last day of a month still uses that month.
  - AC-R008-03: MER shows "Deadline rule pending" and no date.

**REQ-009 — Attempt grid**
- Status: Confirmed | Priority: Medium | Roles: all authenticated with scope
- Description: For each subject, show recorded attempts in columns 1 to 4. Later attempts
  remain available in the timeline and history.
- Source: Trial `catalogue.js`.
- Business reason: staff and students read progress as a grid.
- Functional requirements: category sections; subject rows; four attempt columns; cell
  shows result, date and status; empty cell shows a dash; later attempts surfaced with a
  note; selecting a cell opens attempt detail.
- Dependencies: REQ-003, REQ-007.
- Features: FEAT-018.
- Acceptance criteria:
  - AC-R009-01: Each subject shows four columns, labelled Attempt 1 to Attempt 4.
  - AC-R009-02: An attempt numbered 5 is not lost; it appears in the timeline.
  - AC-R009-03: Selecting a cell discloses the attempt detail for authorized roles only.

**REQ-010 — Dashboard**
- Status: Confirmed | Priority: High | Roles: Staff, Administrator
- Description: Show four KPI cards (active students, recorded attempts, awaiting
  verification, verified passes), an exam-month filter, recent attempts, a verification
  preview and a deadline watchlist.
- Source: Trial overview page and month filter.
- Business reason: staff need a daily starting point.
- Functional requirements: month filter; clear filter; KPI recalculation; export action;
  recent attempts sorted by exam date; bounded lists.
- Dependencies: REQ-003, REQ-007, REQ-008, REQ-011.
- Features: FEAT-019.
- Acceptance criteria:
  - AC-R010-01: Applying a month changes all four KPI values consistently.
  - AC-R010-02: Clearing the filter restores the all-time values.
  - AC-R010-03: The export action produces the monthly CSV for the selected month.

**REQ-011 — Monthly CSV report**
- Status: Confirmed | Priority: High | Roles: Staff, Administrator
- Description: Export the attempts for a month as a UTF-8 CSV with a BOM, CRLF line
  endings, every cell quoted and formula injection neutralised.
- Source: Trial `reports.js`.
- Business reason: monthly reporting to the standards owner.
- Functional requirements: fixed column list; month filter; deterministic sort by exam
  date then student number; audit entry; filename `TIF-exam-report-YYYY-MM.csv` or
  `TIF-exam-report-all-months.csv`.
- Dependencies: REQ-003.
- Features: FEAT-020.
- Acceptance criteria:
  - AC-R011-01: The file opens in Excel with Thai and English text intact.
  - AC-R011-02: A note beginning with `=` is exported with a leading apostrophe.
  - AC-R011-03: The export is recorded in the audit log.

**REQ-012 — Verification queue and activity**
- Status: Confirmed | Priority: High | Roles: Staff, Administrator
- Description: Provide the queue of submissions awaiting verification with filters and a
  record-level activity history.
- Source: Trial verification queue and activity panel.
- Business reason: staff need one place to clear the review work.
- Functional requirements: default awaiting filter; oldest-first order; category filter;
  student search; age indicator; record-level audit on the review screen.
- Dependencies: REQ-004, REQ-020.
- Features: FEAT-011, FEAT-022.
- Acceptance criteria:
  - AC-R012-01: A newly submitted record appears in the queue within one refresh.
  - AC-R012-02: Filtering by category shows only matching records.
  - AC-R012-03: The queue never shows verified records in the awaiting tab.

**REQ-013 — Exam links**
- Status: Confirmed | Priority: Low | Roles: all authenticated
- Description: Link to the ASPEQ candidate portal and CAAT EMPIC portal in a new tab,
  with guidance that TIF never stores passwords.
- Source: Trial `accounts.js` `examLinks`.
- Business reason: staff and students need the official portals.
- Functional requirements: two links; `target="_blank"`; `rel="noopener noreferrer"`;
  no credentials stored.
- Dependencies: none.
- Features: FEAT-024.
- Acceptance criteria:
  - AC-R013-01: Both links open the correct host in a new tab.
  - AC-R013-02: No password field exists on the page.

**REQ-014 — Role distinction**
- Status: Confirmed | Priority: Critical | Roles: Administrator, Staff, Student (Phase 2)
- Description: The system distinguishes Administrator, Staff and Student and enforces the
  distinction on the server for every page and action.
- Source: Trial role selector; `README.txt`; `supabase/README.md`.
- Business reason: the trial selector is not authorization; production needs a defensible
  control.
- Functional requirements: role stored on the account; session identifies the account;
  every action revalidates role and active status from the database; direct URL access is
  checked; unauthorized users receive 403.
- Dependencies: REQ-018, REQ-019.
- Features: FEAT-001, FEAT-002.
- Acceptance criteria:
  - AC-R014-01: A staff account cannot open account administration or the audit log.
  - AC-R014-02: A signed-out request to a protected route redirects to sign-in.
  - AC-R014-03: A deactivated account loses access on the next request.

**REQ-015 — Duplicate attempt prevention**
- Status: Confirmed | Priority: High | Roles: Staff, Administrator
- Description: Reject a second attempt with the same student, category, subject and
  attempt number.
- Source: Trial submit and correction validation; schema uniqueness.
- Business reason: duplicate rows corrupt progress and reports.
- Functional requirements: database unique constraint; service returns `CONFLICT` with a
  helpful message; correction re-check excludes the current record.
- Dependencies: REQ-003.
- Features: FEAT-010.
- Acceptance criteria:
  - AC-R015-01: The database rejects the duplicate even if the UI is bypassed.
  - AC-R015-02: The user sees which combination already exists.

**REQ-016 — In-app notifications**
- Status: Confirmed | Priority: Medium | Roles: Staff, Administrator; Student (own, Phase 2)
- Description: Create an in-app notification when a result is returned for correction and
  allow the recipient to mark it read. Email status is recorded but delivery is not
  configured.
- Source: Trial `corrections.js` `correctionNotification`.
- Business reason: corrections must reach the student or the responsible staff member.
- Functional requirements: notification row on return; read state; inbox; no email sent in
  Phase 1.
- Dependencies: REQ-004, REQ-006.
- Features: FEAT-023.
- Acceptance criteria:
  - AC-R016-01: Returning a result creates exactly one notification.
  - AC-R016-02: Marking it read persists across sessions.
  - AC-R016-03: The UI never claims an email was sent.

**REQ-017 — Student profile and ASPEQ username**
- Status: Confirmed | Priority: Medium | Roles: Administrator (edit), Staff (read)
- Description: Show student details, assigned exam types and the optional ASPEQ username.
  Passwords are never stored.
- Source: Trial `features.js` profile and ASPEQ panel.
- Business reason: staff need the correct portal username when supporting a student.
- Functional requirements: profile detail; ASPEQ username editable by administrator only;
  explicit "passwords are not stored" note.
- Dependencies: REQ-001.
- Features: FEAT-006.
- Acceptance criteria:
  - AC-R017-01: The username saves and displays without a password field.
  - AC-R017-02: Staff see the username read-only.

**REQ-046 — Student self-submission**
- Status: Confirmed (owner approval 2026-11-10, DC-012) | Priority: High | Roles: Student
  (own), Staff and Administrator (verify)
- Description: A signed-in student with a linked, active student record may submit one
  exam attempt for themself: exam type, subject, exam date, attempt number, result, optional
  score, optional note and a mandatory official Result Slip. The record is always created as
  `Awaiting verification` and never counts as progress until staff or an administrator
  approves it.
- Source: Product owner instruction on 2026-11-10 approving Phase 2B self-submission.
- Business reason: removes manual transcription between the student and the training office
  while keeping the official slip and the verification decision with the office.
- Functional requirements: server-side feature flag `feature.student_submission`; ownership
  derived only from `users.student_id` in the session, never from the form; student sign-in
  required; duplicate `(student, category, subject, attempt number)` rejected; the upload
  route accepts a student only when the flag is on; audit `attempt.created` records the
  student actor; no self-verification, self-return or reopen.
- Dependencies: REQ-003, REQ-004, REQ-005, REQ-015, REQ-042.
- Features: FEAT-030.
- Acceptance criteria:
  - AC-R046-01: A student creates an attempt only for their own linked record; a forged
    student number is ignored.
  - AC-R046-02: The record is `Awaiting verification`; progress is unchanged until approval.
  - AC-R046-03: When the flag is off, the page renders the not-found screen and the action
    and upload URL are rejected.
  - AC-R046-04: A duplicate attempt number is rejected with a field-level error.
  - AC-R046-05: The audit row identifies the student actor and the attempt.

### 6.3.3 Derived requirements

**REQ-018 — Authentication and sessions**
- Status: Derived | Priority: Critical | Roles: all
- Description: Replace the trial selector with real email and password authentication,
  Argon2id hashing, server-side sessions and sign-out.
- Source: Trial limitation; `README.txt`.
- Business reason: REQ-014 cannot be met without authenticated identity.
- Functional requirements: credentials sign-in; generic failure message; rate limiting;
  8-hour rolling JWT session; sign-out; forced password change when required.
- Dependencies: none.
- Features: FEAT-001, FEAT-026.
- Acceptance criteria:
  - AC-R018-01: A correct password signs the user in; a wrong one returns a generic error.
  - AC-R018-02: Six failed attempts for one email within 15 minutes are blocked.
  - AC-R018-03: Sign-out clears the session cookie.

**REQ-019 — Server-side authorization and data scoping**
- Status: Derived | Priority: Critical | Roles: all
- Description: Authorize every read and write on the server using the current database
  role and resource ownership.
- Source: Security review of the trial.
- Business reason: hiding a button is not authorization.
- Functional requirements: policy module; `requireUser` and `requireRole`; student
  ownership checks; 401 versus 403 semantics; no role from a query parameter.
- Dependencies: REQ-018.
- Features: FEAT-002.
- Acceptance criteria:
  - AC-R019-01: Every server action rejects an unauthenticated call.
  - AC-R019-02: A student can read only their own records (Phase 2).
  - AC-R019-03: A direct URL to an admin route returns 403 for staff.

**REQ-020 — Audit trail**
- Status: Derived | Priority: High | Roles: Administrator (read), Staff (record-level read)
- Description: Append an immutable audit entry for every mutation, including actor,
  action, entity, before and after values, request ID and timestamp.
- Source: Trial free-text audit strings.
- Business reason: corrections and verifications must be defensible.
- Functional requirements: same transaction as the mutation; append-only trigger; no
  secrets or slip contents; retention at least 3 years.
- Dependencies: REQ-018.
- Features: FEAT-022.
- Acceptance criteria:
  - AC-R020-01: Approving a result writes exactly one audit row.
  - AC-R020-02: The database rejects update and delete on the audit table.
  - AC-R020-03: Audit rows contain no passwords, tokens or signed URLs.

**REQ-021 — Search, filter, sort and pagination**
- Status: Derived | Priority: High | Roles: Staff, Administrator
- Description: Provide bounded, server-driven lists with stable sorting and pagination.
- Source: Scale requirement; trial was unpaginated.
- Business reason: lists grow continuously; unbounded rendering is not viable.
- Functional requirements: page size 25 for students and 50 for records; whitelisted sort
  fields; URL state; debounced search; maximum page size 100.
- Dependencies: REQ-001, REQ-003.
- Features: FEAT-005, FEAT-025.
- Acceptance criteria:
  - AC-R021-01: Every list is paginated and shows a total count.
  - AC-R021-02: Reloading a URL preserves filters and sort.
  - AC-R021-03: An unsupported sort field falls back to the default without error.

**REQ-022 — Deadline compliance reporting**
- Status: Derived | Priority: High | Roles: Staff, Administrator
- Description: Report students by deadline state: overdue, due within 30 days, due within
  90 days, in progress, completed or not started, per category.
- Source: Trial timeline status labels.
- Business reason: the window is the regulator-facing risk.
- Functional requirements: as-of date; category filter; CSV export; links to student
  profiles; MER excluded from deadline classification.
- Dependencies: REQ-008.
- Features: FEAT-021.
- Acceptance criteria:
  - AC-R022-01: A student 1 day past the deadline appears as overdue.
  - AC-R022-02: Completed means every subject has a verified pass within the window.
  - AC-R022-03: MER students are listed separately.

**REQ-023 — Verification aging**
- Status: Derived | Priority: Medium | Roles: Staff, Administrator
- Description: Show how long each submission has waited and prioritise the oldest.
- Source: Operational risk.
- Business reason: unreviewed submissions delay reporting and corrections.
- Functional requirements: age in days from `submitted_at`; oldest-first default; visual
  emphasis after 3 days.
- Dependencies: REQ-012.
- Features: FEAT-011.
- Acceptance criteria:
  - AC-R023-01: Age is computed against the current time in Asia/Bangkok.
  - AC-R023-02: Default order is oldest first.

**REQ-024 — Account administration**
- Status: Derived | Priority: Critical | Roles: Administrator
- Description: Create, role-change, deactivate and reactivate staff and administrator
  accounts; reset passwords; never allow the last admin to be removed.
- Source: Initial account list; trial limitation.
- Business reason: accounts must be provisioned without a committed seed password.
- Functional requirements: create with initial password and forced change; role change;
  deactivate; reset; account list; self-protection invariants.
- Dependencies: REQ-018.
- Features: FEAT-003.
- Acceptance criteria:
  - AC-R024-01: An administrator cannot deactivate or demote their own account.
  - AC-R024-02: At least one active administrator always remains.
  - AC-R024-03: A reset password must be changed at the next sign-in.

**REQ-025 — Concurrency control**
- Status: Derived | Priority: High | Roles: Staff, Administrator
- Description: Prevent two staff from verifying or returning the same submission at the
  same time.
- Source: Shared-database risk absent from the single-browser trial.
- Business reason: duplicate decisions break the audit narrative.
- Functional requirements: expected version in the decision; conditional update; stale
  version returns `STALE_VERSION` and a reload prompt.
- Dependencies: REQ-004.
- Features: FEAT-012.
- Acceptance criteria:
  - AC-R025-01: A second decision on the same version fails without changing data.
  - AC-R025-02: The message states that the record changed and offers a reload.

**REQ-026 — Export governance**
- Status: Derived | Priority: Medium | Roles: Staff, Administrator
- Description: Every export is authorized, injection-safe and audited.
- Source: Trial CSV helper.
- Business reason: exported student data leaves the system.
- Functional requirements: role check; CSV hardening; audit action `report.exported`;
  no exports on public routes.
- Dependencies: REQ-011.
- Features: FEAT-020, FEAT-021.
- Acceptance criteria:
  - AC-R026-01: A deactivated account cannot export.
  - AC-R026-02: Each export records actor, report type and filter.

**REQ-027 — Private slip access**
- Status: Derived | Priority: Critical | Roles: Staff, Administrator, Student (own, Phase 2)
- Description: Issue a short-lived signed URL only after authorization; never expose a
  durable URL.
- Source: Confidentiality requirement.
- Business reason: slips contain personal identity and exam evidence.
- Functional requirements: signed TTL 60 seconds; no-store; authorization before signing;
  audit optional (view event may be logged without the URL).
- Dependencies: REQ-005, REQ-019.
- Features: FEAT-009.
- Acceptance criteria:
  - AC-R027-01: An unauthenticated request returns 401.
  - AC-R027-02: A staff member can view any slip; a student only their own (Phase 2).
  - AC-R027-03: No signed URL is stored server-side.

**REQ-028 — Bangkok date semantics**
- Status: Derived | Priority: High | Roles: all
- Description: Treat exam dates as calendar dates and evaluate "today" in Asia/Bangkok.
- Source: Trial `todayBangkok`.
- Business reason: UTC storage must not shift a late-evening entry to the next day.
- Functional requirements: `date` columns; `YYYY-MM-DD` strings; Bangkok today helper;
  display `dd MMM yyyy`.
- Dependencies: none.
- Features: FEAT-016, FEAT-017.
- Acceptance criteria:
  - AC-R028-01: An entry at 23:30 Bangkok on 2026-11-07 uses 2026-11-07.
  - AC-R028-02: No date is parsed through the local machine timezone.

**REQ-029 — Safe archival instead of deletion**
- Status: Derived | Priority: High | Roles: Administrator
- Description: Students are archived, never deleted. Attempts, slips, revisions and audit
  rows are never deleted by users.
- Source: Audit and compliance requirement.
- Business reason: deleting evidence destroys defensibility.
- Functional requirements: archive action; archived students excluded from active lists
  but available with a filter; records remain readable; no delete action.
- Dependencies: REQ-001.
- Features: FEAT-004.
- Acceptance criteria:
  - AC-R029-01: Archived students do not appear in active dashboard counts.
  - AC-R029-02: An archived student's history remains readable.
  - AC-R029-03: No user-facing delete operation exists for records.

**REQ-030 — Observability and health**
- Status: Derived | Priority: Medium | Roles: operations
- Description: Structured JSON logs, request IDs, health endpoint and error monitoring.
- Source: Production operations requirement.
- Business reason: failures must be diagnosable without exposing student data.
- Functional requirements: request ID per request; log mutations and failures; health
  endpoint checking database and storage; no PII in logs.
- Dependencies: none.
- Features: FEAT-029.
- Acceptance criteria:
  - AC-R030-01: A failed action returns a request ID that appears in logs.
  - AC-R030-02: Health returns non-200 when the database is unreachable.
  - AC-R030-03: Logs contain no slip contents or signed URLs.

### 6.3.4 Proposed requirements (accepted for Phase 1)

**REQ-031 — Records explorer**
- Status: Proposed | Priority: Medium | Rationale: staff need to find an attempt by
  subject, date or status without first choosing a student.
- Description: Filterable list of all attempts with student, category, subject, exam date,
  result, status and reviewer.
- Dependencies: REQ-003, REQ-021. Features: FEAT-025.
- Acceptance criteria:
  - AC-R031-01: Filters combine and persist in the URL.
  - AC-R031-02: Opening a row goes to the attempt review detail.

**REQ-032 — Administrator reopen of a verified result**
- Status: Proposed | Priority: Medium | Rationale: data-entry mistakes discovered after
  approval otherwise require a database change.
- Description: An administrator may reopen a verified attempt with a mandatory reason. The
  status returns to `Awaiting verification`, the revision is archived and the action is
  audited.
- Dependencies: REQ-004, REQ-020. Features: FEAT-028.
- Acceptance criteria:
  - AC-R032-01: Only an administrator can reopen.
  - AC-R032-02: A reason is mandatory.
  - AC-R032-03: The previous verified state is preserved in revisions.

**REQ-033 — Notification inbox**
- Status: Proposed | Priority: Medium | Rationale: returned results need a durable
  destination while email is unavailable.
- Description: Inbox with unread count, read marking and links to the related attempt.
- Dependencies: REQ-016. Features: FEAT-023.
- Acceptance criteria:
  - AC-R033-01: Unread count is accurate for the signed-in user.
  - AC-R033-02: A notification links to an authorized attempt or is not shown.

**REQ-034 — First-login change and administrative reset**
- Status: Proposed | Priority: High | Rationale: initial passwords must not persist.
- Description: New accounts and reset accounts must change the password before using the
  workspace.
- Dependencies: REQ-018, REQ-024. Features: FEAT-026.
- Acceptance criteria:
  - AC-R034-01: A user with `must_change_password` cannot open other pages.
  - AC-R034-02: The new password is at least 12 characters.

**REQ-035 — Catalogue version registry**
- Status: Proposed | Priority: Low | Rationale: ASPEQ updates the catalogue; reports must
  state which version was used.
- Description: Store the catalogue version label and effective date in `system_settings`
  and display it on the catalogue and reports.
- Dependencies: REQ-002. Features: FEAT-007.
- Acceptance criteria:
  - AC-R035-01: The version is displayed on the catalogue and the CSV.
  - AC-R035-02: A catalogue change is a reviewed seed migration, not a UI edit.

**REQ-036 — Deadline watchlist**
- Status: Proposed | Priority: Medium | Rationale: staff need early warning on the
  dashboard.
- Description: Dashboard panel listing students with an overdue window or a deadline
  within 90 days, with links to their profiles.
- Dependencies: REQ-008, REQ-022. Features: FEAT-019, FEAT-021.
- Acceptance criteria:
  - AC-R036-01: The panel is ordered by nearest deadline.
  - AC-R036-02: Students with no attempts are excluded.

### 6.3.5 Assumed requirements

**REQ-037 — Staff correction while the student portal is disabled**
- Status: Assumed | Priority: Critical | Assumption A-11
- Description: Staff may edit and resubmit their own institution's returned records in
  Phase 1, because students cannot sign in.
- Acceptance criteria:
  - AC-R037-01: A staff member can resubmit a returned record with a slip and note.
  - AC-R037-02: The action is audited with the staff actor.

**REQ-038 — English UI**
- Status: Assumed | Priority: Medium | Assumption A-07
- Description: All UI copy is English; student names and notes may contain Thai.
- Acceptance criteria:
  - AC-R038-01: Layout supports Thai names without truncation at 200% zoom.

**REQ-039 — Institutional email domain**
- Status: Assumed | Priority: Medium | Assumption A-02, OQ-05
- Description: Staff and administrator accounts must use an `@tif.ac.th` address.
  Student accounts, when enabled, may use any valid address.
- Acceptance criteria:
  - AC-R039-01: Creating a staff account with another domain is rejected.

**REQ-040 — Next-attempt suggestion**
- Status: Assumed | Priority: Low | Rationale: reduces duplicate-entry errors.
- Description: The submit form prefills the next unused attempt number for the selected
  student, category and subject; the user may override it.
- Acceptance criteria:
  - AC-R040-01: Suggestion equals the highest existing attempt plus one.
  - AC-R040-02: Empty history suggests 1.

**REQ-041 — Single-tenant deployment**
- Status: Assumed | Priority: Medium | Assumption A-01
- Description: One TIF standards team uses one deployment; no tenant column is added.
- Acceptance criteria:
  - AC-R041-01: No screen exposes a tenant selector.

### 6.3.6 Blocked requirements

**REQ-042 — Student portal enablement**
- Status: Delivered (Phase 2A, DC-012 self-submission and DC-018 correction)
- Description: Read-only progress, notifications, self-submission and correction/resubmission
  for students. Phase 2A (DC-006) is implemented: an administrator enables or disables
  student sign-in, creates one linked account per student, and the student reads only their
  own progress in `/my/progress`. Self-submission is delivered under REQ-046 and DC-012.
  DC-018 approves correction/resubmission (SCR-018) using existing student sign-in.
- Delivered on 2026-11-09: admin switch (audited), linked student accounts with forced
  password change, sign-in and session gating, own-record progress page, staff-route guards.
- Delivered on 2026-11-10: own submission page, ownership from the session, submission
  feature flag, audit and verification-queue integration (DC-012).
- DC-018 records the sign-in decision, security design review and rollout communication plan.
- Acceptance criteria:
  - AC-R042-01: A student can read only their own record. Verified.
  - AC-R042-02: A student cannot read another student's slip by URL manipulation. Verified by
    the own-record scope in the service and the 403 staff-route guard.
  - AC-R042-03: Staff retain full Phase 1 access. Verified.

**REQ-043 — Automated email notifications**
- Status: Blocked | Blocker: BLK-02
- Description: Send return and verification notices by email. The `notifications` table
  and status fields are designed; no provider is selected and no email is sent in Phase 1.
- What is needed: provider decision (Microsoft Graph or transactional email), sender
  identity, template approval, bounce handling, consent.
- Acceptance criteria (for future enablement):
  - AC-R043-01: Failed sends are recorded with an error status.
  - AC-R043-02: No email contains a signed URL or slip content.

**REQ-044 — MER window, retake limits and result validity**
- Status: Blocked | Blocker: BLK-03
- Description: The trial shows only one MER item, no MER threshold and no retake cap.
  These rules must be confirmed by the standards owner before any automated enforcement.
- What is needed: written rules with effective dates and edge cases.
- Current treatment: no MER deadline; no hard retake cap; no validity computation.
- Acceptance criteria (for future enablement):
  - AC-R044-01: Rules are recorded with a change-log entry before implementation.

**REQ-045 — Data residency and SharePoint integration**
- Status: Blocked | Blocker: BLK-04
- Description: Decide whether production data must live in school-managed SharePoint or
  Microsoft 365 rather than Supabase. The application persists to Supabase until that
  decision is recorded.
- What is needed: owner and IT decision, migration plan, storage adapter review.
- Acceptance criteria (for future enablement):
  - AC-R045-01: The decision and its date are recorded in the change log.


## 6.4 FEATURE INVENTORY

Features are grouped by business domain. Each feature lists the roles that use it, the
requirements it satisfies, the rules that constrain it, its dependencies, its priority
and its acceptance criteria. `Core` features are required for the Phase 1 workflow;
`Supporting` features protect or operate it; `Optional` features add value without
blocking the workflow; `Phase 2` features are designed but blocked.

### 6.4.1 Identity and access

**FEAT-001 — Authentication and sessions**
- Type: Core. Roles: all. Requirements: REQ-018, REQ-034, REQ-038. Priority: Critical.
  Depends: none.
- Purpose: establish a trustworthy identity for every request.
- Capabilities: email and password sign-in; Argon2id verification; 8-hour rolling JWT
  session; sign-out; forced password change; generic failure messages; login throttling.
- Rules: BR-034, BR-035, BR-036, BR-037.
- Acceptance criteria: a valid credential signs in and lands on the role default page; an
  invalid credential returns the same message for unknown email and wrong password; the
  sixth failure in 15 minutes is throttled; sign-out removes access.

**FEAT-002 — Role-based authorization**
- Type: Core. Roles: all. Requirements: REQ-014, REQ-019. Priority: Critical.
  Depends: FEAT-001.
- Purpose: enforce the permission matrix on the server for every read and write.
- Capabilities: policy module; `requireUser` and `requireRole`; ownership scoping for
  students; 401 and 403 semantics; direct URL protection.
- Rules: BR-032, BR-054.
- Acceptance criteria: a staff account receives 403 on admin-only routes; a student
  (Phase 2) can read only their own record; every server action revalidates.

**FEAT-003 — Staff account administration**
- Type: Core. Roles: Administrator. Requirements: REQ-024, REQ-034, REQ-039.
  Priority: Critical. Depends: FEAT-001, FEAT-002.
- Purpose: provision and revoke access without a committed seed password.
- Capabilities: account list; create with initial password; change role; deactivate and
  reactivate; reset password; last-admin and self-protection invariants.
- Rules: BR-033, BR-034, BR-037.
- Acceptance criteria: the five initial holders are created manually; no password exists
  in the repository; the last active administrator cannot be removed; a reset forces a
  password change at next sign-in.

**FEAT-026 — Account self-service**
- Type: Supporting. Roles: all authenticated. Requirements: REQ-018, REQ-034.
  Priority: High. Depends: FEAT-001.
- Purpose: let a user replace their own password and see their account identity.
- Capabilities: own profile; change password with current-password confirmation; forced
  change screen; password policy feedback.
- Rules: BR-034, BR-037.
- Acceptance criteria: a correct current password and a compliant new password succeed;
  a wrong current password fails; the forced-change gate blocks other pages.

### 6.4.2 Student management

**FEAT-004 — Student registry**
- Type: Core. Roles: Administrator (write), Staff (read). Requirements: REQ-001, REQ-029.
  Priority: Critical. Depends: FEAT-007.
- Purpose: maintain the authoritative list of students and their exam assignment.
- Capabilities: create; view; edit; archive; unique student number and email; course and
  exam-type assignment; optional ASPEQ username.
- Rules: BR-027, BR-028, BR-029, BR-030, BR-031, BR-053.
- Acceptance criteria: duplicate identifiers are rejected; at least one exam type is
  required; archived students disappear from active lists but keep history.

**FEAT-005 — Student search and directory**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-021. Priority: High.
  Depends: FEAT-004.
- Purpose: find a student quickly among a growing registry.
- Capabilities: server-side search by name, number or course; filters by course, exam
  type and status; whitelisted sorting; pagination; URL state.
- Rules: BR-041, BR-042, BR-043.
- Acceptance criteria: partial and case-insensitive search works; filters combine; the
  URL restores the same view.

**FEAT-006 — Student profile and exam-type assignment**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-017, REQ-001.
  Priority: High. Depends: FEAT-004.
- Purpose: show one student's identity, assignment, progress and history in one place.
- Capabilities: detail cards; per-category progress; timeline; attempt grid; attempt
  history; ASPEQ username read/edit by role; edit dialog; archive action.
- Rules: BR-001, BR-002, BR-004, BR-030.
- Acceptance criteria: the profile shows every assigned category; removed categories with
  history are labelled; staff cannot edit the ASPEQ username.

### 6.4.3 Catalogue

**FEAT-007 — Exam catalogue and version**
- Type: Supporting. Roles: all authenticated (read). Requirements: REQ-002, REQ-035.
  Priority: High. Depends: none.
- Purpose: define valid categories and subjects and publish the source version.
- Capabilities: category selector; subject tables; MER metadata; version label; seeds
  managed by migration; no UI editing.
- Rules: BR-002, BR-047, BR-051.
- Acceptance criteria: subject counts match the approved catalogue; the version is shown;
  no edit control exists.

### 6.4.4 Results capture

**FEAT-008 — Attempt capture**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-003, REQ-015, REQ-040.
  Priority: Critical. Depends: FEAT-004, FEAT-007, FEAT-009.
- Purpose: record an exam attempt with its official outcome and evidence.
- Capabilities: dependent selects; date and attempt validation; score; note; next-attempt
  suggestion; server-side validation; conflict feedback.
- Rules: BR-009, BR-010, BR-011, BR-012, BR-013, BR-014, BR-015.
- Acceptance criteria: valid submissions create an awaiting record; duplicates and future
  dates are rejected; the suggested attempt number is correct.

**FEAT-009 — Result Slip upload and storage**
- Type: Core. Roles: Staff, Administrator; Student (own, Phase 2). Requirements: REQ-005,
  REQ-027. Priority: Critical. Depends: none.
- Purpose: store confidential evidence privately and serve it only to authorized users.
- Capabilities: signed upload URL; direct browser upload; server-side inspection; move
  from quarantine; signed download; current-slip invariant; archive on replacement.
- Rules: BR-022, BR-023, BR-024, BR-057, BR-058.
- Acceptance criteria: invalid files never become current; no public URL exists; a signed
  URL expires after 60 seconds; an unauthorized download is rejected.

**FEAT-010 — Data integrity and duplicate guards**
- Type: Supporting. Roles: system. Requirements: REQ-015. Priority: High.
  Depends: FEAT-008.
- Purpose: keep attempt identity unique and references valid under concurrency.
- Capabilities: database unique constraint; composite category/subject foreign key;
  service-level conflict mapping; transaction boundaries.
- Rules: BR-009, BR-013, BR-038.
- Acceptance criteria: a duplicate is rejected at the database; a failed attempt insert
  leaves no orphan slip row; the user sees a field-level message.

### 6.4.5 Verification

**FEAT-011 — Verification queue**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-012, REQ-023.
  Priority: Critical. Depends: FEAT-008.
- Purpose: give staff one ordered list of work.
- Capabilities: tabs by status; category filter; student search; age indicator;
  oldest-first order; pagination; counts.
- Rules: BR-042, BR-046.
- Acceptance criteria: a new submission appears; verified records leave the awaiting tab;
  age is shown in days.

**FEAT-012 — Verification review and document checks**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-004, REQ-025.
  Priority: Critical. Depends: FEAT-009, FEAT-011.
- Purpose: evidence the review before a result counts.
- Capabilities: slip viewer; three mandatory checks; approve; version check; reviewer and
  timestamp; record activity.
- Rules: BR-016, BR-017, BR-018, BR-038, BR-039.
- Acceptance criteria: approve is blocked without all checks and a slip; concurrent
  decisions produce one success and one conflict; the audit row names the reviewer.

**FEAT-013 — Return for correction**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-004, REQ-006, REQ-016.
  Priority: High. Depends: FEAT-012.
- Purpose: send an incorrect submission back with a reason.
- Capabilities: mandatory reason; status change; notification creation; audit.
- Rules: BR-016, BR-050.
- Acceptance criteria: an empty reason is rejected; exactly one notification is created;
  the record leaves the awaiting queue with status Returned.

**FEAT-028 — Verified-result reopen**
- Type: Supporting. Roles: Administrator. Requirements: REQ-032. Priority: Medium.
  Depends: FEAT-012, FEAT-015.
- Purpose: correct a verified record without direct database access.
- Capabilities: admin-only action; mandatory reason; revision; status reset; audit.
- Rules: BR-018, BR-019, BR-020.
- Acceptance criteria: staff cannot reopen; a reason is required; the previous verified
  state is preserved in the revision history.

### 6.4.6 Corrections and revisions

**FEAT-014 — Correction and resubmission**
- Type: Core. Roles: Staff (Phase 1), Student (own, Phase 2). Requirements: REQ-006,
  REQ-037. Priority: High. Depends: FEAT-013, FEAT-009.
- Purpose: repair a returned submission without losing the attempt identity.
- Capabilities: prefilled form; editable fields; slip retention or replacement;
  uniqueness re-check; status reset; student note; notification read.
- Rules: BR-020, BR-021, BR-022, BR-048, BR-049.
- Acceptance criteria: the same attempt identity is kept; a revision is written; the
  record returns to the queue; the student note is stored.

**FEAT-015 — Revision history and slip archive**
- Type: Supporting. Roles: Staff, Administrator. Requirements: REQ-006, REQ-005.
  Priority: Medium. Depends: FEAT-009.
- Purpose: preserve every previous state and its evidence.
- Capabilities: revision list; previous values; previous slip download; audit link.
- Rules: BR-020, BR-022, BR-031.
- Acceptance criteria: each resubmission adds exactly one revision; a previous slip can
  be downloaded by staff; revisions cannot be deleted.

### 6.4.7 Progress and timeline

**FEAT-016 — Progress computation**
- Type: Core. Roles: all with scope. Requirements: REQ-007. Priority: High.
  Depends: FEAT-004, FEAT-007.
- Purpose: one consistent progress figure per category.
- Capabilities: verified-pass counting; distinct subjects; catalogue denominator; lifetime
  and in-window figures; percentage rounding.
- Rules: BR-001, BR-002, BR-003, BR-005.
- Acceptance criteria: only verified passes count; duplicates count once; the figure never
  exceeds the catalogue count.

**FEAT-017 — Completion window and timeline**
- Type: Core. Roles: all with scope. Requirements: REQ-008, REQ-022. Priority: High.
  Depends: FEAT-016.
- Purpose: show the 18-month regulatory window and the risk of missing it.
- Capabilities: per-category window; deadline; days remaining or overdue; status labels;
  provisional start; month track; timeline of attempts.
- Rules: BR-004, BR-005, BR-006, BR-007, BR-047.
- Acceptance criteria: the worked example is exact; status thresholds match; MER shows a
  pending rule; provisional is visible.

**FEAT-018 — Attempt grid**
- Type: Supporting. Roles: all with scope. Requirements: REQ-009. Priority: Medium.
  Depends: FEAT-016.
- Purpose: compact visual history per subject.
- Capabilities: category sections; four attempt columns; cell states; selection; later
  attempt note; keyboard reachable scroller.
- Rules: BR-008.
- Acceptance criteria: four columns per subject; empty cells show a dash; selecting a cell
  opens the authorized detail; attempt 5 is referenced in the timeline.

### 6.4.8 Reporting and discovery

**FEAT-019 — Dashboard**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-010, REQ-036.
  Priority: High. Depends: FEAT-008, FEAT-016, FEAT-017, FEAT-020.
- Purpose: daily starting point.
- Capabilities: KPI cards; exam-month filter; recent attempts; verification preview;
  deadline watchlist; export shortcut.
- Rules: BR-044, BR-045, BR-046.
- Acceptance criteria: the month filter recalculates all figures; the watchlist is ordered
  by nearest deadline; empty states are actionable.

**FEAT-020 — Monthly CSV report**
- Type: Core. Roles: Staff, Administrator. Requirements: REQ-011, REQ-026.
  Priority: High. Depends: FEAT-008.
- Purpose: repeatable monthly reporting.
- Capabilities: month filter; fixed columns; deterministic sort; hardened CSV; audit;
  streaming response.
- Rules: BR-025, BR-026, BR-055.
- Acceptance criteria: the file opens correctly in Excel; formula injection is neutralised;
  the export is audited.

**FEAT-021 — Deadline compliance reporting**
- Type: Supporting. Roles: Staff, Administrator. Requirements: REQ-022, REQ-036.
  Priority: High. Depends: FEAT-017.
- Purpose: list students by deadline risk.
- Capabilities: as-of date; category filter; state classification; CSV; profile links;
  MER separation.
- Rules: BR-004, BR-005, BR-006, BR-047.
- Acceptance criteria: the boundary cases are classified correctly; MER is separated;
  the CSV matches the screen.

**FEAT-025 — Records explorer**
- Type: Supporting. Roles: Staff, Administrator. Requirements: REQ-031.
  Priority: Medium. Depends: FEAT-008.
- Purpose: find an attempt without choosing a student first.
- Capabilities: combined filters; date range; sorting; pagination; detail link.
- Rules: BR-042, BR-043.
- Acceptance criteria: filters combine; URL state persists; a row opens the review detail.

### 6.4.9 Governance and utilities

**FEAT-022 — Audit trail**
- Type: Supporting. Roles: Administrator (global), Staff (record-level). Requirements:
  REQ-020, REQ-026. Priority: High. Depends: FEAT-002.
- Purpose: make every change defensible.
- Capabilities: append-only log; before/after; actor; request ID; global viewer; record
  activity; export events.
- Rules: BR-039, BR-055, BR-056.
- Acceptance criteria: every mutation produces one row; update and delete are rejected;
  the viewer exposes no secrets.

**FEAT-023 — In-app notifications**
- Type: Supporting. Roles: Staff, Administrator; Student (own, Phase 2).
  Requirements: REQ-016, REQ-033, REQ-043. Priority: Medium. Depends: FEAT-013.
- Purpose: durable delivery of return notices while email is unavailable.
- Capabilities: create on return; inbox; unread count; mark read; link to attempt; email
  status recorded but not sent.
- Rules: BR-050.
- Acceptance criteria: one notice per return; read state persists; the UI never claims an
  email was delivered.

**FEAT-024 — Exam links directory**
- Type: Optional. Roles: all authenticated. Requirements: REQ-013. Priority: Low.
  Depends: none.
- Purpose: convenient access to the official external portals.
- Capabilities: ASPEQ and CAAT EMPIC links; new tab; safety note.
- Rules: BR-052.
- Acceptance criteria: both links and the no-password note are present.

**FEAT-029 — Observability and health**
- Type: Supporting. Roles: operations. Requirements: REQ-030. Priority: Medium.
  Depends: none.
- Purpose: detect and diagnose failures.
- Capabilities: structured logs; request IDs; health endpoint; migration and build info;
  error boundaries.
- Rules: BR-056.
- Acceptance criteria: health reports database and storage state; logs contain request IDs
  and no PII.

### 6.4.10 Phase 2

**FEAT-027 — Student portal**
- Type: Phase 2. Roles: Student. Requirements: REQ-042, REQ-006. Priority: Phase 2A and
  self-submission and correction delivered under DC-012 and DC-018.
  Depends: FEAT-001, FEAT-002, FEAT-014, FEAT-016, FEAT-017, FEAT-018, FEAT-023.
- Purpose: read-only progress, self-submission and correction for the student themself.
- Capabilities: own progress; own timeline; own attempt grid; own notifications; submit an
  own attempt; correct and resubmit a returned attempt; no verification, no other
  student's data.
- Rules: BR-049, BR-059, BR-060.
- Acceptance criteria: ownership is enforced in the service; staff access is unchanged;
  the feature flags are server-side only.

**FEAT-030 — Student self-submission**
- Type: Phase 2. Roles: Student (own), Staff and Administrator (verify). Requirements:
  REQ-046, REQ-003, REQ-004, REQ-005. Priority: High, approved 2026-11-10 (DC-012).
  Depends: FEAT-002, FEAT-008, FEAT-009, FEAT-010, FEAT-011, FEAT-012, FEAT-027.
- Purpose: let a student report one exam attempt with an official Result Slip without
  waiting for office transcription, while the training office keeps verification control.
- Capabilities: own submission page (SCR-021); exam type, subject, exam date, attempt
  number, result, optional score, optional note and mandatory slip; record created as
  `Awaiting verification`; visible in the verification queue; progress unchanged until
  approval; no self-verification.
- Rules: BR-009 to BR-015, BR-049, BR-059, BR-060.
- Acceptance criteria: ownership comes only from the session; the flag is checked on the
  page, action and upload route; duplicates are rejected; audit records the student actor.

### 6.4.11 Feature summary

| Type | Features | Count |
| --- | --- | --- |
| Core | FEAT-001, 002, 003, 004, 005, 006, 008, 009, 011, 012, 013, 014, 016, 017, 019, 020 | 16 |
| Supporting | FEAT-007, 010, 015, 018, 021, 022, 023, 025, 026, 028, 029 | 11 |
| Optional | FEAT-024 | 1 |
| Phase 2 | FEAT-027, FEAT-030 | 2 |
| Total | | 30 |

---

## 6.5 USER ROLE AND PERMISSION MATRIX

### 6.5.1 Role definitions

**ROLE-ADMIN — Administrator (ผู้ดูแลระบบ)**
- Purpose: own the system and its data.
- Responsibilities: provision accounts; maintain students; correct records; investigate
  audit; confirm catalogue versions; manage the initial owner account.
- Accessible modules: every authenticated module.
- Data scope: all students, all attempts, all slips, all audit entries, all accounts.
- Resource ownership: owns the account registry and the catalogue version record.
- Allowed operations: read, create, update, archive, approve, reopen, export, manage.
- Restricted operations: cannot hard-delete records; cannot remove the last administrator;
  cannot disable their own account.

**ROLE-STAFF — Staff / Instructor (เจ้าหน้าที่ / ครู)**
- Purpose: operate the tracker day to day.
- Responsibilities: submit attempts; verify or return; correct returned records; monitor
  progress and deadlines; export monthly reports.
- Accessible modules: dashboard, students (read), results, verification, records, reports,
  catalogue, links, notifications, own profile.
- Data scope: all students in the single tenant; all attempts and slips needed to verify.
- Resource ownership: owns attempts they submitted, but may act on any attempt as part of
  the verification duty.
- Allowed operations: read students; create attempts; read slips; approve; return;
  correct and resubmit returned records; export reports; mark own notifications read.
- Restricted operations: create or edit students; archive students; edit ASPEQ usernames;
  manage accounts; open the global audit log; reopen verified records.

**ROLE-STUDENT — Student (นักเรียน, Phase 2)**
- Purpose: read own progress and respond to corrections when approved.
- Responsibilities: keep contact details current through staff; correct returned data.
- Accessible modules: own progress, own attempts, own notifications.
- Data scope: only the student record linked to the account.
- Resource ownership: own record, own attempts, own slips, own notifications.
- Allowed operations: read own data; correct and resubmit own returned attempt.
- Restricted operations: read any other student; verify; export; view the catalogue editor;
  view audit.

**ROLE-SYSTEM — System (internal, not a user)**
- Purpose: cron cleanup and health checks.
- Access: no session; authenticated by a dedicated `CRON_SECRET`; may delete quarantine
  objects and prune rate-limit rows only.

### 6.5.2 Permission matrix

Legend: `Y` allowed, `N` denied, `O` own records only, `F` feature-flagged (available only
when the server-side flag is on), `-` not applicable.

| Resource / operation | Administrator | Staff | Student (Phase 2) |
| --- | --- | --- | --- |
| Students — read | Y | Y | O |
| Students — create | Y | N | N |
| Students — update | Y | N | N |
| Students — archive | Y | N | N |
| Students — hard delete | N | N | N |
| Attempts — read | Y | Y | O |
| Attempts — create | Y | Y | O, F (self-submission, awaiting only) |
| Attempts — correct returned | Y | Y | O, F |
| Attempts — verify or return | Y | Y | N |
| Attempts — reopen verified | Y | N | N |
| Slips — read | Y | Y | O |
| Slips — upload or replace | Y | Y | O, F (self-submission only) |
| Slips — delete | N | N | N |
| Verification queue | Y | Y | N |
| Records explorer | Y | Y | N |
| Reports and CSV export | Y | Y | N |
| Catalogue — read | Y | Y | Y |
| Catalogue — manage | N (migration only) | N | N |
| Accounts — read | Y | N | N |
| Accounts — create or manage | Y | N | N |
| Audit — global view | Y | N | N |
| Audit — record activity | Y | Y | O, F (own actions only) |
| Notifications — own | Y | Y | O |
| Notifications — outbox | Y | Y | N |
| Settings — catalogue version | Y | N | N |
| Health endpoint | Y | Y | Y |

### 6.5.3 Authorization enforcement points

| Layer | Control | Notes |
| --- | --- | --- |
| Middleware | Session cookie presence only | Optimistic redirect; never the only control |
| Route layout | `requireUser` and role gate | Runs on the server for every request |
| Page | Data scoping query | Never fetch a record before authorization |
| Server action | `requireUser`, `requireRole`, Zod parse | Mandatory; a layout check is insufficient |
| Service | Business authorization and ownership | Final decision point for student ownership |
| Repository | Parameterised queries only | No authorization decisions |
| Database | Constraints, unique keys, append-only trigger | Integrity, not authorization |

### 6.5.4 Unauthorized and forbidden behaviour

| Situation | Page behaviour | Action or route behaviour |
| --- | --- | --- |
| No session | 302 to `/sign-in?callbackUrl=<path>` | `401 UNAUTHENTICATED` |
| Expired session | Same as no session, with an explanatory notice | `401 SESSION_EXPIRED` |
| Authenticated, wrong role | Render `/forbidden` with 403 status | `403 FORBIDDEN` |
| Deactivated account | Session cleared, redirect to sign-in with notice | `401 ACCOUNT_DISABLED` |
| Student requesting another student | 404 (do not confirm existence) | `404 NOT_FOUND` |
| Direct URL to an admin route as staff | 403 page, navigation preserved | `403 FORBIDDEN` |
| Feature flag off | 404 for student routes | `403 FEATURE_DISABLED` |
| CSRF or origin failure (Auth.js/Next) | Form error with retry | `403 INVALID_ORIGIN` |
| Rate limited | Explain and show retry time | `429 RATE_LIMITED` |

Cross-tenant access is not applicable because the product is single-tenant (A-01).


---

## 6.6 BUSINESS WORKFLOWS

Each workflow records the actors, entry and exit conditions, the state changes at every
step, and the failure and recovery paths. Screen, API and rule references point to the
sections that define the exact behaviour.

### WF-001 — Sign-in and session establishment
- Purpose: establish an authenticated session for a provisioned account.
- Actors: Administrator and Staff on SCR-001; Student on SCR-022.
- Entry conditions: an active account exists; the matching sign-in route is reachable.
- Trigger: the user submits the sign-in form on the page for their role.
- Required data: email, password, audience, account status, role, `must_change_password`.
- Main steps:
  1. The user opens `/sign-in` (staff/administrator) or `/student/sign-in` (student); if a
     valid session exists, the role default page is shown.
  2. The user enters email and password; the browser performs format checks only.
  3. The server normalises the email, applies the login rate limit, loads the account and
     verifies the Argon2id hash.
  4. The server checks that the account role matches the page audience (BR-061) and, for a
     student, that student sign-in is enabled.
  5. On success the session is created, `last_login_at` is updated and the login counters
     reset. On failure a generic or page-specific message is returned; a wrong-password
     failure increments the counter.
  6. The layout reads the account from the database. A deactivated account is rejected.
  7. `must_change_password` redirects to the forced password-change screen before any
     other page is served.
- Decision points: valid or invalid credentials; wrong sign-in page; active or disabled
  account; portal flag; password change required or not.
- Alternative paths: already signed in; password change required; disabled account.
- Failure paths: rate limited; database unavailable; cookie rejected.
- Recovery: retry after the stated window; contact an administrator for a reset.
- Final state: an authenticated session with a role, or an unchanged anonymous state.
- Related: FEAT-001, FEAT-026, SCR-001, SCR-016, API-001, API-002, API-017, BR-034,
  BR-035, BR-036, BR-037.

### WF-002 — Student onboarding
- Purpose: create the student record that every attempt belongs to.
- Actors: Administrator.
- Entry conditions: signed in as Administrator; catalogue seeded.
- Trigger: "Create student" from the students list.
- Required data: student number, full name, email, course, at least one exam type,
  optional ASPEQ username.
- Main steps:
  1. The form loads the active courses and exam categories.
  2. The administrator enters the details and selects one or more exam types.
  3. The client checks required fields and email shape.
  4. The server authorises the Administrator role and validates with Zod.
  5. The service checks uniqueness of student number and email, case-insensitively.
  6. A transaction inserts the student and the exam-type rows and writes the audit entry.
  7. The response redirects to the new profile with a success toast.
- Decision points: duplicate number or email; invalid course; empty exam type list.
- Alternative paths: cancel returns to the list without changes.
- Failure paths: validation error; conflict; database failure.
- Recovery: field errors preserve the form; the user corrects and resubmits.
- Final state: an active student with assigned exam types and an audit row.
- Related: FEAT-004, FEAT-006, SCR-004, API-003, BR-027, BR-028, BR-029.

### WF-003 — Result submission with slip capture
- Purpose: record one exam attempt with its official evidence.
- Actors: Staff, Administrator.
- Entry conditions: an active student exists; the user has submit permission.
- Trigger: "Submit result".
- Required data: student, category, subject, exam date, attempt number, result, optional
  score and note, one Result Slip.
- Main steps:
  1. The page loads active students and the catalogue.
  2. Selecting a student limits categories to the assigned exam types and loads subjects.
  3. Selecting a subject prefills the next unused attempt number (REQ-040), editable.
  4. The user enters the exam date, result, optional score and note.
  5. The user chooses a file. The client checks type and size and requests an upload slot.
  6. The server authorises, creates a quarantine path and returns a short-lived signed
     upload URL (BR-058).
  7. The browser uploads the file directly to the private quarantine prefix.
  8. The browser submits the metadata and quarantine key to the attempt action.
  9. The server re-authorises, validates every field, inspects the stored object (size,
     MIME, magic bytes), moves it to the final UUID path and, in one transaction, inserts
     the attempt, the current slip row and the audit entry.
  10. On success the page redirects to the student profile and the record appears in the
      verification queue with status `Awaiting verification`.
- Decision points: student has no exam types; duplicate combination; future date; invalid
  score; invalid file; upload expired.
- Alternative paths: the user cancels before upload; the file is replaced before submit.
- Failure paths: upload network failure; object inspection failure; duplicate conflict;
  database failure after upload.
- Recovery: retry the upload; correct the field error; a rejected quarantine object is
  deleted; an orphan object is removed by the cleanup job.
- Final state: a new attempt with a current slip, or no attempt and no usable object.
- Related: FEAT-008, FEAT-009, FEAT-010, SCR-006, API-006, API-007, BR-009 to BR-015,
  BR-023, BR-024, BR-058.

### WF-004 — Verification decision
- Purpose: confirm the official result against the stored evidence.
- Actors: Staff, Administrator.
- Entry conditions: an attempt with status `Awaiting verification`; the reviewer is
  authorised; a current slip exists.
- Trigger: "Review" from the queue or records explorer.
- Required data: attempt metadata, slip, reviewer identity, current version.
- Main steps:
  1. The reviewer opens the review detail; the server authorises and signs a 60-second
     download URL for the current slip.
  2. The reviewer confirms identity, exam details, result and legibility in three checks.
  3. Approve is enabled only when a slip is present and all checks are true.
  4. Approve sends the expected version. The server performs a conditional update from
     `Awaiting verification` to `Verified` and writes reviewer, timestamp, checks snapshot
     and audit row in one transaction.
  5. Return requires a reason. The server updates to `Returned`, stores the reason, creates
     the student notification and writes the audit row.
  6. The queue refreshes and the record leaves the awaiting tab.
- Decision points: checks incomplete; reason missing; version changed; status changed.
- Alternative paths: return for correction (WF-005); administrator reopen later (WF-006).
- Failure paths: stale version; concurrent decision; slip missing; database failure.
- Recovery: reload the record, re-read the other decision, then act if still applicable.
- Final state: `Verified` with evidence, or `Returned` with a reason and notification.
- Related: FEAT-011, FEAT-012, FEAT-013, SCR-007, SCR-008, API-009, API-010, BR-016 to
  BR-019, BR-038, BR-039, BR-050.

### WF-005 — Correction cycle
- Purpose: repair a returned submission and return it to verification.
- Actors: Staff (Phase 1); Student (own record, Phase 2).
- Entry conditions: status `Returned`; actor has correction permission for the record.
- Trigger: "Edit and resubmit" from the record or notification.
- Required data: corrected values, optional replacement slip, correction note, current
  version.
- Main steps:
  1. The form loads the current values and confirms the current slip exists.
  2. The actor edits the fields and may keep or replace the slip.
  3. The server authorises, validates, re-checks uniqueness excluding this record and
     verifies a slip will exist after the change.
  4. A transaction archives the previous values and previous slip reference as a revision,
     installs the replacement slip as current if provided, updates the attempt, resets
     status to `Awaiting verification`, clears reviewer fields, records the student note
     and writes the audit row.
  5. The linked notification is marked read by the recipient (Phase 2) or remains in the
     staff outbox with status `resubmitted`.
  6. The record re-enters the queue.
- Decision points: change the exam identity (category, subject or attempt number) or not;
  replace the slip or retain it; conflict with another record.
- Alternative paths: cancel keeps the record `Returned`.
- Failure paths: validation error; uniqueness conflict; missing slip; stale version;
  storage failure during replacement.
- Recovery: keep the form, show the conflict, retry; an orphan replacement object is
  cleaned up.
- Final state: `Awaiting verification` with one new revision and a current slip.
- Related: FEAT-014, FEAT-015, SCR-008, SCR-018, API-012, BR-020 to BR-022, BR-048,
  BR-049.

### WF-006 — Verified-result reopen
- Purpose: correct a mistake discovered after approval without direct database access.
- Actors: Administrator.
- Entry conditions: status `Verified`; actor is an active Administrator.
- Trigger: "Reopen" on the review detail.
- Required data: reason, current version.
- Main steps:
  1. The administrator supplies a reason and confirms.
  2. The server verifies the role, status, version and reason.
  3. A transaction archives the verified snapshot, resets document verification fields,
     sets status `Awaiting verification` and writes the audit row.
  4. The record returns to the queue.
- Decision points: reason missing; version changed; status already changed.
- Alternative paths: cancel leaves the record verified.
- Failure paths: stale version; database failure.
- Recovery: reload and retry.
- Final state: `Awaiting verification` with the previous verified state preserved.
- Related: FEAT-028, SCR-008, API-011, BR-018, BR-019, BR-020.

### WF-007 — Monthly report generation
- Purpose: produce the monthly CSV for the standards owner.
- Actors: Staff, Administrator.
- Entry conditions: signed in; at least one attempt exists (otherwise an empty file with
  headers is produced).
- Trigger: "Download monthly report" on the dashboard or reports page.
- Required data: month (`YYYY-MM`) or all months; attempts and student details.
- Main steps:
  1. The user selects a month; the dashboard and report preview recalculate.
  2. The user requests the export.
  3. The route handler authorises the role, validates the month and queries a bounded,
     cursor-ordered result set.
  4. The stream writes the BOM, header and quoted rows with CRLF, neutralising formula
     prefixes.
  5. The audit entry records actor, report type, month and row count.
  6. The browser downloads `TIF-exam-report-YYYY-MM.csv` or the all-months variant.
- Decision points: month selected or all months; empty result.
- Alternative paths: view the preview without exporting.
- Failure paths: invalid month; unauthorised; query failure mid-stream.
- Recovery: retry; if a partial file was produced, discard it and retry.
- Final state: a downloaded report and an audit row.
- Related: FEAT-020, SCR-002, SCR-010, API-020, BR-025, BR-026, BR-055.

### WF-008 — Deadline compliance review
- Purpose: identify students at risk of missing a category window.
- Actors: Staff, Administrator.
- Entry conditions: at least one attempt exists.
- Trigger: opening the compliance tab or the dashboard watchlist.
- Required data: first attempt per student and category, deadline, verified passes, as-of
  date, category filter.
- Main steps:
  1. The user selects a category and horizon.
  2. The server computes each window with the current date in Asia/Bangkok.
  3. Students are classified as not started, in progress, due within 30 days, due within
     90 days, overdue or completed within window; MER is listed separately.
  4. The user opens a profile or exports the filtered list.
- Decision points: category filter; horizon; completed or not.
- Alternative paths: export instead of browsing.
- Failure paths: invalid filter; query timeout.
- Recovery: narrow the filter and retry.
- Final state: a reviewed list and optional audit row for the export.
- Related: FEAT-021, SCR-010, API-021, BR-004, BR-005, BR-006, BR-047.

### WF-009 — Account provisioning
- Purpose: create a staff or administrator account without a committed password.
- Actors: Administrator.
- Entry conditions: signed in as Administrator.
- Trigger: "Create account" on account management.
- Required data: name, email, role, initial password.
- Main steps:
  1. The administrator enters the details; the client shows the password policy.
  2. The server authorises, validates the domain rule for staff and administrators and
     hashes the password with Argon2id.
  3. A transaction inserts the account with `must_change_password = true` and writes the
     audit row.
  4. The administrator shares the initial password through an approved channel.
  5. The new user signs in and is forced to change the password.
- Decision points: duplicate email; invalid domain; weak password; role student without a
  linked student record.
- Alternative paths: cancel.
- Failure paths: validation; conflict; database failure.
- Recovery: correct the field; retry.
- Final state: an active account that must change its password.
- Related: FEAT-003, SCR-014, API-013, BR-033, BR-034, BR-037, BR-039.

### WF-010 — Account deactivation and reactivation
- Purpose: remove or restore access without deleting history.
- Actors: Administrator.
- Entry conditions: the target account exists.
- Trigger: "Deactivate" or "Reactivate".
- Required data: target account, actor identity, current active-admin count.
- Main steps:
  1. The administrator confirms the action.
  2. The server rejects self-deactivation and removal of the last active administrator.
  3. The transaction updates `is_active` and writes the audit row; a notification is
     recorded for the target user.
  4. The target's next request fails the database status check and is signed out.
- Decision points: target is self; target is the last admin.
- Alternative paths: reactivation restores access without changing history.
- Failure paths: stale target; database failure.
- Recovery: reload the account list and retry.
- Final state: access denied or restored, with audit.
- Related: FEAT-003, SCR-014, API-015, BR-033, BR-053.

### WF-011 — Student archival
- Purpose: retire a student record while preserving evidence.
- Actors: Administrator.
- Entry conditions: the student exists and is active.
- Trigger: "Archive student" on the profile.
- Required data: student identifier, confirmation.
- Main steps:
  1. The administrator confirms the consequence in a dialog.
  2. The server authorises, checks the student exists and is active, sets status
     `archived` and `archived_at`, and writes the audit row.
  3. The student disappears from active lists and dashboard counts; the profile shows an
     archived banner; attempts remain readable.
- Decision points: already archived; student has attempts (allowed).
- Alternative paths: no delete path exists.
- Failure paths: not found; database failure.
- Recovery: retry; contact an administrator.
- Final state: archived student with intact history.
- Related: FEAT-004, SCR-005, API-005, BR-030, BR-031, BR-053.

### WF-012 — In-app notification delivery
- Purpose: record a durable notice for a return or account event.
- Actors: system; Staff and Administrator (outbox and own notices); Student (Phase 2).
- Entry conditions: a triggering mutation succeeded.
- Trigger: return, account creation, password reset, role change or deactivation.
- Required data: recipient type, student, attempt, subject, body, channel, status.
- Main steps:
  1. The triggering transaction inserts the notification with `in_app` channel and
     `pending` or `delivered` status.
  2. Phase 1 does not send email; the email channel remains `not_configured`.
  3. Staff see student notices in the outbox with the delivery state; users see their own
     account notices in the inbox.
  4. Phase 2 recipients can mark their own notices read.
- Decision points: recipient is a student without an account; email disabled.
- Alternative paths: account notices to a user are delivered in-app immediately.
- Failure paths: insert failure rolls back the triggering mutation (same transaction).
- Recovery: retry the mutation.
- Final state: a notification row with an explicit delivery state.
- Related: FEAT-023, SCR-013, API-018, BR-050.

### WF-013 — Slip replacement and archive
- Purpose: replace evidence without destroying the previous document.
- Actors: Staff, Administrator; Student (own, Phase 2).
- Entry conditions: the attempt exists and has a current slip.
- Trigger: resubmission with a replacement file.
- Required data: new file, attempt, current revision count.
- Main steps:
  1. The new file is uploaded to quarantine and inspected.
  2. The transaction marks the current slip not current, allocates the next revision
     number, inserts the new current slip and links the archived slip to the revision.
  3. The old object stays in private storage; no user-facing delete exists.
- Decision points: replacement provided or retained.
- Alternative paths: retain the existing slip.
- Failure paths: inspection failure; transaction failure.
- Recovery: the previous slip remains current; retry.
- Final state: one current slip and one archived slip per revision.
- Related: FEAT-009, FEAT-015, API-012, BR-022, BR-024, BR-031.

### WF-014 — Queue management and aging
- Purpose: keep the verification backlog current.
- Actors: Staff, Administrator.
- Entry conditions: queue access.
- Trigger: opening the queue or the dashboard preview.
- Required data: status, submitted timestamp, filters, age threshold.
- Main steps:
  1. The server counts each status and loads the requested page.
  2. Awaiting records are ordered by `submitted_at` ascending.
  3. Age in days is computed from the current time; records older than three days are
     emphasised.
  4. The reviewer opens the oldest record or filters by category.
- Decision points: tab selection; filter; page.
- Alternative paths: filter to a single category before reviewing.
- Failure paths: query failure; empty queue.
- Recovery: refresh; the empty state explains that no action is required.
- Final state: a reviewed or refreshed queue.
- Related: FEAT-011, SCR-007, BR-046.

### WF-015 — Unauthorized access handling
- Purpose: deny access without leaking data or existence.
- Actors: anonymous user, wrong-role user, deactivated user.
- Entry conditions: a request to a protected route or action.
- Trigger: navigation or action call.
- Required data: session cookie, database account status.
- Main steps:
  1. Middleware checks for a session cookie and redirects anonymous page requests.
  2. The layout loads the account from the database and rejects inactive accounts.
  3. The page or action checks the role and ownership.
  4. Page requests render `/forbidden` with 403; action requests return a typed error.
  5. The failure is logged with a request ID; no record data is returned.
- Decision points: no session; inactive; wrong role; wrong owner; feature disabled.
- Alternative paths: an authorized user continues normally.
- Failure paths: database unavailable during the check.
- Recovery: sign in with the correct account; contact an administrator.
- Final state: no data disclosed; the audit trail is unaffected.
- Related: FEAT-002, SCR-019, API-001, BR-054.

### WF-016 — Student self-submission
- Purpose: let a student report one exam attempt with an official Result Slip while the
  training office keeps verification control.
- Actors: Student (own record), Staff and Administrator (verification).
- Entry conditions: student sign-in enabled; `feature.student_submission` enabled; the
  account is linked to an active student record with at least one assigned exam type.
- Trigger: the student opens SCR-021 and submits the form.
- Required data: own student identity from the session; category, subject, exam date,
  attempt number, result, optional score and note; a validated quarantine slip.
- Main steps:
  1. The page resolves the student from `users.student_id` and loads only that student's
     assigned categories and next attempt numbers.
  2. The student selects the exam type, subject, date, attempt number and result, optionally
     enters a score and note, and uploads the Result Slip.
  3. The action re-checks the flag, the role and the linked student, then creates the
     attempt as `Awaiting verification` with the student as submitter and an audit row.
  4. The student is returned to `/my/progress?submitted=1`; the attempt appears as awaiting
     and progress is unchanged.
  5. A reviewer approves or returns it at SCR-008 exactly as for a staff submission.
- Decision points: flag off; no linked record; archived student; no assigned exam type;
  duplicate attempt number; invalid file.
- Alternative paths: the student corrects the form before submitting; staff may return the
  record with a reason.
- Failure paths: upload failure; duplicate conflict; validation error; database failure
  after upload (the promoted object is deleted best-effort).
- Recovery: re-upload; correct the field error; contact the training office.
- Final state: an awaiting record owned by the student, with the slip and audit evidence.
- Related: FEAT-030, SCR-021, FORM-011, ACT-040, API-006, API-007, BR-059, BR-060.

---

## 6.7 USER FLOW SPECIFICATION

Each flow describes the UI-level path a user takes. The business state changes are in
section 6.6; the screen contract is in 6.11; the action contract is in 6.13.

### FLOW-001 — Sign in
- Actor: Administrator, Staff (SCR-001) and Student (SCR-022).
- Purpose: start an authenticated session on the correct sign-in page.
- Preconditions: the account exists and is active.
- Trigger: the user opens a protected URL or the matching sign-in page.
- Entry point: `/sign-in` for staff/administrators, `/student/sign-in` for students.
- Main success path:
  1. The page renders the sign-in form; an existing session redirects to the role default.
  2. The user enters email and password.
  3. The client checks that both fields are non-empty and the email has a valid shape.
  4. The user submits; the button enters a submitting state and is disabled.
  5. The server normalises the email, applies the rate limit, verifies the hash, checks
     that the role matches the page audience and creates the session.
  6. If `must_change_password` is true, the user is sent to the forced password change.
  7. Otherwise the user lands on the role default page or the sanitised `callbackUrl`.
- Alternative paths: already signed in; callback URL present and internal.
- Validation failure: inline field errors; focus returns to the first invalid field.
- Permission failure: a student on SCR-001 or a staff/administrator on SCR-022 gets a
  page-specific message and no session; a disabled account shows a generic access message;
  the rate limit shows a retry time.
- System failure: generic error with a request ID; the form keeps the email.
- Recovery: retry or request an administrator reset.
- Final state: an authenticated session, or no change.
- Related: SCR-001, SCR-022, ACT-001, API-001, API-023.
- Acceptance: valid credentials reach the default page; a wrong-page credential creates no
  session; invalid credentials never reveal whether the email exists; throttling is
  enforced server-side.

### FLOW-002 — Sign out
- Actor: any authenticated user.
- Preconditions: an active session.
- Trigger: "Sign out" in the user menu.
- Entry point: any authenticated page.
- Main success path: open the user menu, choose sign out, the server invalidates the
  session cookie, the browser returns to `/sign-in` with a signed-out notice.
- Alternative paths: session already expired; the user is redirected without an error.
- Failure paths: network failure leaves the user signed in and shows a retry message.
- Final state: anonymous.
- Related: CMP-027, ACT-002, API-002.
- Acceptance: after sign-out the back button does not restore protected content.

### FLOW-003 — Create a student
- Actor: Administrator.
- Preconditions: signed in as Administrator; catalogue seeded.
- Trigger: "Create student" on the students list.
- Entry point: `/students/new`.
- Main success path:
  1. The form loads active courses and exam categories.
  2. The administrator enters student number, name, email, course and exam types.
  3. The client validates required fields and email shape.
  4. Submit posts to the server action; the button is disabled while pending.
  5. The server validates, checks uniqueness, inserts the student and exam types in one
     transaction and writes the audit entry.
  6. The browser navigates to the new profile and shows a success toast.
- Alternative paths: cancel returns to the list without changes.
- Validation failure: field errors are shown and focus moves to the first invalid field.
- Permission failure: staff see no button and receive 403 on the direct URL.
- System failure: generic error with request ID; the form is preserved.
- Final state: a student record with assigned types.
- Related: SCR-004, FORM-002, ACT-004, API-003.
- Acceptance: duplicate number or email shows a field error; at least one exam type is
  required; the profile opens after success.

### FLOW-004 — Edit a student
- Actor: Administrator.
- Preconditions: the student exists.
- Trigger: "Edit" on the profile.
- Entry point: profile edit dialog.
- Main success path: open the dialog with current values, change permitted fields, submit,
  server validates and updates, dialog closes, profile reflects the change, toast shown,
  audit written.
- Alternative paths: cancel or Escape closes without saving; no changes submitted.
- Validation failure: inline errors inside the dialog; focus on the first invalid field.
- Permission failure: staff see the details read-only with no edit control.
- System failure: dialog stays open, data preserved, error announced.
- Final state: updated student record.
- Related: SCR-005, FORM-003, ACT-005, API-004.
- Acceptance: student number is not editable; email uniqueness excludes the current
  record; the audit entry records the before and after values.

### FLOW-005 — Archive and restore a student
- Actor: Administrator.
- Preconditions: the student exists.
- Trigger: "Archive student" on the profile.
- Entry point: profile confirmation dialog.
- Main success path: open the confirmation, confirm, the server sets `archived` and
  `archived_at`, the profile shows the archived banner, active lists drop the student, the
  audit entry is written.
- Alternative paths: restore from the archived filter by an administrator.
- Validation failure: not applicable.
- Permission failure: staff cannot archive or restore.
- System failure: no change; error announced.
- Final state: archived (or restored) record with intact history.
- Related: SCR-005, FORM-003, ACT-006, ACT-026, API-005, API-024.
- Acceptance: no delete action exists; attempts remain readable after archiving.

### FLOW-006 — Submit an exam result
- Actor: Staff, Administrator.
- Preconditions: at least one active student with an exam type.
- Trigger: "Submit result".
- Entry point: `/results/new`.
- Main success path:
  1. The page loads students and the catalogue.
  2. The user selects a student; category options reduce to assigned types.
  3. The user selects a category and subject; the attempt number is suggested.
  4. The user enters date, result, optional score and note.
  5. The user attaches a slip; the client validates type and size and uploads it to the
     private quarantine prefix using a signed URL.
  6. The user submits; the server validates, inspects the object, finalises it and inserts
     the attempt.
  7. The user is redirected to the student profile with a success toast.
- Alternative paths: replace the selected file before submit; cancel.
- Validation failure: field-level errors; upload errors shown next to the dropzone.
- Permission failure: no access for students in Phase 1.
- System failure: upload retry; finalisation error with request ID; no partial attempt.
- Final state: an awaiting-verification attempt with a current slip.
- Related: SCR-006, FORM-004, ACT-007, ACT-008, API-006, API-007.
- Acceptance: no slip means no submission; a duplicate combination is blocked; the record
  appears in the queue.

### FLOW-007 — Verify and approve a result
- Actor: Staff, Administrator.
- Preconditions: an awaiting record with a current slip.
- Trigger: "Review" on the queue.
- Entry point: `/verification/[attemptId]`.
- Main success path:
  1. The detail page loads metadata and a signed slip URL.
  2. The reviewer opens the slip and confirms identity, exam details, result and
     legibility.
  3. The reviewer ticks all three checks and adds an optional note.
  4. Approve submits the expected version.
  5. The server conditionally updates to `Verified`, records reviewer and timestamp, and
     writes the audit entry.
  6. The page shows the verified state and the queue count drops.
- Alternative paths: return instead (FLOW-008); leave without a decision.
- Validation failure: approve stays disabled until checks pass and a slip exists.
- Permission failure: 403 for students.
- System failure: stale version banner with reload; no partial state.
- Final state: verified record with evidence.
- Related: SCR-008, FORM-005, ACT-009, API-009.
- Acceptance: all three checks are required; a concurrent reviewer receives a conflict;
  the audit row identifies the reviewer.

### FLOW-008 — Return a result for correction
- Actor: Staff, Administrator.
- Preconditions: an awaiting record.
- Trigger: "Return for correction".
- Entry point: `/verification/[attemptId]`.
- Main success path: enter a reason, submit, the server sets `Returned`, stores the reason,
  creates the student notification and audit row, the page shows the returned state.
- Alternative paths: approve instead.
- Validation failure: empty reason is rejected on the client and server.
- Permission failure: 403 for students.
- System failure: no change; retry.
- Final state: returned record with a reason and one notification.
- Related: SCR-008, FORM-005, ACT-010, API-010.
- Acceptance: reason required; exactly one notification; record leaves the awaiting tab.

### FLOW-009 — Staff correct and resubmit a returned result
- Actor: Staff, Administrator.
- Preconditions: status `Returned`.
- Trigger: "Edit and resubmit" on the review detail or record.
- Entry point: correction dialog on `/verification/[attemptId]`.
- Main success path:
  1. The dialog opens with current values and slip status.
  2. The user corrects fields and optionally replaces the slip.
  3. The user enters a correction note and submits.
  4. The server validates, archives the previous state and slip, applies the change,
     resets status to awaiting and writes the audit entry.
  5. The detail page shows the awaiting state and the revision history.
- Alternative paths: cancel keeps the record returned.
- Validation failure: uniqueness conflict on the new combination; score or date error.
- Permission failure: staff cannot edit another institution's record (not applicable) or a
  verified record.
- System failure: no partial revision; retry.
- Final state: awaiting record with one new revision.
- Related: SCR-008, FORM-006, ACT-012, API-012.
- Acceptance: revision contains the old values; the previous slip is retained; the record
  re-enters the queue.

### FLOW-010 — Student corrects and resubmits (Phase 2B)
- Actor: Student.
- Preconditions: student portal enabled; the record belongs to the student and is returned.
- Trigger: notification or returned item.
- Entry point: `/my/results/[attemptId]/correct`.
- Main success path: open the prefilled form, change permitted fields, keep or replace the
  slip, add a note, submit, the server confirms ownership, validates and resubmits, the
  record returns to the staff queue, confirmation is shown.
- Alternative paths: cancel.
- Validation failure: same as staff correction.
- Permission failure: another student's record returns 404.
- System failure: no change; retry.
- Final state: awaiting record owned by the student.
- Related: SCR-018, FORM-007, ACT-013, API-012.
- Acceptance: ownership enforced in the service; the student cannot verify their own
  record; the feature flag is server-side.

### FLOW-011 — Find a student and review progress
- Actor: Staff, Administrator.
- Preconditions: signed in.
- Trigger: "Students" in navigation or a dashboard link.
- Entry point: `/students`.
- Main success path: search or filter, open the student, read summary cards, per-category
  progress, timeline, attempt grid and history, then open an attempt or return to the
  list with filters preserved.
- Alternative paths: open from a queue or watchlist link.
- Validation failure: search shorter than two characters is ignored.
- Permission failure: none for staff; student role has no access to other students.
- System failure: list error state with retry.
- Final state: student profile viewed.
- Related: SCR-003, SCR-005, CMP-022, CMP-021, ACT-024.
- Acceptance: filters persist in the URL; the profile shows all assigned categories and
  any category with history.

### FLOW-012 — Search and filter records
- Actor: Staff, Administrator.
- Preconditions: records exist.
- Trigger: "Records" in navigation.
- Entry point: `/records`.
- Main success path: choose filters (student, category, subject, status, result, date
  range), submit, review the sorted page, open an attempt, return with filters intact.
- Alternative paths: clear filters; change page; change sort.
- Validation failure: invalid date range shows a field error and does not query.
- Permission failure: students cannot access the explorer.
- System failure: error state with retry.
- Final state: filtered list or opened attempt.
- Related: SCR-009, CMP-006, ACT-024.
- Acceptance: filters combine; sort is whitelisted; pagination preserves state.

### FLOW-013 — Export a monthly report
- Actor: Staff, Administrator.
- Preconditions: signed in.
- Trigger: "Download monthly report" on the dashboard or reports page.
- Entry point: `/dashboard` or `/reports`.
- Main success path: select a month (or all months), verify the preview, request the
  download, the route handler authorises and streams the CSV, the browser saves the file,
  a success toast confirms the export.
- Alternative paths: export without a preview; clear the month.
- Validation failure: invalid month is rejected with a message.
- Permission failure: deactivated users cannot export.
- System failure: error toast with request ID; no success claim.
- Final state: downloaded file and an audit row.
- Related: SCR-002, SCR-010, ACT-014, API-020.
- Acceptance: BOM, CRLF, quoting and formula neutralisation are present; the filename
  matches the month.

### FLOW-014 — Review deadline compliance
- Actor: Staff, Administrator.
- Preconditions: at least one student has an attempt.
- Trigger: compliance tab or dashboard watchlist.
- Entry point: `/reports?tab=compliance`.
- Main success path: choose category and horizon, review the classified list, open a
  profile, optionally export the filtered list.
- Alternative paths: clear filters; export.
- Validation failure: invalid filter value is rejected.
- Permission failure: students cannot access reports.
- System failure: error state with retry.
- Final state: reviewed list and optional export.
- Related: SCR-010, ACT-015, API-021.
- Acceptance: boundary cases (0, 1, 30, 90, 91 days) classify correctly.

### FLOW-015 — Create a staff account
- Actor: Administrator.
- Preconditions: signed in as Administrator.
- Trigger: "Create account".
- Entry point: `/settings/accounts`.
- Main success path: open the dialog, enter name, institutional email, role and initial
  password, submit, the server validates the domain and password policy, creates the
  account with a forced change, the list refreshes, the audit entry is written.
- Alternative paths: cancel.
- Validation failure: duplicate email, wrong domain, weak password.
- Permission failure: staff cannot open the page.
- System failure: dialog stays open with an error.
- Final state: active account requiring a password change.
- Related: SCR-014, FORM-008, ACT-017, API-013.
- Acceptance: no password is stored in plain text; the new account cannot skip the forced
  change.

### FLOW-016 — Reset a password or deactivate an account
- Actor: Administrator.
- Preconditions: the target account exists.
- Trigger: row action on account management.
- Entry point: `/settings/accounts`.
- Main success path: choose reset or deactivate, confirm, the server checks invariants,
  updates the account, writes the audit row and creates a notice, the list refreshes.
- Alternative paths: reactivate a deactivated account.
- Validation failure: self or last-admin protection rejects the action.
- Permission failure: staff cannot access.
- System failure: no change; retry.
- Final state: reset password or changed access state.
- Related: SCR-014, FORM-010, ACT-019, ACT-020, API-015, API-016.
- Acceptance: a reset forces a change at next sign-in; the last admin cannot be removed.

### FLOW-017 — First-login password change
- Actor: any account with `must_change_password`.
- Preconditions: signed in with a temporary password.
- Trigger: any navigation after sign-in.
- Entry point: `/settings/profile?force=1`.
- Main success path: the gate redirects to the profile, the user enters the current and new
  passwords, the server validates the policy, updates the hash, clears the flag and sends
  the user to the role default.
- Alternative paths: sign out without changing.
- Validation failure: mismatch, weak password or wrong current password.
- Permission failure: not applicable.
- System failure: no change; retry.
- Final state: password changed; full access.
- Related: SCR-016, FORM-009, ACT-021, API-017.
- Acceptance: other routes stay blocked until the change succeeds.

### FLOW-018 — Unauthorized or expired session recovery
- Actor: anonymous, wrong-role or deactivated user.
- Preconditions: a protected request.
- Trigger: navigation, direct URL or action call.
- Entry point: any protected route.
- Main success path: the server denies the request, shows the sign-in page with a return
  path or the forbidden page, and offers a safe way back.
- Alternative paths: sign in with sufficient role; contact an administrator.
- Validation failure: not applicable.
- Permission failure: 403 page for wrong role; 404 for student cross-record access.
- System failure: 500 boundary with request ID and retry.
- Final state: no data disclosed.
- Related: SCR-019, SCR-020, API-001.
- Acceptance: no protected data appears in the response body.

### FLOW-019 — Browse the catalogue and exam links
- Actor: Staff, Administrator, Student (Phase 2).
- Preconditions: signed in.
- Trigger: navigation.
- Entry point: `/catalogue` or `/links`.
- Main success path: select a category, read subjects and the version note, or open an
  external portal in a new tab.
- Alternative paths: none.
- Validation failure: not applicable.
- Permission failure: none for authenticated users.
- System failure: error state.
- Final state: information viewed.
- Related: SCR-011, SCR-012, ACT-023.
- Acceptance: all categories render; external links use `rel="noopener noreferrer"`.

### FLOW-020 — View notifications
- Actor: Staff, Administrator; Student (own, Phase 2).
- Preconditions: at least one notification.
- Trigger: bell or navigation.
- Entry point: `/notifications`.
- Main success path: open the list, filter unread, open the related attempt or student,
  mark a notice read where the user is the recipient.
- Alternative paths: empty state when none exist.
- Validation failure: not applicable.
- Permission failure: a notice for another user is not listed and returns 404 on direct
  access.
- System failure: error state with retry.
- Final state: notifications reviewed.
- Related: SCR-013, ACT-022, API-018.
- Acceptance: the unread count matches the list; read state persists.

### FLOW-021 — Administrator reopens a verified result
- Actor: Administrator.
- Preconditions: status `Verified`.
- Trigger: "Reopen" on the review detail.
- Entry point: `/verification/[attemptId]`.
- Main success path: choose reopen, enter a reason, confirm, the server checks the role,
  version and status, archives the verified snapshot, resets the record to awaiting and
  writes the audit row, the page shows the awaiting state.
- Alternative paths: cancel.
- Validation failure: empty reason.
- Permission failure: staff do not see the action and receive 403.
- System failure: no change; retry.
- Final state: awaiting record with revision history.
- Related: SCR-008, FORM-005, ACT-011, API-011.
- Acceptance: only administrators succeed; the previous verified state is in revisions.

### FLOW-022 — Student submits their own result
- Actor: Student.
- Preconditions: student sign-in and self-submission flags on; linked active student with
  an assigned exam type.
- Trigger: "Submit result" on `/my/progress` or the sidebar item.
- Entry point: `/my/results/new`.
- Main success path: choose exam type and subject, enter the exam date and attempt number,
  choose Pass or Fail, optionally enter the score and a note, upload the Result Slip,
  submit, and return to `/my/progress?submitted=1` with an awaiting record.
- Alternative paths: cancel returns to `/my/progress` without a write.
- Validation failure: future date, duplicate attempt number, missing slip or invalid file
  shows a field error and preserves the form.
- Permission failure: flag off or wrong role returns 404/403; another student's record is
  never addressable from this flow.
- System failure: upload or database failure shows a retry message; no partial row remains.
- Final state: one student-owned attempt in `Awaiting verification`; progress unchanged.
- Related: SCR-021, FORM-011, ACT-040, API-006, API-007, WF-016.
- Acceptance: the submitter is the signed-in student; staff can approve it at the queue.

### FLOW-023 — Student signs in on the dedicated page
- Actor: Student.
- Preconditions: a student account is linked and active; student sign-in is enabled.
- Trigger: an anonymous request to `/my/*`, the student link on `/sign-in`, the `/links`
  card, or a direct visit to `/student/sign-in`.
- Entry point: `/student/sign-in`.
- Main success path: the student page renders the form; the student enters email and
  password; the server verifies the credentials and the `student` audience, then redirects
  to `/my/progress` or the forced password change.
- Alternative paths: the legacy `/sign-in?student=1` redirects here; signed-out and expired
  notices are preserved.
- Validation failure: inline/generic error; email retained; password cleared.
- Permission failure: a staff or administrator credential shows "This page is for students.
  Use the staff sign-in page." and creates no session; a disabled portal shows the warning
  and no form; a signed-in staff member sees the notice and sign-out.
- System failure: generic error with retry; no session.
- Final state: a student session, or an unchanged anonymous state.
- Related: SCR-022, FORM-001, ACT-001, ACT-002, API-001, API-002, BR-061.
- Acceptance: only student credentials create a session here; the staff page is unaffected.

---

## 6.8 INFORMATION ARCHITECTURE

### 6.8.1 Route hierarchy

Legend: `A` Administrator, `S` Staff, `T` Student (Phase 2), `+` authenticated,
`-` anonymous. `Noindex` means the route is excluded from search indexing.

| Route | Screen | Access | Layout | Indexable | Purpose |
| --- | --- | --- | --- | --- | --- |
| `/sign-in` | SCR-001 | - | `(auth)` | No | Staff and administrator sign-in |
| `/student/sign-in` | SCR-022 | - | `(auth)` | No | Student sign-in |
| `/` | redirect | - | none | No | Role default |
| `/dashboard` | SCR-002 | A, S | `(app)` | No | Daily overview |
| `/students` | SCR-003 | A, S | `(app)` | No | Student directory |
| `/students/new` | SCR-004 | A | `(app)` | No | Create student |
| `/students/[studentNumber]` | SCR-005 | A, S | `(app)` | No | Student profile |
| `/results/new` | SCR-006 | A, S | `(app)` | No | Submit result |
| `/verification` | SCR-007 | A, S | `(app)` | No | Verification queue |
| `/verification/[attemptId]` | SCR-008 | A, S | `(app)` | No | Verification detail |
| `/records` | SCR-009 | A, S | `(app)` | No | Records explorer |
| `/reports` | SCR-010 | A, S | `(app)` | No | Reports and compliance |
| `/catalogue` | SCR-011 | A, S, T | `(app)` | No | Exam catalogue |
| `/links` | SCR-012 | A, S, T | `(app)` | No | Exam portals |
| `/notifications` | SCR-013 | A, S, T | `(app)` | No | Notifications |
| `/settings/accounts` | SCR-014 | A | `(app)` | No | Account management |
| `/settings/profile` | SCR-016 | + | `(app)` | No | Own account |
| `/audit` | SCR-015 | A | `(app)` | No | Audit log |
| `/deleted-submissions` | SCR-023 | A | `(app)` | No | Deleted submission history and restore |
| `/my/progress` | SCR-017 | T (flag) | `(app)` | No | Student progress |
| `/my/results/new` | SCR-021 | T (flag) | `(app)` | No | Student self-submission |
| `/my/results/[attemptId]/correct` | SCR-018 | T (flag) | `(app)` | No | Student correction |
| `/forbidden` | SCR-019 | + | root | No | 403 |
| `/*` unmatched | SCR-020 | - | root | No | 404 |
| `/api/auth/[...nextauth]` | API-023 | - | none | No | Auth.js |
| `/api/slips/[attemptId]` | API-019 | + | none | No | Slip redirect |
| `/api/reports/[report]` | API-020, API-021 | A, S | none | No | CSV |
| `/api/health` | API-022 | - | none | No | Health |
| /api/cron/cleanup | API-025 | system | none | No | Cleanup |
| `/api/settings/student-portal` | API-026 | A | none | No | Student portal switch |
| `/api/settings/student-submission` | API-027 | A | none | No | Student self-submission switch |

### 6.8.2 Navigation

**Sidebar (desktop, width 248px)**

| Order | Label | Icon (lucide) | Route | Roles | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Dashboard | `LayoutDashboard` | `/dashboard` | A, S | Default landing |
| 2 | Students | `Users` | `/students` | A, S | |
| 3 | Submit result | `FilePlus2` | `/results/new` | A, S | |
| 4 | Verification | `ShieldCheck` | `/verification` | A, S | Unread-style count badge when greater than zero |
| 5 | Records | `Table2` | `/records` | A, S | |
| 6 | Reports | `FileSpreadsheet` | `/reports` | A, S | |
| 7 | Catalogue | `BookOpen` | `/catalogue` | A, S, T | |
| 8 | Exam links | `ExternalLink` | `/links` | A, S, T | |
| 9 | Notifications | `Bell` | `/notifications` | A, S, T | Unread badge for own notices |
| 10 | Accounts | `UserCog` | `/settings/accounts` | A | Admin section |
| 11 | Audit log | `ScrollText` | `/audit` | A | Admin section |

Student navigation (Phase 2): My progress, Submit my result (only while the
self-submission flag is on), Catalogue, Exam links, Notifications. No `Students`,
`Submit result` (the staff variant), `Verification`, `Records`, `Reports`, `Accounts`,
`Audit`.

**Header (height 72px)**

- Left: mobile menu button (below 1024px), breadcrumb trail.
- Right: notification bell with accessible name, user menu (avatar initials, name, role).
- User menu items: My profile, Sign out. No role switcher exists.

**Breadcrumbs**

`Dashboard / Students / S-2026-001 / Review`; the current page is not a link. Dashboard
has no breadcrumb. On mobile, only the parent and current page are shown, with the parent
still reachable.

### 6.8.3 Landing and redirect rules

| Request | Condition | Result |
| --- | --- | --- |
| `/` | authenticated admin or staff | 302 `/dashboard` |
| `/` | authenticated student, flag on | 302 `/my/progress` |
| `/` | anonymous | 302 `/sign-in` |
| `/sign-in` | already authenticated | 302 role default |
| `/sign-in?student=1` | any | 302 `/student/sign-in` (legacy link) |
| `/student/sign-in` | authenticated student, portal on | 302 `/my/progress` |
| `/student/sign-in` | authenticated staff or administrator | 200 with a signed-in notice and sign-out |
| `/student/sign-in` | portal off | 200 with the disabled warning; no form |
| any protected staff page | no session | 302 `/sign-in?callbackUrl=<relative path>` |
| `/my/*` | no session | 302 `/student/sign-in?callbackUrl=<relative path>` |
| any protected page | `must_change_password` | 302 `/settings/profile?force=1` |
| `/settings/profile` | forced change pending | allowed; other actions blocked |
| `/my/*` | flag off | 404 |
| `/settings/accounts`, `/audit` | staff | 403 `/forbidden` |
| `/students/new` | staff | 403 `/forbidden` |
| unknown route | any | 404 `/not-found` |
| `callbackUrl` | external or protocol-relative | ignored; role default used |

### 6.8.4 No dead links

Every sidebar item, header item, breadcrumb, empty-state button and table action maps to
one of the screens above, an external link with a stated destination, or an action in
section 6.13. Buttons without an action are forbidden.


---

## 6.9 DESIGN SYSTEM

### 6.9.1 Design direction

**Concept — "Standards ledger".** The interface should feel like a well-kept aviation
standards register: white paper, a navy masthead, a single gold hairline, precise
typrography, and tables that are easy to scan for hours. It is an internal compliance
tool, not a marketing dashboard.

| Attribute | Decision |
| --- | --- |
| Personality | Authoritative, calm, meticulous, discreet |
| Visual hierarchy | Page title, then section heading, then data, then metadata |
| Information density | High in tables and the attempt grid; comfortable in forms and review |
| References | CAA and ASPEQ printed guidance, pilot logbooks, technical standards manuals |
| Surface | White page background outside SCR-001; SCR-001 uses the approved photographic hero and pale-blue panel (DC-005). White panels, navy navigation, gold 1px accent rules |
| Motion | Minimal; 120-160 ms opacity and position transitions only; no entrance animations |
| Restrictions | No gradients except the approved SCR-001 hero vignette and panel gradient (DC-005). No emoji, no decorative illustration outside the approved hero, no glassmorphism, no heavy shadows (a soft card shadow is approved on SCR-001), no bright accent colours, no dark theme in Phase 1 |

### 6.9.2 Colour system

All colours are declared once as CSS custom properties in `web/src/app/globals.css` and
exposed to Tailwind through the theme. Components use semantic tokens only; a raw hex
value in a component is a defect.

**Light theme (Phase 1, enabled)**

| Token | Value | Usage | Contrast note |
| --- | --- | --- | --- |
| `--background` | `#FFFFFF` | Page canvas | Required white background |
| `--foreground` | `#0F2742` | Primary text | 14.6:1 on white |
| `--surface` | `#FFFFFF` | Panels, dialogs, cards | With 1px border |
| `--surface-subtle` | `#F5F7FA` | Table header, summary strips | Non-text surface |
| `--surface-sunken` | `#EEF2F6` | Disabled fields, scroll tracks | Non-text surface |
| `--primary` | `#14395F` | Primary buttons, active nav | 10.8:1 on white |
| `--primary-hover` | `#0F2D4C` | Primary hover | Darker, still AA |
| `--primary-active` | `#0B233C` | Primary pressed | Darker |
| `--primary-foreground` | `#FFFFFF` | Text on primary | 10.8:1 |
| `--secondary` | `#E8EEF5` | Secondary buttons, chips | Text `#22405C` at 7.4:1 |
| `--secondary-foreground` | `#22405C` | Secondary text | AA on secondary |
| `--accent-line` | `#C6A15B` | 1px rules, 3px active indicator | Decorative only |
| `--accent-text` | `#7A5C1E` | Accessible gold text | 6.1:1 on white |
| `--accent-soft` | `#F5EEDF` | Accent-tinted background | Non-text surface |
| `--muted-foreground` | `#5A6B7E` | Secondary text, metadata | 5.6:1 on white |
| `--border` | `#DCE3EB` | Panel and table borders | Non-text |
| `--input` | `#C7D2DF` | Field borders | 3:1 against surface |
| `--ring` | `#1D5FA6` | Focus ring | 3.9:1 on white |
| `--success` | `#16653F` | Verified, pass | 7.4:1 on white |
| `--success-surface` | `#E6F4EC` | Success badge surface | Text 7.4:1 |
| `--success-border` | `#A7D2BB` | Success badge border | Non-text |
| `--warning` | `#7A5A12` | Awaiting, due soon | 6.6:1 on white |
| `--warning-surface` | `#FFF6DF` | Warning badge surface | Text 6.6:1 |
| `--warning-border` | `#E6D098` | Warning badge border | Non-text |
| `--destructive` | `#9B2C25` | Returned, fail, destructive action | 7.2:1 on white |
| `--destructive-surface` | `#FDECEA` | Destructive badge surface | Text 7.2:1 |
| `--destructive-border` | `#EFB5AF` | Destructive border | Non-text |
| `--info` | `#1E4E79` | Informational notices | 8.7:1 on white |
| `--info-surface` | `#EAF2FA` | Info surface | Text 8.7:1 |
| `--info-border` | `#B7CFE6` | Info border | Non-text |
| `--overlay` | `rgb(15 39 66 / 0.48)` | Dialog backdrop | Non-text |

Gold is never used for body text or small labels on white. It appears only as a 1px
rule, a 3px active indicator, or the accessible dark-gold text token.

**Dark theme (designed, disabled in Phase 1)**

The dark palette is recorded so tokens do not need renaming later. Phase 1 renders light
only and ignores `prefers-color-scheme`. Enabling dark mode requires a change-log entry
and a contrast audit.

| Token | Dark value |
| --- | --- |
| `--background` | `#0B1B2B` |
| `--foreground` | `#E8EEF5` |
| `--surface` | `#12263A` |
| `--surface-subtle` | `#183049` |
| `--primary` | `#8FB8DF` |
| `--primary-foreground` | `#0B1B2B` |
| `--secondary` | `#1D3550` |
| `--border` | `#294664` |
| `--muted-foreground` | `#A9B8C8` |
| `--success` | `#7FD1A6` |
| `--warning` | `#E8C878` |
| `--destructive` | `#F2A19A` |
| `--info` | `#9CC4E8` |

**Theme switching:** none. There is no toggle, no cookie and no class on `<html>` in
Phase 1. A future dark theme must not be enabled by a client-side preference stored in
`localStorage`.

**Status mapping**

| Meaning | Surface | Text | Icon |
| --- | --- | --- | --- |
| Verified | `--success-surface` | `--success` | `Check` |
| Awaiting verification | `--warning-surface` | `--warning` | `Clock` |
| Returned | `--destructive-surface` | `--destructive` | `RotateCcw` |
| Pass | transparent or success surface | `--success` | `Check` |
| Fail | transparent or destructive surface | `--destructive` | `X` |
| Archived | `--surface-sunken` | `--muted-foreground` | `Archive` |
| Informational | `--info-surface` | `--info` | `Info` |

Colour is never the only signal. Every badge includes an icon and a text label.

### 6.9.3 Typography

| Role | Font | Size / line height | Weight | Tracking |
| --- | --- | --- | --- | --- |
| Display | Inter | 32 / 40 | 600 | -0.02em |
| Page title (h1) | Inter | 28 / 36 | 600 | -0.01em |
| Section (h2) | Inter | 22 / 30 | 600 | -0.01em |
| Subsection (h3) | Inter | 18 / 26 | 600 | 0 |
| Body | Inter | 15 / 24 | 400 | 0 |
| Body strong | Inter | 15 / 24 | 600 | 0 |
| Small | Inter | 13 / 20 | 400 | 0 |
| Caption / label | Inter | 12 / 18 | 500 | 0.04em uppercase |
| Table cell | Inter | 14 / 20 | 400 | 0 |
| Table header | Inter | 12 / 18 | 600 | 0.03em uppercase |
| Metric | Inter tabular | 30 / 36 | 600 | -0.01em |
| Code / identifier | System monospace | 13 / 20 | 500 | 0 |

- Family: `Inter` loaded with `next/font/google`, `display: swap`, subsets `latin` and
  `latin-ext`, variable weight 400-600. Fallback `ui-sans-serif, system-ui, sans-serif`.
- Numeric data uses `font-variant-numeric: tabular-nums` so columns align.
- Prose measure is capped at 72 characters.
- Headings never use letter-spacing below -0.02em, and never use all caps except the
  caption and table-header roles.
- Thai text uses the same family; Inter has adequate Thai coverage through the system
  fallback. Do not set a fixed height on text containers.

### 6.9.4 Layout system

| Token | Value |
| --- | --- |
| Content max width | 1440 px |
| Reading/form max width | 760 px |
| Page padding | 32 px desktop, 24 px tablet, 16 px mobile |
| Grid | 12 columns, 24 px gutter, 16 px on mobile |
| Sidebar width | 248 px desktop; sheet below 1024 px |
| Header height | 72 px |
| Section spacing | 32 px desktop, 24 px mobile |
| Panel padding | 24 px desktop, 20 px tablet, 16 px mobile |
| Panel radius | 10 px |
| Card radius | 10 px |
| Control radius | 8 px |
| Badge radius | 999 px |
| Table row height | 44 px standard, 36 px compact |
| Spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px |
| Border width | 1 px; focus ring 2 px with 2 px offset |
| Shadow | None on panels; dialog only `0 24px 64px rgb(15 39 66 / 0.18)` |

Page composition: page header (title, description, primary action) then optional filter
bar, then panels. Panels are separated by 24 px. KPI cards sit in a four-column grid with
24 px gaps. Forms are single column inside a 760 px container; paired fields use two
columns from 768 px.

### 6.9.5 Component inventory

Every component is implemented in `web/src/components` and used through its stable ID.
Primitives from shadcn/ui are owned and customised; they are not used with default styles.

| ID | Component | Variants / sizes | Required states | Notes |
| --- | --- | --- | --- | --- |
| CMP-001 | AppSidebar | desktop | default, active, collapsed (sheet) | Navy surface, gold active indicator |
| CMP-002 | TopBar | desktop, mobile | default, scrolled | 72 px, bottom border |
| CMP-003 | PageHeader | with/without action | default | h1 plus description plus actions |
| CMP-004 | Breadcrumbs | full, compact | default, truncated | `aria-label="Breadcrumb"` |
| CMP-005 | UserMenu | dropdown | closed, open, focus | Name, role, profile, sign out |
| CMP-006 | SkipLink | single | focus only | First focusable element |
| CMP-007 | MobileNavSheet | sheet | closed, open, closing | Focus trap, Escape |
| CMP-008 | Tabs | underline, pill | selected, focus | URL-driven where it changes data |
| CMP-009 | CountBadge | neutral, attention | default, zero | Small numeric count |
| CMP-010 | DataTable | standard, compact, card-on-mobile | loading, loaded, empty, error | Semantic table plus scroll region |
| CMP-011 | TableToolbar | with search, with filters, with action | default, filtering | Wrap on mobile |
| CMP-012 | SearchInput | sm, md | default, focus, with clear, pending | 300 ms debounce |
| CMP-013 | FilterSelect | single, multiple | default, active, disabled | URL-driven |
| CMP-014 | MonthInput | single | default, active, invalid | `type="month"` |
| CMP-015 | Pagination | full, compact | first, middle, last, loading | Page size fixed |
| CMP-016 | StatusBadge | awaiting, verified, returned, archived | default | Icon plus text |
| CMP-017 | ResultBadge | pass, fail | default | Icon plus text |
| CMP-018 | EmptyState | inline, panel | default, with action | Never a dead end |
| CMP-019 | ErrorState | inline, panel, full page | default, retry | Shows request ID |
| CMP-020 | Skeleton | text, card, table-row | loading | Reduced motion aware |
| CMP-021 | KpiCard | default | loading, loaded | Label, value, sub-label |
| CMP-022 | ProgressBar | sm, md | zero, partial, complete | Text equivalent required |
| CMP-023 | StudentCell | default, compact | default | Name and student number |
| CMP-024 | CategoryBadge | category | default, unassigned | Text code, no colour only |
| CMP-025 | DeadlineIndicator | inline, block | safe, due-30, due-90, overdue, complete, pending | Text plus icon |
| CMP-026 | DataDefinitionList | two-column, stacked | default | Labels and values |
| CMP-030 | TimelinePanel | full, compact | loading, empty, loaded, error | Month groups |
| CMP-031 | MonthTrack | full | default, overflow | 19 cells, keyboard scroll |
| CMP-032 | AttemptGrid | full | loading, empty, loaded, error | Sticky first column |
| CMP-033 | AttemptCell | pass, fail, awaiting, returned, empty | default, focus, hover | Button semantics |
| CMP-034 | WindowSummary | three-up, stacked | default | First exam, deadline, remaining |
| CMP-040 | FormField | vertical | default, required, error, hint | Label above control |
| CMP-041 | Input | sm, md | default, focus, error, disabled, read-only | 40 px height |
| CMP-042 | Select | sm, md | default, focus, error, disabled, loading | Native select or Radix |
| CMP-043 | Textarea | md | default, focus, error, disabled, counter | 3-6 rows |
| CMP-044 | CheckboxGroup | inline, stacked | default, error, disabled | Fieldset and legend |
| CMP-045 | Button | primary, secondary, ghost, destructive, link | default, hover, active, focus, disabled, loading | Sizes sm 32, md 40, lg 44 |
| CMP-046 | SubmitButton | primary | idle, submitting, success, error | Disabled while pending |
| CMP-047 | ErrorSummary | form | default, focus | `role="alert"` |
| CMP-048 | FileDropZone | single | empty, drag-over, selected, uploading, error, disabled | Keyboard equivalent |
| CMP-050 | Dialog | sm 440, md 560, lg 880 | closed, open, submitting | Radix focus trap |
| CMP-051 | ConfirmDialog | destructive, neutral | closed, open, submitting | Consequence text |
| CMP-052 | ToastRegion | success, error, info | entering, visible, dismissed | `aria-live="polite"` |
| CMP-053 | Tooltip | short | closed, open | Not for required information |
| CMP-054 | MobileSheet | form, filters | closed, open | Full height, sticky footer |
| CMP-060 | SlipViewer | image, pdf | loading, loaded, error, expired | Signed URL only |
| CMP-061 | CheckList | three-item, generic | unchecked, checked, disabled | Native checkboxes |
| CMP-062 | RevisionList | list | empty, loaded | Previous slip link |
| CMP-063 | AttemptDetailDialog | read-only, actionable | loading, loaded, error | Metadata plus slip viewer |
| CMP-064 | ReviewDecisionPanel | approve, return, reopened | idle, checks-incomplete, submitting, conflict | Checks, note, decision buttons |
| CMP-065 | FilterSheet | mobile filters | closed, open, applied | Same fields as toolbar |
| CMP-066 | AccountFormDialog | create, reset | idle, submitting, error | Admin-only account form |
| CMP-067 | ReportTabs | monthly, compliance | selected | URL-driven tabs |
| CMP-068 | StudentPicker | searchable combobox | loading, idle, selected, disabled | Preloaded bounded active-student list |
| CMP-070 | AuditEventRow | table, detail | default, expanded | Before/after viewer |
| CMP-071 | NotificationItem | unread, read | default, loading | Link to source |
| CMP-072 | AccountRow | active, inactive | default, pending | Role and status |
| CMP-073 | ExternalLinkCard | portal | default, focus | Title, description, link, host |
| CMP-074 | CatalogueCategorySection | category | default, selected | Subject table per category |
| CMP-075 | AuditDetailSheet | event | loading, loaded | Before and after values |
| CMP-076 | TemporaryPasswordPanel | issued password | copied, copy failed | Success panel shown after an administrator issues a temporary password; value plus Copy and Done |

### 6.9.6 Component detail

**CMP-045 Button**
- Primary: `--primary` surface, white text, 1 px transparent border; hover
  `--primary-hover`; active `--primary-active`.
- Secondary: `--secondary` surface, `--secondary-foreground` text, 1 px `--border`.
- Ghost: transparent surface, foreground text; hover `--surface-subtle`.
- Destructive: `--destructive` surface with white text only for the confirming action in
  a dialog; row-level destructive actions use destructive text on a neutral surface.
- Link: foreground text, underline on hover, min height 24 px.
- Sizes: sm 32 px height, 12 px horizontal; md 40 px, 16 px; lg 44 px, 20 px.
- Icon-only buttons are 40 x 40 px and require an `aria-label`.
- Disabled: 45% opacity, `cursor: not-allowed`, no hover change, removed from the tab
  order only when it is truly inert; a disabled submit keeps an explanation nearby.
- Loading: spinner replaces the leading icon, label becomes "Saving..." or the specific
  verb, `aria-busy="true"`, width does not jump.
- Focus: 2 px `--ring` ring with 2 px offset on all variants.
- Never render a button without an action ID from section 6.13.

**CMP-041 Input, CMP-042 Select, CMP-043 Textarea**
- Height 40 px; padding 0 12 px; radius 8 px; border 1 px `--input`; background white.
- Placeholder uses `--muted-foreground` at 4.5:1 or darker; never the only label.
- Focus: border `--ring` plus 2 px ring at 2 px offset.
- Error: border `--destructive`, 2 px ring at 20% opacity, message below with
  `aria-describedby`; `aria-invalid="true"`.
- Disabled: `--surface-sunken` background, `--muted-foreground` text, no focus.
- Read-only: white background, no border change, value selectable.
- Textarea minimum 3 rows; resize vertical only; maximum 2,000 characters for notes.
- Select shows a `ChevronDown` icon; native select is acceptable for reliability.
- Date and month inputs use the native control; the value is always a string.
- Password variant: masked by default with an `Eye`/`EyeOff` button inside the field
  (`aria-label` "Show password"/"Hide password", `aria-pressed`, `aria-controls`). The
  button is `type="button"`, so revealing the value never submits the form.
- Administrator-issued temporary password fields also show a `Wand2` "Generate" action
  (ACT-038) beside the label. It fills the field, and the confirmation field when present,
  then reveals both values so they can be copied before submitting.
- After a successful create or reset, the dialog keeps the value in CMP-076 so it can be
  copied with ACT-039 before the administrator closes the dialog.

**CMP-076 TemporaryPasswordPanel**
- Shown inside the dialog after a create or reset succeeds, in place of the form.
- Success heading, one instruction sentence, the password in a monospace block and a
  Copy button; the dialog footer holds a single Done button.
- Copy writes the value to the clipboard (ACT-039), changes the label to "Copied" for two
  seconds and announces on an ARIA live region. A rejected clipboard write shows a
  manual-copy instruction instead.
- The value is held only in the browser session; the server never returns it. Reopening
  the dialog starts on the form again.

**CMP-048 FileDropZone**
- Full-width dashed 2 px `--input` border, radius 10 px, 32 px padding, centred
  `UploadCloud` icon, instruction, allowed types and 10 MiB limit.
- Drag-over: `--info-surface` background, solid `--ring` border.
- Selected: file icon, sanitised filename, size, MIME type, "Replace file" and
  "Remove" buttons; the remove button is secondary and keyboard reachable.
- Uploading: determinate progress bar when the browser provides progress; otherwise an
  indeterminate bar and the text "Uploading...".
- Error: destructive border, message, retry button; the previous valid file is retained
  only if it was already uploaded and finalised.
- Keyboard: the whole zone is a button that opens the file picker; drag is an enhancement.
- Accepted types and size are revalidated on the server; client checks are advisory.

**CMP-060 SlipViewer**
- Toolbar: filename, MIME label, size, "Open in new tab" link using the signed URL,
  "Reload document" button.
- Images render in a bordered container, `object-fit: contain`, max height 560 px, with
  alternative text "Result Slip for <student name>".
- PDFs render in an `<iframe>` with a `title`; if embedding fails, show a link and a
  download instruction. Never use `<object>` because of inconsistent accessibility.
- Loading: skeleton block with "Loading Result Slip".
- Error: "The Result Slip could not be loaded" plus reload; no storage path is shown.
- Expired: the page requests a fresh signed URL once, then shows the error state.
- The signed URL is never rendered in the DOM as text; it is used as an attribute and
  discarded after 60 seconds.

**CMP-010 DataTable**
- Wrapped in `role="region"`, `tabindex="0"`, `aria-label="<table name> table, scrollable"`
  when the table can overflow; the wrapper receives the focus ring.
- `<caption>` is present and can be visually hidden; `<th scope="col">` and row headers
  where applicable.
- Sortable headers are buttons with `aria-sort` on the `<th>`; only whitelisted fields.
- Row hover uses `--surface-subtle`; no zebra striping.
- Loading uses five skeleton rows with the same column widths.
- Empty renders CMP-018 inside the panel, not an empty table body alone.
- Error renders CMP-019 with retry.
- Mobile card mode uses a definition list inside a list item; the same data and actions
  remain available.

**CMP-016 StatusBadge and CMP-017 ResultBadge**
- Height 24 px, padding 2 px 10 px, radius 999 px, 12 px label, 14 px icon.
- Awaiting: `Clock` plus "Awaiting verification".
- Verified: `Check` plus "Verified".
- Returned: `RotateCcw` plus "Returned".
- Pass: `Check` plus "Pass".
- Fail: `X` plus "Fail".
- Archived: `Archive` plus "Archived".
- The icon is `aria-hidden`; the text is the accessible name.

**CMP-032 AttemptGrid and CMP-033 AttemptCell**
- Minimum width 640 px; first column sticky with a white background and a right border.
- Four attempt columns, each 120 px minimum; header "Attempt 1" to "Attempt 4".
- Cell states: pass (success surface), fail (destructive surface), awaiting (warning
  surface, dashed border), returned (destructive outline), empty (dash, muted text).
- Each filled cell is a `<button>` with an accessible name containing subject, attempt,
  date, result and status.
- Empty cells are not interactive. The region has a visible instruction on first use.
- Attempts beyond four produce a note below the grid and appear in the timeline.

**CMP-031 MonthTrack and CMP-030 TimelinePanel**
- Month track shows 19 cells from the first exam month to the deadline month inclusive.
- Cells show the month abbreviation, two-digit year and attempt count; a cell with
  attempts uses an `--info-surface` background plus the count, not colour alone.
- The track scrolls horizontally with keyboard support and an accessible label.
- Timeline groups events by month with a vertical gold line and 8 px nodes; each event
  shows date, subject, attempt, result, status and a detail button.
- Empty category shows "Not started - no exam attempts recorded."

**CMP-050 Dialog**
- Radix dialog; overlay token; panel radius 12 px; padding 24 px; max height 90vh with
  internal scroll; width 440 (confirm), 560 (form), 880 (review).
- Title is an `h2` linked by `aria-labelledby`; description linked by `aria-describedby`.
- Close button top-right, 40 x 40, `aria-label="Close"`; Escape closes; clicking the
  overlay closes only when there are no unsaved changes.
- Focus moves to the first field or the least destructive action; focus returns to the
  trigger on close.
- Mobile: full-width sheet from the bottom, 92vh max height, sticky footer with actions.

**CMP-018 EmptyState and CMP-019 ErrorState**
- Empty: 40 px icon in `--surface-sunken`, title 18/26, one-sentence explanation, one
  primary action when the user can resolve it. Examples: "No students yet" with "Create
  student" for an administrator; "No matching students" with "Clear filters".
- Error: `TriangleAlert` icon, "Something went wrong", plain explanation, request ID in
  small mono text, "Try again" button. Never show SQL, stack traces or storage paths.

### 6.9.7 Responsive system

Breakpoints: `sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px, `2xl` 1536 px.

| Region | Desktop (>=1280) | Tablet (768-1023) | Mobile (<768) |
| --- | --- | --- | --- |
| Sidebar | Fixed 248 px, navy | Hidden, sheet via menu | Hidden, sheet via menu |
| Header | 72 px, breadcrumb plus user menu | 64 px, menu plus breadcrumb | 64 px, menu plus truncated breadcrumb |
| Page padding | 32 px | 24 px | 16 px |
| KPI cards | 4 columns | 2 columns | 1 column below 480, 2 columns 480-767 |
| Dashboard panels | 2 columns (verification, deadlines) | 1 column | 1 column |
| Forms | Two-column field pairs, 760 px | Two-column pairs | Single column, full-width actions |
| Students list | Table | Table with horizontal scroll | Card list |
| Verification queue | Table | Table with horizontal scroll | Card list |
| Records | Table | Table with horizontal scroll | Card list |
| Audit log | Table | Table with horizontal scroll | Card list |
| Attempt grid | Full grid | Horizontal scroll, sticky subject column | Horizontal scroll, sticky subject column |
| Month track | Full 19 cells | Horizontal scroll | Horizontal scroll |
| Dialogs | Centred | Centred | Full-width sheet, 92vh |
| Filters | Inline toolbar | Inline, wraps | "Filters" button opens sheet |
| Pagination | Full with page numbers | Compact prev/next plus page | Prev/next plus "Page x of y" |
| Tables on mobile | - | - | Card shows all primary fields and actions |

Rules:

- No critical action is hidden on mobile. Row actions move into a visible action menu or
  the card footer.
- The table-to-card conversion is CSS and markup based on the same server data; no
  duplicate query.
- At 320 px width the page has no horizontal overflow except the labelled table and
  attempt-grid scroll regions.
- Touch targets are at least 40 x 40 px; adjacent targets are at least 8 px apart.
- The sidebar sheet closes on navigation, Escape and overlay click, and returns focus to
  the menu button.

### 6.9.8 Accessibility requirements

Target: WCAG 2.2 AA.

| Area | Requirement |
| --- | --- |
| Landmarks | `<header>`, `<nav aria-label="Primary">`, `<main id="main">`, footer where present |
| Skip link | First focusable element, visible on focus, jumps to `#main` |
| Headings | One `h1` per page; no skipped levels; panel titles use `h2` or `h3` in order |
| Focus | Visible 2 px ring, 2 px offset, on every interactive element; never `outline: none` without a replacement |
| Keyboard | Every action reachable in a logical order; no keyboard trap outside dialogs; scroll regions focusable |
| Contrast | 4.5:1 body text, 3:1 large text and UI boundaries, 3:1 focus ring |
| Forms | Visible label above control; required marker plus screen-reader text; inline error with `aria-invalid` and `aria-describedby`; error summary with `role="alert"`; focus to first invalid field |
| Dialogs | `aria-modal`, labelled and described, focus trapped, Escape closes, focus restored |
| Tables | Caption, scope, sortable headers with `aria-sort`, row headers where meaningful |
| Status | Toasts and save confirmations in a polite live region; errors in `role="alert"`; upload progress announced |
| Colour independence | Icon and text accompany every status; deadlines carry text labels |
| Motion | `prefers-reduced-motion: reduce` removes transitions and skeleton shimmer |
| Zoom | Usable at 200% and 320 px reflow; no text clipped or overlapped |
| Target size | Minimum 24 x 24 px (WCAG 2.2); design target 40 x 40 px |
| Language | `<html lang="en">`; Thai names and notes render without truncation |
| Timeouts | The 8-hour session expires; the user is returned to sign-in with a notice; no data is lost server-side |

No emoji is used as an icon anywhere. Icon-only controls always carry an accessible name.


---

## 6.10 SCREEN INVENTORY

| Screen | Name | Route | Primary roles | Feature | Main flow | Parent layout |
| --- | --- | --- | --- | --- | --- | --- |
| SCR-001 | Sign in | `/sign-in` | anonymous | FEAT-001 | FLOW-001 | `(auth)` |
| SCR-002 | Dashboard | `/dashboard` | A, S | FEAT-019 | FLOW-011, FLOW-013 | `(app)` |
| SCR-003 | Students | `/students` | A, S | FEAT-005 | FLOW-011 | `(app)` |
| SCR-004 | Create student | `/students/new` | A | FEAT-004 | FLOW-003 | `(app)` |
| SCR-005 | Student profile | `/students/[studentNumber]` | A, S | FEAT-006 | FLOW-011 | `(app)` |
| SCR-006 | Submit result | `/results/new` | A, S | FEAT-008 | FLOW-006 | `(app)` |
| SCR-007 | Verification queue | `/verification` | A, S | FEAT-011 | FLOW-007 | `(app)` |
| SCR-008 | Verification detail | `/verification/[attemptId]` | A, S | FEAT-012 | FLOW-007, FLOW-008, FLOW-021 | `(app)` |
| SCR-009 | Records | `/records` | A, S | FEAT-025 | FLOW-012 | `(app)` |
| SCR-010 | Reports | `/reports` | A, S | FEAT-020, FEAT-021 | FLOW-013, FLOW-014 | `(app)` |
| SCR-011 | Catalogue | `/catalogue` | A, S, T | FEAT-007 | FLOW-019 | `(app)` |
| SCR-012 | Exam links | `/links` | A, S, T | FEAT-024 | FLOW-019 | `(app)` |
| SCR-013 | Notifications | `/notifications` | A, S, T | FEAT-023 | FLOW-020 | `(app)` |
| SCR-014 | Account management | `/settings/accounts` | A | FEAT-003 | FLOW-015, FLOW-016 | `(app)` |
| SCR-015 | Audit log | `/audit` | A | FEAT-022 | - | `(app)` |
| SCR-016 | My profile | `/settings/profile` | all authenticated | FEAT-026 | FLOW-017 | `(app)` |
| SCR-017 | Student progress | `/my/progress` | T (flag) | FEAT-027 | FLOW-010, FLOW-022 | `(app)` |
| SCR-018 | Student correction | `/my/results/[attemptId]/correct` | T (flag) | FEAT-027 | FLOW-010 | `(app)` |
| SCR-021 | Submit my result | `/my/results/new` | T (flag) | FEAT-030 | FLOW-022 | `(app)` |
| SCR-019 | Forbidden | `/forbidden` | authenticated | FEAT-002 | FLOW-018 | root |
| SCR-020 | Not found | unmatched | any | - | FLOW-018 | root |
| SCR-022 | Student sign-in | `/student/sign-in` | anonymous (student accounts) | FEAT-001, FEAT-027 | FLOW-023 | `(auth)` |
| SCR-023 | Deleted submissions | `/deleted-submissions` | A | REQ-047 | DC-019 | `(app)` |

Every screen has a single primary purpose. Entry and exit points are specified per
screen below. There are no modal-only workflows that cannot be recovered from a direct
URL or a page refresh.

---

## 6.11 DETAILED SCREEN SPECIFICATION

Table convention: component type and purpose are defined in 6.9.5; the Data column names
the fields shown, and subsection D gives the source, format, null and permission rules;
screen permissions are in subsection A and action permissions in subsection G and 6.13;
responsive behaviour is in subsection I and the global matrix is 6.9.7.

### SCR-001 — Sign in

**A. Screen identity**
- Route: `/sign-in`.
- Purpose: authenticate a staff or administrator account and route to its landing page.
- Related requirements: REQ-014, REQ-018, REQ-034, REQ-038.
- Allowed roles: anonymous staff/administrator accounts; an authenticated visitor is
  redirected to the role default. Student accounts are rejected with a pointer to
  SCR-022 (DC-013).
- Required permissions: none.
- Entry points: direct URL, redirect from a protected staff page, sign-out, session expiry.
- Exit points: `/dashboard`, `/settings/profile?force=1`, `/forbidden` when the account
  lacks workspace access, and the `/student/sign-in` link.
- Parent layout: `(auth)`.

**B. Page layout**
Desktop is a two-panel composition. The left 46% is a photographic navy panel: an
aircraft-wing sunset photograph under a navy vignette, with a white curved ribbon and a
1px gold curve at the boundary. It holds a 40px gold rule, the product wordmark ("TIF" in
white, "Exam Tracker" in gold), "Training Standards Division" in spaced uppercase, one
sentence of purpose, and three feature tiles (Track Exam Attempts, Verify Result Slips,
Monitor 18-Month Window) separated by vertical rules. The right 54% is a pale-blue surface
with a 540px white card, vertically centred: brand logo, h1, guidance, optional notice,
the form, and a support sentence with a lock icon. Below 1024px the navy panel and the
photograph are removed; the logo and division line appear above the card on the pale-blue
surface.

The card ends with a support line and a link "Student? Sign in to your progress" to
`/student/sign-in`, which is a separate screen (SCR-022). The legacy `/sign-in?student=1`
URL redirects there. A student who enters valid credentials on this page is rejected with
"This page is for staff and administrators. Use the student sign-in page." and no session
is created (DC-013).

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-006 SkipLink | first | none | focus target | always | same |
| Brand hero | left panel | `/brand/sign-in-hero.jpg` | decorative | desktop only | hidden below 1024px |
| Brand logo | card top and mobile header | `/brand/tif-logo.png` | none | always | 220px desktop, 180px mobile |
| Brand wordmark | left panel | product name and division | none | desktop only | hidden below 1024px |
| Feature tiles | left panel | three capability labels with icons | none | desktop only | hidden below 1024px |
| CMP-003 PageHeader | card top | h1 and guidance | none | always | same |
| Notice banner | above form | signed-out or expired message | dismiss on navigation | when present | same |
| CMP-040 FormField | form | email | - | always | same |
| CMP-041 Input | form | email | type, focus | always | same |
| CMP-041 Input | form | password | masked input plus show toggle | always | same |
| CMP-047 ErrorSummary | above fields | error message | announced | on failure | same |
| CMP-045 Button | form footer | "Sign in" | submit | always | full width |
| Support text | below form | access guidance | link-free | always | same |
| Student link | below support | `/student/sign-in` | navigate | always | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Email | string | user input | as typed, trimmed | empty | anonymous |
| Password | string | user input | masked | empty | anonymous |
| Notice | enum | query state | plain sentence | hidden | anonymous |
| Error | string | server action | plain sentence | hidden | anonymous |
| Product name | string | constant | "TIF Exam Tracker" | never null | anonymous |

**E. Table specification:** none.

**F. Form specification:** FORM-001 with `audience=staff`. No field is prefilled. Email is
focused on desktop only. The password field has a show/hide button with `aria-pressed`.
Submission is blocked while pending. The form never clears the email on failure.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-001 | Submit | Session created for a staff/administrator account, or a generic failure |

**H. Screen states**
- Initial: empty fields, no error, submit enabled.
- Student credentials: "This page is for staff and administrators. Use the student sign-in
  page." and no session.
- Submitting: submit disabled, spinner, "Signing in...".
- Invalid credentials: generic error above the fields; password cleared; email retained.
- Rate limited: error states the retry window; submit remains disabled until then.
- Disabled account: generic access message; no role or record detail.
- Session expired: notice explains the expired session; the return path is preserved.
- Server error: generic error with request ID and retry.
- Already authenticated: no form is rendered; redirect occurs.
- Forced change: redirect after successful authentication, not a state of this screen.

**I. Responsive**
- Desktop (1024px and above): 46/54 two-panel layout, photographic hero on the left, 540px
  card on the right, soft card shadow and 26px radius.
- Tablet (below 1024px): single column on the pale-blue surface, 540px card, logo and
  division line above the card, 24px horizontal padding.
- Mobile: single column, 16px padding, full-width 48px button, 180px logo, card radius
  retained; no photograph and no horizontal overflow at 320px.

**J. Accessibility**
- One `h1`: "Sign in to TIF Exam Tracker" inside the card. The left wordmark is not a
  heading, so the mobile layout keeps the same h1.
- The hero photograph is decorative (`alt=""`, `aria-hidden` on the overlays); the logo has
  the alternative text "Thai Inter Flying".
- Labels are visible; the email input uses `autocomplete="username"`; the password uses
  `autocomplete="current-password"`. The field icons are `aria-hidden`.
- After a failed submit the error paragraph (`role="alert"`, `tabIndex=-1`) receives focus
  and is announced; both inputs reference it with `aria-describedby` and `aria-invalid`.
- The show/hide password control is a button with an accessible name that changes with
  state and `aria-pressed`.
- No CAPTCHA and no account-enumeration message.

**K. Acceptance criteria**
- AC-S001-01: Valid credentials reach the role default page.
- AC-S001-02: An unknown email and a wrong password produce identical messages.
- AC-S001-03: Six failures for one email within 15 minutes are throttled.
- AC-S001-04: A disabled account cannot enter the workspace.
- AC-S001-05: The form is usable at 320px and by keyboard only.
- AC-S001-06: A student credential is rejected with the staff-page message and a link to
  `/student/sign-in`; no student session is created.
- AC-S001-07: `/sign-in?student=1` redirects to `/student/sign-in`.

### SCR-002 — Dashboard

**A. Screen identity**
- Route: `/dashboard`.
- Purpose: daily overview of volume, verification work and deadline risk.
- Related requirements: REQ-010, REQ-023, REQ-036.
- Allowed roles: Administrator, Staff.
- Required permissions: authenticated staff or administrator.
- Entry points: sign-in default, sidebar, breadcrumb.
- Exit points: verification queue, student profile, records, reports, submit result.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Dashboard", a sentence describing the current scope, and actions
   (month input, clear, "Download monthly report").
2. KPI row: four cards.
3. Two-column row: "Verification queue" preview (5 rows) and "Deadline watchlist"
   (5 rows).
4. Full-width "Recent exam attempts" panel (10 rows).
5. Footer note: "Only verified passes count towards progress."

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, scope sentence | none | always | actions wrap |
| CMP-014 MonthInput | header | selected month | change filters | always | full width on mobile |
| CMP-045 Button | header | clear, export | ACT-003, ACT-014 | export always | stack |
| CMP-021 KpiCard | row | four metrics | none | always | 4/2/1 columns |
| CMP-010 DataTable | preview | queue rows | row action | always | cards |
| CMP-010 DataTable | watchlist | deadline rows | row action | always | cards |
| CMP-010 DataTable | recent | attempt rows | row action | always | cards |
| CMP-016 StatusBadge | tables | status | none | when status shown | same |
| CMP-025 DeadlineIndicator | watchlist | deadline state | none | when deadline exists | same |
| CMP-018 EmptyState | panels | contextual | CTA | when empty | same |
| CMP-019 ErrorState | panels | error | retry | on failure | same |
| CMP-020 Skeleton | cards and panels | loading | none | while loading | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Active students | integer | `students` count | `1,284` | `0` | A, S |
| Students with exams (month) | integer | distinct students in filtered attempts | `1,284` | `0` | A, S |
| Recorded attempts | integer | attempts in scope | `1,284` | `0` | A, S |
| Awaiting verification | integer | status count in scope | `1,284` | `0` | A, S |
| Verified passes | integer | status and result count | `1,284` | `0` | A, S |
| Queue submitted date | date-time | `submitted_at` | `dd MMM yyyy` | never | A, S |
| Queue age | integer | now minus submitted | `3 days` | `Today` | A, S |
| Student name | string | `students.full_name` | text | never | A, S |
| Student number | string | `student_number` | mono | never | A, S |
| Category | string | attempt | `CPL(A)` | never | A, S |
| Subject | string | catalogue | `050 Meteorology` | never | A, S |
| Deadline | date | computed | `dd MMM yyyy` | `Not started` | A, S |
| Days remaining | integer | computed | `42 days` / `12 days overdue` | `-` | A, S |
| Result | enum | attempt | `Pass` / `Fail` | never | A, S |

**E. Table specification**

*Verification preview*
- Columns: Submitted, Student, Category and subject, Age, Action.
- Default sort: `submitted_at` ascending. No sorting controls. Maximum 5 rows.
- Action: "Review" opens SCR-008. "View all" opens `/verification`.
- Empty: "No submissions are waiting for verification."

*Deadline watchlist*
- Columns: Student, Category, Deadline, Remaining, Action.
- Order: overdue first, then nearest deadline. Maximum 5 rows.
- Action: "Open profile" opens SCR-005. "View all" opens `/reports?tab=compliance`.
- Empty: "No completion windows are at risk."

*Recent attempts*
- Columns: Exam date, Student, Category and subject, Attempt, Result, Status, Action.
- Sort: `exam_date` descending then `created_at` descending. Maximum 10 rows.
- Action: "Details" opens CMP-063; the student name links to SCR-005.
- Empty: "No exam attempts recorded yet." with a "Submit result" action for A and S.

**F. Form specification:** the month filter is not a form; it updates the URL. There is
no submit button. Clearing removes `month` from the URL.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-003 | Month change or clear | Recalculates all four KPIs and the tables; URL updated |
| ACT-014 | Download monthly report | Streams the CSV for the month or all months |
| ACT-024 | Review or Details | Opens SCR-008 or CMP-063 |
| ACT-025 | Open profile | Opens SCR-005 |

**H. Screen states**
- Loading: KPI skeletons, table skeletons, no layout jump.
- Loaded: figures and tables in scope.
- Empty (no students): KPI zeros; verification and recent panels show the create-student
  action for an administrator or an explanatory empty state for staff.
- Empty (no attempts in month): the export is still available and produces headers only;
  the table explains that the month is empty.
- Partial failure: KPIs load but a panel fails; the failed panel shows CMP-019 while the
  rest remains usable.
- Error: full page boundary with retry.
- Forbidden: 403 page for students.

**I. Responsive**
- Desktop: 4 KPIs, 2 preview columns, full recent table.
- Tablet: 2 KPIs per row; previews stack; tables scroll.
- Mobile: 1 KPI per row below 480px; previews become cards; the header actions stack;
  export is full width; recent rows become cards with the same action.

**J. Accessibility**
- The month input has a visible label and a text description of the active scope.
- KPI values are text, not images; the label/value relationship is programmatic.
- Each panel has a heading; each table has a caption.
- The queue count change after an action is announced politely.

**K. Acceptance criteria**
- AC-S002-01: The four KPI values match the filtered queries.
- AC-S002-02: Changing the month updates all panels and the export target.
- AC-S002-03: Empty states never trap the user.
- AC-S002-04: A panel failure does not blank the page.
- AC-S002-05: The page is usable at 320px with no horizontal overflow.


### SCR-003 — Students

**A. Screen identity**
- Route: `/students`.
- Purpose: find a student and open their profile.
- Related requirements: REQ-001, REQ-021.
- Allowed roles: Administrator, Staff.
- Required permissions: none beyond authentication.
- Entry points: sidebar, dashboard links, breadcrumb.
- Exit points: profile, create student.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Students", description, "Create student" button for administrators.
2. Toolbar: search input, course filter, exam-type filter, status filter, clear link.
3. Result count sentence: "Showing 1-25 of 318 students."
4. Data table or mobile card list.
5. Pagination.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, description, action | none | always | action full width on mobile |
| CMP-012 SearchInput | toolbar | query | debounce 300ms | always | full width |
| CMP-013 FilterSelect | toolbar | course, exam type, status | change | always | in filter sheet |
| CMP-045 Button | toolbar | create | ACT-004 | A only | full width |
| CMP-010 DataTable | content | student rows | sort, open | always | card list |
| CMP-022 ProgressBar | table cell | per-category ratio | none | always | same |
| CMP-025 DeadlineIndicator | table cell | nearest deadline | none | when present | same |
| CMP-015 Pagination | bottom | page state | navigate | when more than one page | compact |
| CMP-018 EmptyState | content | zero results | clear filters or create | when empty | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Student name | string | `students.full_name` | text, link | never | A, S |
| Student number | string | `students.student_number` | mono | never | A, S |
| Course | string | `training_courses.name` | text | never | A, S |
| Exam types | string[] | `student_exam_types` | badges | `No exam type` | A, S |
| Verified progress | ratio | computed | `3 / 13` plus bar | `Not started` | A, S |
| Nearest deadline | date | computed | `dd MMM yyyy` plus days | `Not started` | A, S |
| Status | enum | `students.status` | badge | never | A, S |
| Result count | integer | query count | `Showing 1-25 of 318` | `0 students` | A, S |

**E. Table specification**
- Columns: Student, Course, Exam types, Verified progress, Nearest deadline, Status,
  Actions.
- Sorting whitelist: `full_name`, `student_number`, `course_code`, `created_at`.
  Default `full_name` ascending. The current column shows a direction icon and
  `aria-sort`.
- Filters: search (name, number, course), course, exam type, status (default `active`).
- Pagination: 25 rows; page numbers on desktop, previous/next on mobile.
- Row actions: `View` opens the profile. The row itself is not a link.
- Loading: five skeleton rows. Empty: no students vs no matching results. Error: retry.
- Progress shows each assigned type on its own line with "n / total" and a bar; more than
  two types collapse to text plus a disclosure in the profile.

**F. Form specification:** the toolbar is a GET filter, not a mutation. It preserves
state in the URL and never submits a server action.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-003 | Search or filter change | New page of results; URL updated |
| ACT-004 | Create student | Opens SCR-004 |
| ACT-025 | View | Opens SCR-005 |
| ACT-027 | Clear filters | Restores defaults |

**H. Screen states**
- Initial: first page, active students, default sort.
- Loading: skeletons.
- Loaded: rows and count.
- Empty (no students): explanation plus create action for administrators.
- Empty (no match): "No students match these filters" plus clear.
- Error: panel error with retry.
- Forbidden: 403 for a student account.

**I. Responsive**
- Desktop: full table, all filters inline.
- Tablet: filters wrap; table scrolls horizontally.
- Mobile: filters in a sheet; rows become cards with name, number, course, exam types,
  progress and a full-width "View profile" action. Status is always visible.

**J. Accessibility**
- Search has a visible label and `type="search"`; the results count is announced after a
  query completes.
- Sort buttons have accessible names and state.
- The mobile card list is a `<ul>`; each card has one heading and one action.
- Progress bars include the text ratio, not only colour.

**K. Acceptance criteria**
- AC-S003-01: Search and all filters combine correctly.
- AC-S003-02: The URL restores the exact list after reload.
- AC-S003-03: Sorting is limited to the whitelist.
- AC-S003-04: A staff account sees no create control and gets 403 on the direct URL.
- AC-S003-05: The card list exposes the same information as the table.

### SCR-004 — Create student

**A. Screen identity**
- Route: `/students/new`.
- Purpose: create the student record and assign exam types.
- Related requirements: REQ-001, REQ-017.
- Allowed roles: Administrator only.
- Required permissions: `students.create`.
- Entry points: students list, empty state, direct URL.
- Exit points: new profile on success; students list on cancel.
- Parent layout: `(app)`.

**B. Page layout**
1. Breadcrumb: Students / Create student.
2. Page header with a description of what the record controls.
3. Two-column desktop layout: form 2/3 (max 760px), guidance 1/3.
4. Guidance panel: how exam types drive separate timelines; duplicate rules; ASPEQ note.
5. Form actions at the bottom: "Create student profile" and "Cancel".

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-004 Breadcrumbs | top | static | navigate | always | compact |
| CMP-003 PageHeader | top | title, description | none | always | same |
| CMP-040 FormField | form | six fields | - | always | same |
| CMP-041 Input | form | number, name, email, ASPEQ | type | always | same |
| CMP-042 Select | form | course | select | always | same |
| CMP-044 CheckboxGroup | form | exam types | toggle | always | wraps |
| CMP-045 Button | footer | create, cancel | submit, cancel | always | full width |
| CMP-047 ErrorSummary | above fields | errors | announced | on failure | same |
| Guidance panel | side | static help | none | desktop and tablet | below form on mobile |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Course options | lookup | `training_courses` | text | never empty after seed | A |
| Exam type options | lookup | `exam_categories` | `ATPL(A)` etc. | never empty | A |
| Duplicate hint | string | static | sentence | always | A |
| ASPEQ guidance | string | static | sentence | always | A |

**E. Table specification:** none.

**F. Form specification:** FORM-002. All fields are empty except the ASPEQ username
(optional). Exam types are unchecked. Student number remains editable until the first
successful save, then becomes immutable (BR-027).

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-004 | Create student profile | Validates, creates, redirects to the profile |
| ACT-028 | Cancel | Returns to `/students` with no change |

**H. Screen states**
- Initial: empty form, create enabled.
- Submitting: buttons disabled, spinner, "Creating...".
- Validation error: field errors, error summary, focus to first invalid field.
- Conflict: duplicate number or email mapped to the field; form preserved.
- Server error: generic error with request ID; form preserved.
- Success: redirect to SCR-005 with a success toast.
- Forbidden: staff gets 403 and no form.

**I. Responsive**
- Desktop: 2/3 form, 1/3 guidance.
- Tablet: same with narrower guidance.
- Mobile: single column; guidance moves below; buttons full width; exam-type checkboxes
  stack with 8px gaps.

**J. Accessibility**
- Required fields use a visible marker and screen-reader text.
- The exam-type group is a fieldset with a legend and an error message tied to the group.
- Autocomplete values: `name`, `email`, `off` for the student number.
- The cancel action is a link styled as a secondary button; it does not submit.

**K. Acceptance criteria**
- AC-S004-01: Required fields and at least one exam type are enforced.
- AC-S004-02: Duplicates produce field-level errors and no record.
- AC-S004-03: Success opens the new profile.
- AC-S004-04: Staff cannot reach the form.
- AC-S004-05: The form is keyboard operable and errors are announced.

### SCR-005 — Student profile

**A. Screen identity**
- Route: `/students/[studentNumber]`.
- Purpose: one student's identity, progress, timeline and attempt history.
- Related requirements: REQ-001, REQ-007, REQ-008, REQ-009, REQ-017.
- Allowed roles: Administrator, Staff; Student (own, Phase 2) is served by SCR-017.
- Required permissions: authenticated; record read.
- Entry points: students list, dashboard, queue, records, reports, notifications.
- Exit points: edit dialog, archive/restore, attempt detail, back to list.
- Parent layout: `(app)`.

**B. Page layout**
1. Breadcrumb: Students / <student number>.
2. Header: name as h1, student number and course beneath, status badge, actions
   (Edit, Archive/Restore for administrators).
3. Archived banner when applicable.
4. Summary cards: Course, Exam types, Verified progress, Recorded attempts.
5. For each assigned category plus any category with history:
   - category heading and window status badge;
   - progress line "Verified passes: n / total (x%)";
   - window summary (first exam, deadline, time remaining);
   - month track;
   - attempt grid;
   - timeline.
6. Attempt history panel: table of all attempts with filters by category and status.
7. Footer note about validity versus completion.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-004 Breadcrumbs | top | path | navigate | always | compact |
| CMP-003 PageHeader | top | name, number, course, actions | none | always | actions stack |
| CMP-016 StatusBadge | header | active/archived | none | always | same |
| CMP-045 Button | header | edit, archive/restore | ACT-005, ACT-006, ACT-026 | edit and archive A only | full width |
| CMP-021 KpiCard | summary | four facts | none | always | 2/1 columns |
| CMP-024 CategoryBadge | sections | category code | none | always | same |
| CMP-022 ProgressBar | section | verified ratio | none | always | same |
| CMP-025 DeadlineIndicator | summary and section | window state | none | when window exists | same |
| CMP-034 WindowSummary | section | first, deadline, days | none | when window exists | stacked |
| CMP-031 MonthTrack | section | 19 months | scroll | non-MER with window | scroll |
| CMP-032 AttemptGrid | section | subject rows | open cell | always | scroll |
| CMP-030 TimelinePanel | section | attempts by month | open detail | always | same |
| CMP-010 DataTable | history | attempts | open detail | always | cards |
| CMP-063 AttemptDetailDialog | dialog | attempt and slip | view slip | on selection | sheet |
| CMP-050 Dialog | edit | form | submit | A only | sheet |
| CMP-051 ConfirmDialog | archive | confirmation | confirm | A only | sheet |
| CMP-018 EmptyState | sections | no attempts | submit action | when empty | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Full name | string | `students.full_name` | text | never | A, S |
| Student number | string | `students.student_number` | mono | never | A, S |
| Course | string | course lookup | text | never | A, S |
| Status | enum | `students.status` | badge | never | A, S |
| Email | string | `students.email` | text | never | A, S |
| ASPEQ username | string | `students.aspeq_username` | text | `Not recorded` | A, S |
| Exam types | string[] | `student_exam_types` | badges | `None assigned` | A, S |
| Verified progress | ratio | computed | `3 / 13 · 23%` | `0 / 13` | A, S |
| First exam | date | computed | `dd MMM yyyy` | `Not started` | A, S |
| Deadline | date | computed | `dd MMM yyyy` | `Rule pending` for MER | A, S |
| Time remaining | integer | computed | `312 days` or `12 days overdue` | `-` | A, S |
| Attempt date | date | `exam_date` | `dd MMM yyyy` | never | A, S |
| Attempt result | enum | `result` | badge plus score | never | A, S |
| Attempt status | enum | `status` | badge | never | A, S |
| Reviewer | string | user name | text | `Not reviewed` | A, S |
| Slip | file | current slip | `View` action | `No slip` | A, S |

**E. Table specification**
- Attempt history columns: Exam date, Category and subject, Attempt, Result and score,
  Status, Reviewer, Slip, Actions.
- Default sort: `exam_date` descending then `attempt_no` ascending.
- Filters: category (assigned plus history), status, result. Pagination 25.
- Row action: `Details` opens CMP-063.
- Empty: "No attempts recorded for this student." with a submit action for A and S.
- Loading: skeleton rows; error: retry panel.

**F. Form specification:** FORM-003 in CMP-050 for edit. The dialog fields are student
name, email, course, exam types and ASPEQ username. Student number is read-only. Archive
uses CMP-051, not a form.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-005 | Edit | Opens FORM-003; saves changes and refreshes the profile |
| ACT-006 | Archive student | Confirms, sets archived, refreshes |
| ACT-026 | Restore student | Confirms, sets active, refreshes |
| ACT-038 | Generate portal password | Fills the temporary and confirmation fields and reveals them |
| ACT-039 | Copy issued password | Copies the temporary password shown after creation or reset |
| ACT-024 | Attempt cell or Details | Opens CMP-063 with metadata and slip |
| ACT-016 | View slip | Requests an authorized signed URL |
| ACT-029 | Back to students | Returns to the list with prior filters where available |

**H. Screen states**
- Loading: header skeleton, card skeletons, section skeletons.
- Loaded: all sections.
- Empty: no exam types shows guidance to edit; no attempts shows a submit action.
- Archived: banner and read-only edit/archive replaced by restore.
- Not found: 404.
- Error: section error with retry; the header remains.
- Forbidden: 403 for out-of-scope students (Phase 2).

**I. Responsive**
- Desktop: 4 summary cards; sections full width; grid scrolls only if needed.
- Tablet: 2 summary cards per row; window summary stacked; grid scrolls.
- Mobile: 1 card per row; actions stack; timeline event action moves below text; attempt
  grid scrolls with the subject column sticky; month track scrolls.

**J. Accessibility**
- The profile heading is the only `h1`; category sections use `h2`.
- The attempt grid region has an accessible name and keyboard scrolling.
- Month cells expose month, year and count in their accessible name.
- Status is never conveyed by colour alone.
- The edit dialog restores focus to the Edit button.

**K. Acceptance criteria**
- AC-S005-01: Every assigned category has a section; a removed category with history is
  shown and labelled "Not currently assigned".
- AC-S005-02: Progress equals the verified-pass count over the catalogue count.
- AC-S005-03: The worked window example matches AC-R008-01.
- AC-S005-04: Staff cannot edit or archive; the actions are absent and the actions return
  403.
- AC-S005-05: Selecting a cell opens only an authorized attempt.
- AC-S005-06: An archived student's history remains readable.


### SCR-006 — Submit result

**A. Screen identity**
- Route: `/results/new`.
- Purpose: record one exam attempt and attach its official Result Slip.
- Related requirements: REQ-003, REQ-005, REQ-015, REQ-040.
- Allowed roles: Administrator, Staff.
- Required permissions: `attempts.create`.
- Entry points: sidebar, dashboard empty state, student profile empty state.
- Exit points: student profile on success; students list or previous page on cancel.
- Parent layout: `(app)`.

**B. Page layout**
1. Breadcrumb: Students / Submit result (or Dashboard / Submit result).
2. Page header: "Submit an exam result", explanation that every attempt must be recorded.
3. Two-column desktop layout: form 2/3 (max 760px), guidance 1/3.
4. Form sections: Exam details; Official outcome; Result Slip; Notes.
5. Guidance: attempt numbering, duplicate rule, slip requirements, MER caveat.
6. Actions: "Submit for verification" and "Cancel" (sticky footer on mobile).

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-004 Breadcrumbs | top | path | navigate | always | compact |
| CMP-003 PageHeader | top | title, description | none | always | same |
| CMP-068 StudentPicker | section 1 | active students | select, search | always | full width |
| CMP-042 Select | section 1 | category, subject | select | always | full width |
| CMP-041 Input | section 1 | exam date, attempt | native date/number | always | full width |
| CMP-042 Select | section 2 | result | select | always | full width |
| CMP-041 Input | section 2 | score | numeric | always | full width |
| CMP-048 FileDropZone | section 3 | slip file | select, upload, remove | always | full width |
| CMP-043 Textarea | section 4 | note | text | always | full width |
| CMP-045 Button | footer | submit, cancel | ACT-007, ACT-030 | always | full width |
| CMP-047 ErrorSummary | above form | errors | announced | on failure | same |
| Guidance panel | side | static help | none | desktop and tablet | below form on mobile |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Student options | list | active students, bounded | name plus number | empty state when none | A, S |
| Category options | list | student's exam types | category code | notice when none | A, S |
| Subject options | list | catalogue for category | `code name` | loading until category chosen | A, S |
| Suggested attempt | integer | highest existing plus one | `1` | `1` | A, S |
| Allowed file types | static | policy | `PDF, PNG, JPEG, WebP, GIF` | always | A, S |
| Slip status | enum | local upload | empty, uploading, uploaded, error | empty | A, S |

**E. Table specification:** none.

**F. Form specification:** FORM-004. Fields and rules are listed in section 6.12. The
student picker loads a bounded list of active students (assumed maximum 1,000) with
number, name and exam types. Selecting a student resets category, subject and attempt.
The slip must be finalised before submit is enabled; upload uses ACT-008.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-007 | Submit for verification | Validates, finalises the slip, inserts the attempt, redirects |
| ACT-008 | Select or replace file | Requests a signed upload URL and uploads to quarantine |
| ACT-031 | Remove file | Clears the selection before submit |
| ACT-030 | Cancel | Returns to the previous safe page without creating anything |

**H. Screen states**
- Initial: student picker empty, category disabled until a student is chosen.
- No students: empty panel; administrator sees "Create student", staff sees guidance.
- No exam types: notice with an edit link for administrators and a contact message for
  staff; submit disabled.
- Uploading: progress state; submit disabled.
- Upload error: error beside the dropzone with retry; submit disabled.
- Validation error: inline messages, summary, focus to the first invalid field.
- Duplicate: field-level conflict on category, subject and attempt.
- Submitting: all controls disabled; "Submitting...".
- Success: redirect to SCR-005 with a success toast.
- Server error: generic error with request ID; uploaded file retained for retry if still
  valid and unexpired.
- Forbidden: 403 for students.

**I. Responsive**
- Desktop: two columns, guidance at the side.
- Tablet: form full width, guidance below.
- Mobile: single column; sections separated by 24px; sticky bottom bar with submit and
  cancel; the dropzone remains reachable without horizontal scroll.

**J. Accessibility**
- The student picker is a combobox with keyboard support, a visible label and a result
  count announced politely.
- The dependent subject select announces when its options change.
- File input errors are linked to the dropzone with `aria-describedby` and announced.
- The score field states "optional" in its label and helper text.
- The submit button's loading label is specific: "Submitting result...".

**K. Acceptance criteria**
- AC-S006-01: A complete form with a valid slip creates an awaiting record.
- AC-S006-02: A duplicate combination is rejected before or at submit with a clear message.
- AC-S006-03: A future exam date is rejected on the server.
- AC-S006-04: A missing or invalid slip prevents submission.
- AC-S006-05: The suggested attempt number matches the rule and remains editable.
- AC-S006-06: Staff with no assigned exam type cannot submit.

### SCR-007 — Verification queue

**A. Screen identity**
- Route: `/verification`.
- Purpose: list submissions that need a decision and keep the backlog visible.
- Related requirements: REQ-012, REQ-023.
- Allowed roles: Administrator, Staff.
- Required permissions: `attempts.verify`.
- Entry points: sidebar, dashboard preview, breadcrumb.
- Exit points: verification detail, student profile.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Verification queue", description of the three checks.
2. Status tabs with counts: Awaiting verification (default), Returned, Verified, All.
3. Toolbar: search by student, category filter, age filter (any, older than 3 days,
   older than 7 days), clear.
4. Result count and table.
5. Pagination.
6. Footer note: "Oldest submissions are shown first."

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, description | none | always | same |
| CMP-008 Tabs | below header | status counts | switch tab | always | scrollable |
| CMP-009 CountBadge | tabs | per-status count | none | when greater than zero | same |
| CMP-012 SearchInput | toolbar | student query | debounce | always | full width |
| CMP-013 FilterSelect | toolbar | category, age | change | always | sheet on mobile |
| CMP-045 Button | toolbar | clear | ACT-027 | when a filter is active | full width |
| CMP-010 DataTable | content | queue rows | open | always | cards |
| CMP-016 StatusBadge | table | status | none | always | same |
| CMP-017 ResultBadge | table | result | none | always | same |
| CMP-015 Pagination | bottom | page | navigate | when needed | compact |
| CMP-018 EmptyState | content | contextual | switch tab or clear | when empty | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Status counts | integer | aggregate | `Awaiting 12` | `0` | A, S |
| Submitted | date-time | `submitted_at` | `dd MMM yyyy` | never | A, S |
| Age | integer | computed | `3 days` | `Today` | A, S |
| Student | string | student record | name and number | never | A, S |
| Category | string | attempt | category code | never | A, S |
| Subject | string | catalogue | code and name | never | A, S |
| Exam date | date | `exam_date` | `dd MMM yyyy` | never | A, S |
| Attempt | integer | `attempt_no` | `2` | never | A, S |
| Result | enum | `result` | badge plus score | never | A, S |
| Slip | boolean | current slip | "View" or "Missing" | never | A, S |
| Reviewer | string | reviewer | text | `-` | A, S |

**E. Table specification**
- Awaiting columns: Submitted, Age, Student, Category and subject, Exam date, Attempt,
  Result, Slip, Action.
- Returned columns: Returned date, Student, Category and subject, Exam date, Attempt,
  Reason, Action (`Open`).
- Verified columns: Verified date, Student, Category and subject, Result, Reviewer, Action.
- Default sort: `submitted_at` ascending for awaiting and returned; `reviewed_at`
  descending for verified. Sorting controls are not exposed.
- Filters: tab, student search, category, age. Pagination 25.
- Row action: `Review` opens SCR-008; the student name links to SCR-005.
- Loading: skeleton rows. Empty: tab-specific message. Error: retry panel.

**F. Form specification:** none; filters update the URL.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-032 | Review | Opens SCR-008 for the record |
| ACT-003 | Filter or tab change | New page of results; URL updated |
| ACT-027 | Clear filters | Restores the default tab and no filters |
| ACT-025 | Student name | Opens SCR-005 |

**H. Screen states**
- Initial: awaiting tab, oldest first.
- Loading: skeletons.
- Empty awaiting: "Nothing is waiting for verification." with a link to records.
- Empty returned: "No submissions are waiting for correction."
- Empty verified: "No results have been verified yet."
- Filtered empty: "No records match these filters." plus clear.
- Error: retry.
- Forbidden: 403 for students.

**I. Responsive**
- Desktop: full table.
- Tablet: table scrolls; tabs remain visible.
- Mobile: tabs scroll horizontally; rows become cards with student, subject, exam date,
  result, status and a full-width Review action; the slip indicator remains visible.

**J. Accessibility**
- Tabs use `role="tablist"`, arrow-key navigation and `aria-selected`.
- Counts are announced as part of the tab label, not as a separate unlabelled number.
- Age is text, not only a colour.
- The table has a caption that names the active tab.

**K. Acceptance criteria**
- AC-S007-01: New submissions appear in the awaiting tab on refresh.
- AC-S007-02: Verified records never appear in the awaiting tab.
- AC-S007-03: Filters and tabs combine and persist in the URL.
- AC-S007-04: The oldest awaiting record is first.
- AC-S007-05: A card view exposes the same fields as the table.


### SCR-008 — Verification detail

**A. Screen identity**
- Route: `/verification/[attemptId]`.
- Purpose: review the slip, record the three checks and decide the result.
- Related requirements: REQ-004, REQ-005, REQ-025, REQ-027, REQ-032.
- Allowed roles: Administrator, Staff.
- Required permissions: `attempts.verify`; correction requires `attempts.correct`.
- Entry points: queue, records explorer, student profile attempt, notification.
- Exit points: back to queue, student profile, correction dialog, signed slip URL.
- Parent layout: `(app)`.

**B. Page layout**
1. Breadcrumb: Dashboard / Verification / <student number> · Attempt <attempt number> (DC-017).
2. Header: h1 "Review result", subline with student link, category, subject, exam date
   and attempt; status badge; back link.
3. Two-column body: left 2/3 contains the slip viewer, submission metadata, revision
   history and record activity; right 1/3 contains the sticky decision panel.
4. Decision panel: status, three checks, note, approve and return actions, or the
   returned/verified state summary.
5. Mobile: decision panel moves above the slip viewer after the metadata summary; the
   approve action is in a sticky footer only when it is available.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-004 Breadcrumbs | top | path | navigate | always | compact |
| CMP-003 PageHeader | top | attempt identity | none | always | same |
| CMP-016 StatusBadge | header | status | none | always | same |
| CMP-060 SlipViewer | left | current slip | open, reload | always | full width |
| CMP-026 DataDefinitionList | left | submission metadata | none | always | two-column then stacked |
| CMP-062 RevisionList | left | revisions | open previous slip | when revisions exist | same |
| CMP-070 AuditEventRow | left | record activity | expand | always | same |
| CMP-064 ReviewDecisionPanel | right | checks, note, actions | ACT-009, ACT-010 | when awaiting | sticky, then inline |
| CMP-061 CheckList | right | three checks | toggle | when awaiting | same |
| CMP-045 Button | right | approve, return, edit, reopen | actions | by status and role | full width |
| CMP-045 Button (link variant) | right | open student | navigate | always | full width |
| CMP-050 Dialog | overlay | correction form | submit | returned and authorized | sheet |
| CMP-019 ErrorState | left | slip error | reload | on error | same |
| CMP-020 Skeleton | left | slip loading | none | while loading | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Student | string | student record | link with number | never | A, S |
| Category | string | attempt | code and name | never | A, S |
| Subject | string | catalogue | code and name | never | A, S |
| Exam date | date | `exam_date` | `dd MMM yyyy` | never | A, S |
| Attempt | integer | `attempt_no` | `Attempt 2` | never | A, S |
| Result and score | enum, numeric | attempt | `Pass · 82%` | score hidden if null | A, S |
| Submitted by and at | string, date-time | attempt | `Name · dd MMM yyyy HH:mm` | `Not recorded` for legacy | A, S |
| Slip filename | string | current slip | sanitised name | `Missing` | A, S |
| Slip type and size | string, integer | current slip | `PDF · 1.2 MB` | `-` | A, S |
| Checks | boolean[3] | attempt snapshot | three labelled lines | `Not recorded` | A, S |
| Review note | string | `review_note` | text | `No note` | A, S |
| Reviewer | string | reviewer | text | `Not reviewed` | A, S |
| Reviewed at | date-time | `reviewed_at` | `dd MMM yyyy HH:mm` | `-` | A, S |
| Revision count | integer | revisions | `2 revisions` | `No revisions` | A, S |
| Version | integer | attempt | internal only | never shown | internal |

**E. Table specification:** no primary table. The revision list is an ordered list with,
for each revision: revision number, archived timestamp, previous status, previous result
and score, previous slip link, and the reason or student note. The activity list shows
the last 10 audit events for the attempt with time, actor and action. Neither list is
paginated beyond 10; the global audit log is used for full history.

**F. Form specification:** FORM-005 (decision) and FORM-006 (correction dialog). Approve
requires a slip and all three checks. Return requires a non-empty reason. Reopen requires
an administrator role and a reason.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-009 | Approve result and document | Conditional update to Verified; audit; queue refresh |
| ACT-010 | Return for correction | Status Returned with reason; notification; audit |
| ACT-011 | Reopen verified result | Admin-only; status Awaiting with revision; audit |
| ACT-012 | Edit and resubmit | Opens FORM-006; returns the record to awaiting |
| ACT-016 | View slip | Signs a 60-second URL and loads the viewer |
| ACT-034 | Open previous slip | Signs a 60-second URL for the archived object |
| ACT-033 | Reload after conflict | Refetches the record and latest version |
| ACT-025 | Open student profile | Opens SCR-005 |
| ACT-041 | Delete submission | Admin only; opens confirmation with a required reason. Moves the record to SCR-023 and writes audit. |

**H. Screen states**
- Loading: header skeleton, viewer skeleton, panel placeholder.
- Awaiting: checks enabled, approve disabled until valid, return enabled.
- Returned: reason, correction note and Edit and resubmit for staff; decision controls
  hidden.
- Verified: reviewer, time, checks snapshot and Reopen for administrators; decision
  controls hidden.
- Missing slip: warning in the viewer; approve disabled; guidance to return for correction.
- Slip load error: CMP-019 with reload; decisions remain unavailable until a slip loads.
- Stale version: banner explains another user changed the record; the decision controls
  are disabled until reload.
- Submitting: controls disabled with a specific label.
- Success: the new status is reflected and announced.
- Not found: 404. Forbidden: 403.

**I. Responsive**
- Desktop: 2/3 viewer, 1/3 sticky panel.
- Tablet: viewer full width; panel below with a two-column check layout.
- Mobile: metadata summary first, then decision panel, then viewer; buttons full width;
  the viewer respects the viewport and never overflows.

**J. Accessibility**
- The checklist is a fieldset with a legend; each item is a native checkbox with a
  visible label.
- Approve is a real button with `aria-disabled` and a reason when blocked, not only a
  visual style.
- The slip iframe has a title that includes the student number and "Result Slip".
- Status changes are announced in a polite live region.
- The stale-version banner uses `role="alert"` and contains a reload button.

**K. Acceptance criteria**
- AC-S008-01: Approve is impossible without a slip and all three checks, on the client and
  the server.
- AC-S008-02: Return without a reason is rejected.
- AC-S008-03: A concurrent decision produces one success and one stale-version message.
- AC-S008-04: A verified record cannot be approved or returned again.
- AC-S008-05: Only an administrator can reopen.
- AC-S008-06: The slip is served only through a short-lived signed URL.

### SCR-009 — Records

**A. Screen identity**
- Route: `/records`.
- Purpose: find an attempt by filters without choosing a student first.
- Related requirements: REQ-031, REQ-021.
- Allowed roles: Administrator, Staff.
- Required permissions: authenticated staff or administrator.
- Entry points: sidebar, dashboard, breadcrumb.
- Exit points: verification detail, student profile, attempt dialog.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Records", description of the filterable attempt register.
2. Filter bar: search, category, subject, status, result, date from, date to, clear.
3. Result count.
4. Table or card list.
5. Pagination.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title | none | always | same |
| CMP-012 SearchInput | filter bar | student query | debounce | always | full width |
| CMP-013 FilterSelect | filter bar | category, subject, status, result | change | always | sheet |
| CMP-041 Input | filter bar | date from, date to | native date | always | full width |
| CMP-045 Button | filter bar | clear | ACT-027 | when active | full width |
| CMP-010 DataTable | content | attempt rows | sort, open | always | cards |
| CMP-016 StatusBadge | table | status | none | always | same |
| CMP-017 ResultBadge | table | result | none | always | same |
| CMP-063 AttemptDetailDialog | overlay | attempt and slip | view | on selection | sheet |
| CMP-015 Pagination | bottom | page | navigate | when needed | compact |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Exam date | date | `exam_date` | `dd MMM yyyy` | never | A, S |
| Student | string | student record | name plus number | never | A, S |
| Category | string | attempt | code | never | A, S |
| Subject | string | catalogue | code and name | never | A, S |
| Attempt | integer | `attempt_no` | `2` | never | A, S |
| Result | enum | `result` | badge | never | A, S |
| Score | numeric | `score` | `82%` | `-` | A, S |
| Status | enum | `status` | badge | never | A, S |
| Reviewer | string | reviewer | text | `-` | A, S |
| Slip | boolean | current slip | `View` / `Missing` | never | A, S |

**E. Table specification**
- Columns: Exam date, Student, Category, Subject, Attempt, Result, Status, Reviewer,
  Slip, Actions.
- Sorting whitelist: `exam_date`, `student`, `created_at`; default `exam_date`
  descending then `created_at` descending.
- Filters: query (student name or number), category, subject (dependent on category),
  status, result, date from, date to. Date range is inclusive.
- Pagination: 50 rows.
- Row action: `Details` opens CMP-063; for an awaiting record, the dialog includes a
  `Review` link to SCR-008 for staff.
- Loading: skeletons; empty: no records vs no matches; error: retry.

**F. Form specification:** the filter bar is a GET form. Invalid date ranges show an
inline error and do not query. It never mutates data.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-003 | Filter change | New results; URL updated |
| ACT-027 | Clear filters | Defaults restored |
| ACT-024 | Details | Opens CMP-063 |
| ACT-025 | Student link | Opens SCR-005 |

**H. Screen states**
- Initial: latest 50 attempts.
- Loading: skeletons.
- Empty: no attempts exist, with a submit action; or no matches with clear.
- Error: retry.
- Forbidden: 403 for students.

**I. Responsive**
- Desktop: full table.
- Tablet: horizontal scroll.
- Mobile: cards with exam date, student, subject, attempt, result, status and a full-width
  Details action.

**J. Accessibility**
- Date inputs have visible labels and format hints (`YYYY-MM-DD`).
- The subject filter is enabled only after a category is chosen and announces the change.
- The table has a caption and sortable headers.

**K. Acceptance criteria**
- AC-S009-01: Filters combine and persist in the URL.
- AC-S009-02: The date range is inclusive and validated.
- AC-S009-03: Sorting is limited to the whitelist.
- AC-S009-04: A record outside the user's scope cannot be opened by id.

### SCR-010 — Reports

**A. Screen identity**
- Route: `/reports`.
- Purpose: produce the monthly export and review deadline compliance.
- Related requirements: REQ-011, REQ-022, REQ-036.
- Allowed roles: Administrator, Staff.
- Required permissions: `reports.export`.
- Entry points: sidebar, dashboard export and watchlist links.
- Exit points: CSV download, student profile.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Reports", description of the two report types.
2. CMP-067 ReportTabs: Monthly report (default), Deadline compliance.
3. Monthly tab: month input, clear, summary cards (attempts, students, verified passes,
   awaiting), preview table, download button.
4. Compliance tab: category filter, state filter, as-of date note, table, download button.
5. Footer note: exports are audited.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title | none | always | same |
| CMP-067 ReportTabs | below header | tab state | switch | always | scrollable |
| CMP-014 MonthInput | monthly tab | month | change | monthly | full width |
| CMP-045 Button | monthly tab | clear, download | ACT-014 | always | full width |
| CMP-021 KpiCard | monthly tab | four counts | none | monthly | 2/1 columns |
| CMP-010 DataTable | monthly tab | preview rows | open | monthly | cards |
| CMP-013 FilterSelect | compliance tab | category, state | change | compliance | full width |
| CMP-045 Button | compliance tab | download | ACT-015 | compliance | full width |
| CMP-010 DataTable | compliance tab | student rows | open | compliance | cards |
| CMP-025 DeadlineIndicator | compliance tab | state | none | compliance | same |
| CMP-015 Pagination | both tabs | page | navigate | when needed | compact |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Month | string | URL | `YYYY-MM` | all months | A, S |
| Attempts in month | integer | query | `1,284` | `0` | A, S |
| Students in month | integer | distinct | `318` | `0` | A, S |
| Verified passes | integer | query | `240` | `0` | A, S |
| Awaiting | integer | query | `12` | `0` | A, S |
| Compliance state | enum | computed | badge and text | never | A, S |
| First exam | date | computed | `dd MMM yyyy` | `Not started` | A, S |
| Deadline | date | computed | `dd MMM yyyy` | `Rule pending` for MER | A, S |
| Days remaining | integer | computed | `42 days` | `-` | A, S |
| In-window progress | ratio | computed | `3 / 13` | `0 / 13` | A, S |

**E. Table specification**

*Monthly preview*
- Columns: Exam date, Student, Category, Subject, Attempt, Result, Score, Status.
- Sort: `exam_date` ascending then `student_number` ascending (same as the CSV).
- Pagination 25; the export always contains the full scope.
- Empty: "No attempts were recorded in this month. The export will contain headers only."

*Compliance*
- Columns: Student, Category, First exam, Deadline, Days remaining, In-window progress,
  State, Action.
- Sort: state severity (overdue, due 30, due 90, in progress, not started, completed),
  then deadline ascending.
- Filters: category (all or one), state (default "At risk" = overdue, due 30, due 90).
- Pagination 50. MER is excluded from deadline classification and shown in a separate
  note; if a category filter selects MER, the table explains that no deadline rule exists.
- Action: `Open profile` opens SCR-005.

**F. Form specification:** filters are GET parameters. No mutation occurs until the
download action is used, which is a route handler request.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-014 | Download monthly report | Streams the monthly CSV |
| ACT-015 | Download compliance report | Streams the compliance CSV |
| ACT-003 | Change month, category or state | Recalculates the preview; URL updated |
| ACT-025 | Open profile | Opens SCR-005 |

**H. Screen states**
- Initial: monthly tab, current month selected? No - no month selected means all months;
  the input is empty.
- Loading: preview skeletons.
- Empty: monthly headers-only note; compliance "No students are at risk".
- Error: retry.
- Exporting: button disabled with "Preparing export..."; success toast after the response
  starts.
- Forbidden: 403 for students.

**I. Responsive**
- Desktop: full preview; compliance table full width.
- Tablet: tables scroll; summary cards 2 per row.
- Mobile: cards; download full width; tabs scroll.

**J. Accessibility**
- Tabs use the tab pattern with `aria-selected` and arrow keys.
- The preview table is labelled as a preview and states that the export contains all rows.
- The export button reports progress and completion; a download that fails is announced as
  an error.
- Compliance state uses text plus icon.

**K. Acceptance criteria**
- AC-S010-01: The monthly preview and CSV contain the same rows for the same filter.
- AC-S010-02: The compliance classification matches the boundary cases.
- AC-S010-03: Exports are audited and authorization is enforced in the route handler.
- AC-S010-04: MER is never assigned a deadline.
- AC-S010-05: An empty month still produces a valid CSV with headers.


### SCR-011 — Catalogue

**A. Screen identity**
- Route: `/catalogue`.
- Purpose: browse the approved exam categories and subjects.
- Related requirements: REQ-002, REQ-035.
- Allowed roles: Administrator, Staff, Student (Phase 2).
- Required permissions: authenticated.
- Entry points: sidebar, profile link, breadcrumb.
- Exit points: none; read-only.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Exam catalogue", source and version sentence.
2. Category tabs with subject counts (ATPL(A) 13, CPL(A) 13, IR(A) 7, PPL(A) 9, MER 1).
3. Selected category panel: heading, count, subject table.
4. MER panel includes duration 60 minutes and the explicit note that question count and
   pass requirement are not published.
5. Footer: "Catalogue changes require a reviewed seed migration."

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, version | none | always | same |
| CMP-008 Tabs | below header | categories and counts | switch | always | scrollable |
| CMP-074 CatalogueCategorySection | content | subjects | none | selected category | same |
| CMP-010 DataTable | section | code, name | none | always | table |
| CMP-024 CategoryBadge | section heading | category | none | always | same |
| CMP-018 EmptyState | section | misconfigured catalogue | none | if empty | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Category code | string | `exam_categories` | `ATPL(A)` | never | all |
| Subject count | integer | aggregate | `13 papers` | `0` | all |
| Subject code | string | `subjects.code` | mono | never | all |
| Subject name | string | `subjects.name` | text | never | all |
| Source version | string | `system_settings` | `ASPEQ R08, November 2024` | `Not recorded` | all |
| MER duration | string | catalogue note | `60 minutes` | hidden for other categories | all |
| MER pass requirement | string | catalogue note | `Not published` | hidden for other categories | all |

**E. Table specification**
- Columns: Code, Subject. No sorting, filtering or pagination (maximum 13 rows).
- Caption: "<category> subjects".
- Empty: configuration error message; no edit action.

**F. Form specification:** none.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-003 | Category tab | Shows the selected category; URL updated |

**H. Screen states**
- Loading: tab and table skeletons.
- Loaded: selected category.
- Empty: "The catalogue has not been seeded" with an administrator instruction.
- Error: retry.

**I. Responsive**
- Desktop: tabs in one row; full table.
- Tablet: tabs scroll; table full width.
- Mobile: tabs scroll horizontally; table becomes a two-line list per subject (code then
  name); MER note stacks.

**J. Accessibility**
- Tabs follow the tab pattern; the selected panel is labelled by the tab.
- The subject code uses a monospace style but remains readable text.
- The MER caveat is a paragraph, not a tooltip.

**K. Acceptance criteria**
- AC-S011-01: All five categories and the exact subject counts are shown.
- AC-S011-02: The source version is visible.
- AC-S011-03: No edit control exists for any role.
- AC-S011-04: MER displays its caveat and no deadline.

### SCR-012 — Exam links

**A. Screen identity**
- Route: `/links`.
- Purpose: open the official external exam portals safely.
- Related requirements: REQ-013.
- Allowed roles: Administrator, Staff, Student (Phase 2).
- Required permissions: authenticated.
- Entry points: sidebar, breadcrumb.
- Exit points: external portals in a new tab.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Exam links", description of the two portals.
2. Two cards side by side: ASPEQ candidate portal and CAAT EMPIC.
3. Staff and administrator only: a "Student portal sign-in" card with an "Open student sign-in" button to `/sign-in?student=1` and a "Copy link" button for the absolute URL. Students do not see this card.
4. Safety notice: TIF never stores ASPEQ or EMPIC passwords; links open separate accounts.
5. Reference note: official candidate guides, linked with `rel="noopener noreferrer"`.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title | none | always | same |
| CMP-073 ExternalLinkCard | grid | portal name, host, description | open | always | one column on mobile |
| CMP-045 Button | card | "Open ASPEQ" / "Open CAAT EMPIC" | ACT-023 | always | full width |
| Student sign-in card | grid | student portal description | open, copy | staff and admin only | full width on mobile |
| Copy link button | card | absolute `/sign-in?student=1` URL | writes the clipboard, announces | staff and admin only | full width |
| Notice banner | below cards | no-password policy | none | always | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Portal name | string | constant | `ASPEQ`, `CAAT EMPIC` | never | all |
| Host | string | constant | `caat.aspeqexams.com`, `service.caat.or.th` | never | all |
| Description | string | constant | one sentence | never | all |
| Safety note | string | constant | one paragraph | never | all |

**E. Table specification:** none.

**F. Form specification:** none.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-023 | Open portal | Opens the host in a new tab with noopener noreferrer |
| ACT-037 | Student portal card | Opens `/sign-in?student=1`; the copy control writes the absolute URL and announces "Copied" |

**H. Screen states:** static content; only the shared loading and error boundaries apply.

**I. Responsive**
- Desktop: two external cards side by side; the student card sits below them (or in a third column on wide screens).
- Tablet: two cards per row.
- Mobile: one card per row; buttons full width.

**J. Accessibility**
- Each external link states that it opens a new tab in its accessible name or adjacent text.
- The host is shown as text so the destination is clear before activation.
- The copy control has an accessible name and an ARIA live confirmation.
- No credential field exists on the page.

**K. Acceptance criteria**
- AC-S012-01: Both external links target the correct hosts.
- AC-S012-02: External links use `rel="noopener noreferrer"` and a new tab.
- AC-S012-03: No password is requested or stored.
- AC-S012-04: Staff and administrators see the student sign-in card; students do not.
- AC-S012-05: The student sign-in button opens `/sign-in?student=1` and the copy control copies the same URL.

### SCR-013 — Notifications

**A. Screen identity**
- Route: `/notifications`.
- Purpose: show return notices and account notices to the right audience.
- Related requirements: REQ-016, REQ-033, REQ-043.
- Allowed roles: Administrator, Staff, Student (Phase 2).
- Required permissions: own notifications; staff and administrators also see the student
  outbox.
- Entry points: header bell, sidebar, breadcrumb.
- Exit points: related attempt or student profile.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Notifications", unread count for the current user.
2. Tabs: My notifications (default) and Student notices (A, S only).
3. Filter: all, unread.
4. Notification list; each item shows type, subject, excerpt, timestamp and the related
   link when authorized.
5. Pagination 25.
6. Footer: "Email delivery is not configured. Notices are shown in the application only."

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, unread count | none | always | same |
| CMP-008 Tabs | below header | own, outbox | switch | outbox A, S only | scrollable |
| CMP-009 CountBadge | header and tabs | unread count | none | when greater than zero | same |
| CMP-013 FilterSelect | toolbar | all, unread | change | always | full width |
| CMP-071 NotificationItem | list | notification | mark read, open link | always | same |
| CMP-045 Button | item | "Mark as read" | ACT-022 | own unread only | full width on mobile |
| CMP-015 Pagination | bottom | page | navigate | when needed | compact |
| CMP-018 EmptyState | list | no notifications | none | when empty | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Type | enum | `notifications.type` | label plus icon | never | owner |
| Subject | string | `subject` | text | `Notification` | owner |
| Message | string | `body` | two-line excerpt, full text on detail | `-` | owner |
| Student | string | student record | name and number | `-` | A, S for outbox |
| Related attempt | link | attempt id | "Open result" | hidden if not authorized | owner or staff |
| Created | date-time | `created_at` | `dd MMM yyyy HH:mm` | never | owner |
| Read state | boolean | `read_at` | badge | `Unread` | owner |
| Delivery | enum | `status`, `email_status` | `In-app only`, `Email not configured` | never | A, S |

**E. Table specification:** none; the list is an ordered list of CMP-071 items. Empty states
are tab-specific.

**F. Form specification:** none.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-022 | Mark as read | Sets `read_at` for the current user; audit optional |
| ACT-024 | Open result | Opens SCR-008 when authorized |
| ACT-025 | Open student | Opens SCR-005 |
| ACT-003 | Filter change | Updates the list; URL updated |

**H. Screen states**
- Initial: all own notifications, newest first.
- Unread filter: only unread.
- Empty: "You have no notifications." or "No student notices have been created."
- Outbox: read-only; no mark-read action.
- Error: retry.
- Forbidden: student requesting the outbox is denied.

**I. Responsive**
- Desktop: list with actions on the right.
- Tablet: same, narrower.
- Mobile: stacked card; action full width; tabs scroll.

**J. Accessibility**
- The unread count is part of the heading and tab label.
- Notification items are list items with a heading and a time element.
- Marking read announces the new state and updates the count.
- Links state their destination.

**K. Acceptance criteria**
- AC-S013-01: A return creates exactly one student notice.
- AC-S013-02: The unread count matches the own-notification list.
- AC-S013-03: A user cannot read another user's notification by id.
- AC-S013-04: The UI never claims an email was sent.

### SCR-014 — Account management

**A. Screen identity**
- Route: `/settings/accounts`.
- Purpose: provision and control staff and administrator access.
- Related requirements: REQ-024, REQ-034, REQ-039.
- Allowed roles: Administrator only.
- Required permissions: `accounts.manage`.
- Entry points: sidebar admin section, breadcrumb.
- Exit points: create dialog, reset dialog, deactivate confirmation.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Accounts", description, "Create account" button.
2. Summary strip: active accounts, administrators, disabled accounts.
3. Toolbar: search, role filter, status filter.
4. Table or card list.
5. Pagination 25.
6. Invariant note: "At least one active administrator must remain."

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title, action | none | always | action full width |
| CMP-021 KpiCard | summary | three counts | none | always | 3/1 columns |
| CMP-012 SearchInput | toolbar | query | debounce | always | full width |
| CMP-013 FilterSelect | toolbar | role, status | change | always | sheet |
| CMP-045 Button | toolbar and rows | create, reset, deactivate | ACT-017, ACT-019, ACT-020 | A only | full width |
| CMP-010 DataTable | content | account rows | action menu | always | cards |
| CMP-016 StatusBadge | table | active, disabled | none | always | same |
| CMP-066 AccountFormDialog | dialog | create fields | submit | create | sheet |
| CMP-050 Dialog | dialog | reset password | submit | reset | sheet |
| CMP-051 ConfirmDialog | dialog | deactivate | confirm | deactivate | sheet |
| CMP-015 Pagination | bottom | page | navigate | when needed | compact |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Name | string | `users.name` | text | never | A |
| Email | string | `users.email` | text | never | A |
| Role | enum | `users.role` | badge | never | A |
| Status | boolean | `users.is_active` | badge | never | A |
| Linked student | string | student record | name and number | `-` | A |
| Last login | date-time | `last_login_at` | `dd MMM yyyy HH:mm` | `Never` | A |
| Created | date-time | `created_at` | `dd MMM yyyy` | never | A |
| Active accounts | integer | aggregate | `6` | `0` | A |
| Administrators | integer | aggregate | `1` | `0` | A |
| Disabled | integer | aggregate | `0` | `0` | A |

**E. Table specification**
- Columns: Name and email, Role, Status, Linked student, Last login, Actions.
- Sorting whitelist: `name`, `email`, `role`, `created_at`; default `name` ascending.
- Filters: search, role, status. Pagination 25.
- Row actions: change role, reset password, deactivate or reactivate. The current account
  and the last active administrator have those actions disabled with an explanation.
- Empty: "No accounts match these filters."

**F. Form specification:** FORM-008 (create, CMP-066) and FORM-010 (reset, CMP-050).
Role change uses a small dialog with a role select and a mandatory confirmation.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-017 | Create account | Creates an active account with a forced password change |
| ACT-018 | Change role (not shown for Student accounts) | Updates a Staff or Administrator role with an invariant check |
| ACT-019 | Deactivate or reactivate | Updates `is_active`; signs the target out on the next request |
| ACT-020 | Reset password | Sets a new temporary password and forces a change |
| ACT-038 | Generate password | Fills the temporary password field and reveals it |
| ACT-039 | Copy issued password | Copies the temporary password shown after creation or reset |

**H. Screen states**
- Loaded: list and counts.
- Empty: no accounts (should not happen; the owner account exists).
- Validation error in a dialog: inline and announced.
- Invariant rejection: inline message on the row or dialog.
- Success: list refresh and toast; no password is shown after the dialog closes.
- Forbidden: 403 for staff.

**I. Responsive**
- Desktop: full table with a row action menu.
- Tablet: table scrolls.
- Mobile: cards with role, status, last login and a clearly labelled action menu.

**J. Accessibility**
- Password fields use `autocomplete="new-password"` and a show/hide control.
- Invariant messages name the rule in plain language.
- Destructive actions require confirmation and the confirmation names the account.
- The current account row explains why self-deactivation is unavailable.

**K. Acceptance criteria**
- AC-S014-01: An administrator can create, reset and deactivate another account.
- AC-S014-02: Self-deactivation and last-admin removal are blocked.
- AC-S014-03: A new or reset account must change its password.
- AC-S014-04: Staff cannot open the page or call the actions.
- AC-S014-05: No password is displayed after a dialog closes.

### SCR-015 — Audit log

**A. Screen identity**
- Route: `/audit`.
- Purpose: investigate who changed what, when and why.
- Related requirements: REQ-020, REQ-026.
- Allowed roles: Administrator only.
- Required permissions: `audit.read`.
- Entry points: sidebar admin section, breadcrumb.
- Exit points: entity link (student or attempt) and detail sheet.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Audit log", description of append-only retention.
2. Filter bar: actor search, action, entity type, date from, date to.
3. Table with the newest event first.
4. Detail sheet with before and after values.
5. Pagination 50.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title | none | always | same |
| CMP-012 SearchInput | filter bar | actor or summary | debounce | always | full width |
| CMP-013 FilterSelect | filter bar | action, entity type | change | always | sheet |
| CMP-041 Input | filter bar | date from, date to | native | always | full width |
| CMP-045 Button | filter bar | clear | ACT-027 | when active | full width |
| CMP-010 DataTable | content | audit rows | open detail | always | cards |
| CMP-070 AuditEventRow | table | event | open | always | same |
| CMP-075 AuditDetailSheet | sheet | before/after | close | on selection | full sheet |
| CMP-015 Pagination | bottom | page | navigate | when needed | compact |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Time | date-time | `created_at` | `dd MMM yyyy HH:mm:ss` | never | A |
| Actor | string | `actor_email` snapshot | text | `System` | A |
| Role | string | `actor_role` snapshot | text | `-` | A |
| Action | string | `action` | label | never | A |
| Entity | string | `entity_type`, `entity_id` | type plus id | `-` | A |
| Summary | string | `summary` | one line | `-` | A |
| Request ID | string | `request_id` | mono | `-` | A |
| Before | JSON | `before` | key/value list | `No previous value` | A |
| After | JSON | `after` | key/value list | `No new value` | A |

**E. Table specification**
- Columns: Time, Actor, Action, Entity, Summary, Request ID.
- Default sort: `created_at` descending. Sort whitelist: `created_at` only.
- Filters: actor search, action, entity type, date range (inclusive). Pagination 50.
- Row action: open the detail sheet; entity ids are not links to pages unless the viewer
  has access, in which case a secondary link is shown.
- Empty: "No audit events match these filters."

**F. Form specification:** filters only.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-035 | Open event | Shows the before and after values |
| ACT-003 | Filter change | New page; URL updated |
| ACT-027 | Clear filters | Defaults restored |

**H. Screen states**
- Loaded: events.
- Empty: no events or no match.
- Error: retry.
- Forbidden: 403 for staff.

**I. Responsive**
- Desktop: full table.
- Tablet: horizontal scroll.
- Mobile: cards with time, actor, action and summary; the detail sheet is full height.

**J. Accessibility**
- The before/after view is a definition list, not a raw JSON blob; keys are humanised.
- Times include the timezone label in the column caption once, not in every cell.
- The detail sheet restores focus to the row.

**K. Acceptance criteria**
- AC-S015-01: Every mutation appears with an actor and request ID.
- AC-S015-02: Before and after values are readable.
- AC-S015-03: No password, token or signed URL appears in any event.
- AC-S015-04: Staff cannot open the page.

### SCR-016 — My profile

**A. Screen identity**
- Route: `/settings/profile`.
- Purpose: show the signed-in account and allow a password change.
- Related requirements: REQ-018, REQ-034.
- Allowed roles: all authenticated.
- Required permissions: own account.
- Entry points: user menu, forced password change redirect.
- Exit points: role default page after a successful change; sign-out.
- Parent layout: `(app)`.

**B. Page layout**
1. Forced-change banner when `must_change_password` is true.
2. Page header: "My profile".
3. Account details panel: name, email, role, last login, account created.
4. Password panel: current password, new password, confirm new password, policy helper,
   submit.
5. Sign-out is available in the user menu, not as a duplicate button here.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| Notice banner | top | forced change | none | when forced | same |
| CMP-003 PageHeader | top | title | none | always | same |
| CMP-026 DataDefinitionList | details | name, email, role, dates | none | always | stacked |
| CMP-040 FormField | form | three password fields | - | always | same |
| CMP-041 Input | form | passwords | masked with show/hide toggle | always | same |
| CMP-045 Button | form | change password | ACT-021 | always | full width |
| CMP-047 ErrorSummary | form | errors | announced | on failure | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Name | string | `users.name` | text | never | self |
| Email | string | `users.email` | text | never | self |
| Role | enum | `users.role` | label | never | self |
| Last login | date-time | `last_login_at` | `dd MMM yyyy HH:mm` | `Never` | self |
| Account created | date-time | `created_at` | `dd MMM yyyy` | never | self |
| Password policy | string | constant | sentence | always | self |

**E. Table specification:** none.

**F. Form specification:** FORM-009. Current password, new password and confirmation are
required. The new password must be at least 12 characters and differ from the current
password. Errors are field-level.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-021 | Change password | Verifies the current password, updates the hash, clears the flag, shows success |

**H. Screen states**
- Idle: form empty.
- Forced: banner explains that a change is required before continuing; navigation is
  blocked elsewhere.
- Submitting: buttons disabled.
- Wrong current password: field error.
- Weak or mismatched password: field error.
- Success: toast and redirect to the role default (or a confirmation in normal mode).
- Forced success: full access restored.

**I. Responsive**
- Desktop: details panel and form panel side by side.
- Tablet: stacked.
- Mobile: stacked, full-width button.

**J. Accessibility**
- The forced-change banner uses `role="status"` and explains the next step.
- Password fields use `autocomplete="current-password"` and `new-password`.
- Show/hide controls have accessible names.
- The policy is text, not a tooltip.

**K. Acceptance criteria**
- AC-S016-01: A correct change succeeds and the new password works.
- AC-S016-02: A wrong current password or weak new password is rejected.
- AC-S016-03: The forced gate cannot be bypassed by direct navigation.
- AC-S016-04: The page never displays a password hash or token.

### SCR-017 — Student progress (Phase 2A, read-only implemented)

**A. Screen identity**
- Route: `/my/progress`.
- Purpose: the student's own progress, deadlines and returned submissions.
- Related requirements: REQ-042, REQ-007, REQ-008, REQ-009, REQ-016.
- Allowed roles: Student, only when the student portal setting is enabled (DC-006).
- Required permissions: authenticated student linked to exactly one student record.
- Entry points: sign-in default for students, notification link.
- Exit points: own correction, catalogue, exam links, notifications.
- Parent layout: `(app)`, using the role-filtered navigation (DC-006).

**B. Page layout**
1. Notice banner: "You can view your progress. Corrections are available only for returned
   results."
2. Page header: "My progress", name and student number.
3. Summary cards: exam types, verified progress, nearest deadline, returned submissions.
4. Returned-submission panel first when any exist, each with a correction action.
5. Per-category sections: progress, window summary, month track, attempt grid, timeline.
6. Footer note: "Only verified passes count towards progress. Result validity is assessed
   separately."
7. No staff controls appear anywhere.

Phase 2A implements steps 1-3 and the per-category read-only sections. The correction
action in step 4 is deferred to Phase 2B: the returned panel shows the reason and points
the student to the training office.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | own identity | none | always | same |
| CMP-021 KpiCard | summary | four facts | none | always | 2/1 columns |
| CMP-022 ProgressBar | sections | own progress | none | always | same |
| CMP-034 WindowSummary | sections | window | none | when window exists | stacked |
| CMP-031 MonthTrack | sections | own months | scroll | non-MER | scroll |
| CMP-032 AttemptGrid | sections | own attempts | open | always | scroll |
| CMP-030 TimelinePanel | sections | own attempts | open | always | same |
| CMP-063 AttemptDetailDialog | dialog | own attempt | none | always | sheet |
| CMP-018 EmptyState | panels | none assigned | none | when empty | same |
| CMP-045 Button | returned panel | correct | ACT-013 | returned records only | full width |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Name | string | own student record | text | never | self |
| Student number | string | own record | mono | never | self |
| Exam types | string[] | own assignment | badges | `None assigned` | self |
| Verified progress | ratio | computed | `3 / 13 · 23%` | `0 / 13` | self |
| Nearest deadline | date | computed | `dd MMM yyyy` | `Not started` | self |
| Returned count | integer | own records | `1` | `0` | self |
| Attempt date | date | own attempt | `dd MMM yyyy` | never | self |
| Attempt result | enum | own attempt | badge | never | self |
| Attempt status | enum | own attempt | badge | never | self |

**E. Table specification:** the attempt grid is the primary view. A compact attempt history
list may be shown below each category with date, subject, attempt, result and status. No
pagination is needed for a single student, but the list is capped at 100 and links to the
full history when exceeded.

**F. Form specification:** none on this page.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-024 | Attempt | Opens the own attempt detail with a signed slip URL |
| ACT-013 | Correct returned result | Opens SCR-018 |
| ACT-023 | Exam links | Opens SCR-012 |

**H. Screen states**
- Flag off: an authenticated student session is treated as anonymous by the guard and is
  sent to sign-in; the page also returns 404 if reached directly.
- Loaded: own progress.
- Empty: no assigned exam types or no attempts.
- Error: retry.
- Forbidden: a student account without a linked student record is rejected with a support
  message.

**I. Responsive**
- Desktop: 4 summary cards, sections full width.
- Tablet: 2 cards per row.
- Mobile: 1 card per row; grid scrolls; correction buttons full width.

**J. Accessibility**
- The page has one `h1`; category sections use `h2`.
- The grid is keyboard operable and labelled.
- The returned panel is announced and appears before the progress sections.

**K. Acceptance criteria**
- AC-S017-01: Only the signed-in student's record is loaded.
- AC-S017-02: No verification or export control exists.
- AC-S017-03: A direct request for another student's attempt returns 404.
- AC-S017-04: The flag off state is a 404, not a redirect that confirms the route.

### SCR-018 — Student correction (Phase 2B)

**A. Screen identity**
- Route: `/my/results/[attemptId]/correct`.
- Purpose: correct and resubmit the student's own returned attempt.
- Related requirements: REQ-042, REQ-006, REQ-037.
- Allowed roles: Student, flag on, own record.
- Required permissions: ownership and status `Returned`.
- Entry points: SCR-017 returned panel, notification.
- Exit points: SCR-017 with a success notice.
- Parent layout: `(app)`.

**B. Page layout**
1. Page header: "Correct and resubmit".
2. Staff correction note panel, prominently displayed.
3. Prefilled form: category, subject, exam date, attempt, result, score, correction note.
4. Slip panel: current slip status; optional replacement.
5. Actions: resubmit, cancel.
6. Revision history list below the form.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-003 PageHeader | top | title | none | always | same |
| Notice banner | top | staff note | none | always | same |
| CMP-042 Select | form | category, subject | select | always | full width |
| CMP-041 Input | form | date, attempt, score | native | always | full width |
| CMP-043 Textarea | form | correction note | text | always | full width |
| CMP-048 FileDropZone | form | replacement slip | upload | always | full width |
| CMP-045 Button | footer | resubmit, cancel | ACT-013, ACT-030 | always | full width |
| CMP-062 RevisionList | below form | own revisions | view previous slip | when present | same |
| CMP-047 ErrorSummary | form | errors | announced | on failure | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Staff note | string | `review_note` | text | `Please check the submitted information.` | self |
| Category | string | own attempt | code | never | self |
| Subject | string | catalogue | code and name | never | self |
| Exam date | date | own attempt | `dd MMM yyyy` | never | self |
| Attempt | integer | own attempt | `2` | never | self |
| Result and score | enum, numeric | own attempt | badge and percent | score `-` | self |
| Current slip | file | current slip | filename and status | `No slip found` | self |
| Student note | string | `student_note` | text | empty | self |

**E. Table specification:** none.

**F. Form specification:** FORM-007. The same identity may be changed only within the
student's assigned categories. A slip must exist after the change (retained or replaced).
The correction note is optional but recommended.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-013 | Resubmit | Archives the previous state, updates, returns to awaiting, redirects |
| ACT-008 | Replace slip | Uploads to quarantine and finalises on submit |
| ACT-031 | Remove replacement | Clears the selected replacement |
| ACT-030 | Cancel | Returns to SCR-017 without changes |

**H. Screen states**
- Loaded: prefilled form.
- Not owned: 404.
- Not returned: show an explanation and a link back; a resubmit action against that result returns `INVALID_TRANSITION`.
- Validation error: inline and summary.
- Upload error: beside the dropzone; submit disabled.
- Submitting: controls disabled.
- Success: redirect with a notice that the record is awaiting verification.
- Stale version: banner and reload.

**I. Responsive**
- Desktop: form 760px, revision history below.
- Tablet: same.
- Mobile: single column; sticky footer with resubmit.

**J. Accessibility**
- The staff note is read in document order before the form.
- Every field has a visible label; the correction note has helper text.
- The success notice uses `role="status"`.
- The previous slip link states that it is a previous version.

**K. Acceptance criteria**
- AC-S018-01: A student can resubmit only their own returned record.
- AC-S018-02: The previous values and slip are preserved as a revision.
- AC-S018-03: The resubmitted record re-enters the staff queue.
- AC-S018-04: A student cannot verify their own submission.
- AC-S018-05: A verified or awaiting record cannot be edited.

### SCR-019 — Forbidden

**A. Screen identity**
- Route: `/forbidden`.
- Purpose: explain an authorization failure without disclosing data.
- Related requirements: REQ-014, REQ-019.
- Allowed roles: authenticated users only.
- Required permissions: none.
- Entry points: wrong-role navigation, direct URL, insufficient permission.
- Exit points: role default page, sign-out.
- Parent layout: root.

**B. Page layout**
Centred panel on a white page with a navy top rule. A `ShieldX` icon in a neutral circle,
h1 "Access denied", one sentence explaining that the account does not have permission,
a secondary line with the support instruction, and two actions: "Go to dashboard" and
"Sign out". No record data, no role list, no navigation sidebar.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| Status code | top | 403 | none | always | same |
| Icon | panel | `ShieldX` | none | always | same |
| CMP-045 Button | panel | dashboard | navigate | always | full width |
| CMP-045 Button | panel | sign out | ACT-002 | always | full width |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Status | integer | HTTP | `403` | never | authenticated |
| Message | string | constant | sentence | never | authenticated |
| Support | string | constant | sentence | never | authenticated |

**E. Table specification:** none.

**F. Form specification:** none.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-002 | Sign out | Ends the session |
| ACT-025 | Go to dashboard | Opens the role default page |

**H. Screen states:** static; the HTTP status is 403 and the page is not indexed.

**I. Responsive:** single column at all sizes; buttons full width below 480px.

**J. Accessibility:** one `h1`, the icon is `aria-hidden`, focus starts on the heading
container, and both actions are reachable by keyboard.

**K. Acceptance criteria**
- AC-S019-01: The response status is 403.
- AC-S019-02: No protected data or record identifier appears.
- AC-S019-03: The user can return to an allowed page or sign out.

### SCR-020 — Not found

**A. Screen identity**
- Route: any unmatched route.
- Purpose: explain that the page or record does not exist.
- Related requirements: REQ-019.
- Allowed roles: any.
- Required permissions: none.
- Entry points: bad URL, deleted route, out-of-scope record.
- Exit points: role default page, sign-in.
- Parent layout: root.

**B. Page layout**
Centred panel with a `FileQuestion` icon, h1 "Page not found", a sentence that the page or
record may have moved or may not be available to this account, and one action to the role
default page. The response is 404. The page never confirms whether a hidden record exists.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| Status code | top | 404 | none | always | same |
| Icon | panel | `FileQuestion` | none | always | same |
| CMP-045 Button | panel | role default | navigate | always | full width |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Status | integer | HTTP | `404` | never | any |
| Message | string | constant | sentence | never | any |

**E. Table specification:** none.

**F. Form specification:** none.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-025 | Return to a safe page | Opens the role default or sign-in |

**H. Screen states:** static; 404 response and `noindex`.

**I. Responsive:** single column.

**J. Accessibility:** one `h1`, icon hidden from assistive technology, one clear action.

**K. Acceptance criteria**
- AC-S020-01: The response status is 404.
- AC-S020-02: No record existence is confirmed.
- AC-S020-03: The user has a safe way forward.

### SCR-021 — Submit my result (Phase 2B)

**A. Screen identity**
- Route: `/my/results/new`.
- Purpose: let a student submit one own exam attempt with an official Result Slip.
- Related requirements: REQ-046, REQ-003, REQ-004, REQ-005, REQ-015.
- Allowed roles: Student, only when student sign-in and `feature.student_submission` are
  enabled and the account is linked to an active student record.
- Required permissions: own record only; no student picker and no cross-record identifier.
- Entry points: "Submit result" on SCR-017, the student sidebar item, direct URL.
- Exit points: SCR-017 on success or cancel; sign-in when the session ends.
- Parent layout: `(app)`.

**B. Page layout**
A white page with the standard shell. The header shows "Submit my result" and one sentence:
"Record one exam attempt for yourself and attach the official Result Slip. The training
office verifies it before it counts as progress." A read-only identity strip shows the
student's name, student number and course. The form follows in one card: exam type,
subject, exam date, attempt number, result, optional score, optional note and the mandatory
Result Slip field. A footer explains that the record is created as Awaiting verification and
is not counted until approved. If no exam type is assigned, the card is replaced by an
empty state that points to the training office.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| CMP-004 Breadcrumbs | top | path | navigate | always | compact |
| CMP-003 PageHeader | top | title, description | none | always | same |
| Identity strip | below header | own name, number, course | none | always | stacked |
| CMP-041 Select | form | exam type, subject, result | change | always | full width |
| CMP-041 Input | form | exam date, attempt, score | type | always | full width |
| CMP-043 Textarea | form | note | type | always | full width |
| CMP-048 FileDropZone | form | Result Slip | select, upload | always | full width |
| CMP-045 Button | footer | submit, cancel | ACT-040, ACT-030 | always | full width |
| CMP-047 ErrorSummary | above fields | errors | announced | on failure | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Student name | string | `students.full_name` through the session link | text | page is not available | own only |
| Student number | string | `students.student_number` | text | page is not available | own only |
| Exam type | enum | `student_exam_types` | `CPL(A)` | empty state | own only |
| Subject | lookup | active subjects in the assigned category | code and name | disabled until a category is chosen | own only |
| Attempt number | integer | next unused attempt for the subject | prefilled, editable 1-99 | empty when 99 is reached | own only |

**E. Table specification:** none.

**F. Form specification:** FORM-011.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-040 | Submit | Creates an own attempt as Awaiting verification and returns to `/my/progress?submitted=1` |
| ACT-030 | Cancel | Returns to `/my/progress` with no write |

**H. Screen states:** loading shell, loaded, empty when no exam type is assigned, validation
phase, error with request ID, flag off 404, anonymous redirect, success redirect with banner.

**I. Responsive:** one column below 768 px; the identity strip stacks; the file input and
buttons are full width; the form keeps the two-column field pairs on larger screens.

**J. Accessibility:** one `h1`; every field has a label above it and an inline error with
`aria-describedby`; the error summary receives focus on failure; the file status is
announced; the submit button is disabled while the upload is incomplete.

**K. Acceptance criteria**
- AC-S021-01: A student can submit only their own attempt and never chooses a student.
- AC-S021-02: The attempt is Awaiting verification and progress is unchanged.
- AC-S021-03: A duplicate attempt number, future date or missing slip is rejected inline.
- AC-S021-04: The flag off renders the not-found screen and no upload URL is issued.

### SCR-022 — Student sign-in (separate page)

**A. Screen identity**
- Route: `/student/sign-in`.
- Purpose: authenticate a student account on its own page, separate from staff and
  administrators (DC-013).
- Related requirements: REQ-042, REQ-046, REQ-014, REQ-018.
- Allowed roles: anonymous. An active student session redirects to `/my/progress`; a staff
  or administrator session sees a signed-in notice with a sign-out action and no form.
- Required permissions: none; student sign-in must be enabled.
- Entry points: "Student? Sign in to your progress" on SCR-001, the `/links` student card,
  an anonymous request to `/my/*`, sign-out, session expiry, and the legacy
  `/sign-in?student=1` redirect.
- Exit points: `/my/progress`, `/settings/profile?force=1`, and the `/sign-in` link.
- Parent layout: `(auth)`.

**B. Page layout**
A pale-blue full-height surface with a centred 480px white card. The card holds the logo
at 170px (200px from 640px), a 40px gold rule, h1 "Student sign-in", the subtitle "Use the
student account issued by the training office.", optional notices, the form, a support line
with a lock icon. There is no link to staff sign-in (DC-015) and no photographic hero;
this page is visually distinct from SCR-001. When student sign-in is
disabled the warning replaces the form. When a staff or administrator is signed in, a
notice shows their name and a sign-out action instead of the form.

**C. Component inventory**

| Component | Position | Data | Interaction | Visibility | Responsive |
| --- | --- | --- | --- | --- | --- |
| Brand logo | card top | `/brand/tif-logo.png` | none | always | 170px, 200px from 640px |
| Gold rule | above h1 | 40px | none | always | same |
| CMP-003 PageHeader | card top | h1 and guidance | none | always | same |
| Notice banner | above form | signed-out, expired, staff session, disabled | dismiss on navigation | when present | same |
| CMP-040 FormField | form | email | - | portal on and no staff session | same |
| CMP-041 Input | form | email | type, focus | portal on and no staff session | same |
| CMP-041 Input | form | password | masked input plus show toggle | portal on and no staff session | same |
| CMP-047 ErrorSummary | above fields | error message | announced | on failure | same |
| CMP-045 Button | form footer | "Sign in" | submit | portal on and no staff session | full width |
| Support text | below form | student access guidance | link-free | always | same |
| Staff link | below support | `/sign-in` | navigate | always | same |

**D. Displayed data**

| Field | Type | Source | Format | Null behaviour | Permission |
| --- | --- | --- | --- | --- | --- |
| Email | string | user input | trimmed | empty | anonymous |
| Password | string | user input | masked | empty | anonymous |
| Notice | enum | query state or session | plain sentence | hidden | anonymous |
| Error | string | server action | plain sentence | hidden | anonymous |

**E. Table specification:** none.

**F. Form specification:** FORM-001 with `audience=student`.

**G. Actions**

| Action | Trigger | Result |
| --- | --- | --- |
| ACT-001 | Submit | Student session created and redirected, or a page-specific failure |
| ACT-002 | Sign out in the staff-session notice | Ends the session and returns to `/sign-in` |

**H. Screen states**
- Initial: empty fields, form shown when the portal is enabled.
- Submitting: submit disabled, spinner, "Signing in...".
- Invalid credentials: generic message; email retained; password cleared.
- Staff or administrator credentials: "This page is for students. Use the staff sign-in
  page." and no session.
- Portal disabled: warning "Student sign-in is currently disabled. Contact the training
  office for access." and no form; a signed-in student also gets a sign-out action.
- Staff or administrator already signed in: notice with their name and a sign-out action;
  no form.
- Signed out or expired: notice with the reason.
- Already a student: redirect to `/my/progress`.
- Forced password change: redirect after successful authentication.

**I. Responsive:** one column at all sizes; 16px page padding; full-width 48px submit;
no horizontal overflow at 320px.

**J. Accessibility:** one `h1`; visible labels; the error paragraph receives focus and is
announced; password toggle has an accessible name and `aria-pressed`; both cross-links are
keyboard reachable and have visible focus.

**K. Acceptance criteria**
- AC-S022-01: A student signs in and lands on `/my/progress` or the forced password change.
- AC-S022-02: A staff or administrator credential is rejected and no session is created.
- AC-S022-03: With the portal disabled, the warning is shown and the form is absent.
- AC-S022-04: A signed-in staff or administrator sees the notice and sign-out, not the form.
- AC-S022-05: The page is usable by keyboard and at 320px.

---

### SCR-023 — Deleted submissions

The administration navigation opens `/deleted-submissions`. Render a paginated table with student and exam details, original verification status, deleting administrator, Bangkok timestamp and deletion reason. Include private Result Slip access and a link to SCR-015 filtered to the attempt's audit trail. ACT-042 opens a Restore confirmation and returns the administrator to the original result after success. Show an inline error for stale versions or an occupied attempt identity. Staff and students cannot open the screen or perform these operations. Use the defined loading, empty and error states and a keyboard-scrollable table region.

## 6.12 FORM AND FIELD SPECIFICATION

All forms post to Server Actions, are parsed from `FormData` into a plain object, and are
validated with Zod on the server. Client validation mirrors the same rules for speed but
is never trusted. Every field has a stable ID used by tests and error mapping.

Shared submission behaviour for every form:

- The submit control is disabled while the action is pending; repeated submits are
  ignored. The server also relies on unique constraints and expected-version checks.
- A failed submit preserves all user input except passwords and file inputs.
- Field errors are mapped by field ID, shown inline and in an error summary; focus moves
  to the first invalid field.
- Unexpected failures return `INTERNAL` with a request ID and a generic message.
- Success shows a toast and either redirects or refreshes the current data.
- Cancel never submits and never mutates.

### FORM-001 — Sign in

| Item | Value |
| --- | --- |
| Screen | SCR-001 (staff/administrator) and SCR-022 (student) |
| Actor | Anonymous |
| Submit action | ACT-001 / API-001 |
| Success | Redirect to the role default or forced password change |
| Failure | Generic authentication error, wrong sign-in page, rate limit, disabled account, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-001-01 | email | Email | `email` | Yes | empty | Trim, lowercase, RFC-shaped, max 254 | Enter a valid email address. | `users.email` lookup |
| F-001-02 | password | Password | `password` | Yes | empty | 1-128 characters, no trim | Enter your password. | Argon2id verify |
| F-001-03 | audience | Sign-in page | `hidden` | Yes | `staff` on SCR-001, `student` on SCR-022 | `staff` or `student`; the server rejects a role that does not match | This page is for ... Use the other sign-in page. | Auth.js credentials |

Cross-field: none. Duplicate submission is blocked by the pending state. Passwords are
never logged or echoed. The email is preserved after a failure; the password is cleared.

### FORM-002 — Create student

| Item | Value |
| --- | --- |
| Screen | SCR-004 |
| Actor | Administrator |
| Submit action | ACT-004 / API-003 |
| Success | Redirect to SCR-005 with a toast |
| Failure | Field validation, duplicate number or email, forbidden, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-002-01 | studentNumber | Student ID | `text` | Yes | empty | Trim, 1-40, no control characters, unique case-insensitive | Enter a student ID that is not already in use. | `students.student_number` |
| F-002-02 | fullName | Student name | `text` | Yes | empty | Trim, 1-150, no control characters | Enter the student's full name. | `students.full_name` |
| F-002-03 | email | Student email | `email` | Yes | empty | Trim, lowercase, valid, max 254, unique case-insensitive | Enter a valid email that is not already assigned. | `students.email` |
| F-002-04 | courseCode | Training course | `select` | Yes | empty | Must be an active `training_courses.code` | Select a training course from the list. | `students.course_code` |
| F-002-05 | examTypes | CAAT knowledge exam type | `checkbox[]` | Yes, at least 1 | empty | Each value must be an active `exam_categories.code` | Select at least one exam type. | `student_exam_types` rows |
| F-002-06 | aspeqUsername | ASPEQ username | `text` | No | empty | Trim, max 150, no control characters | Enter a valid ASPEQ username or leave it blank. | `students.aspeq_username` |

Cross-field: none beyond the array minimum. Duplicate student number and email are
checked in one query before insert and enforced by unique indexes under concurrency.
Student number becomes immutable after creation.

### FORM-003 — Edit student

| Item | Value |
| --- | --- |
| Screen | SCR-005 dialog |
| Actor | Administrator |
| Submit action | ACT-005 / API-004 |
| Success | Dialog closes, profile refreshes, toast |
| Failure | Validation, duplicate email, forbidden, stale record, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-003-01 | studentNumber | Student ID | read-only | - | current | Immutable | - | `students.student_number` |
| F-003-02 | fullName | Student name | `text` | Yes | current | As F-002-02 | Enter the student's full name. | `students.full_name` |
| F-003-03 | email | Student email | `email` | Yes | current | As F-002-03, unique excluding this student | Enter a valid email that is not already assigned. | `students.email` |
| F-003-04 | courseCode | Training course | `select` | Yes | current | Active course | Select a training course from the list. | `students.course_code` |
| F-003-05 | examTypes | Exam types | `checkbox[]` | Yes, at least 1 | current | Active categories | Select at least one exam type. | `student_exam_types` |
| F-003-06 | aspeqUsername | ASPEQ username | `text` | No | current | As F-002-06 | Enter a valid ASPEQ username or leave it blank. | `students.aspeq_username` |

Cross-field: removing an exam type does not delete attempts. The profile labels historical
categories as "Not currently assigned". An archived student is read-only; the dialog is
not available.

### FORM-004 — Submit result

| Item | Value |
| --- | --- |
| Screen | SCR-006 |
| Actor | Staff, Administrator |
| Submit action | ACT-007 / API-006 |
| Success | Redirect to SCR-005 with a toast; record enters the queue |
| Failure | Validation, duplicate, future date, invalid file, upload expired, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-004-01 | studentId | Student | combobox | Yes | empty | Active student, bounded preload | Select a student. | `exam_attempts.student_id` |
| F-004-02 | categoryCode | Exam category | `select` | Yes | empty | Assigned to the student and active | Select an assigned exam category. | `exam_attempts.category_code` |
| F-004-03 | subjectId | Subject | `select` | Yes | empty | Belongs to the selected category | Select a subject for this category. | `exam_attempts.subject_id` |
| F-004-04 | examDate | Exam date | `date` | Yes | today | Valid date, not after today in Asia/Bangkok, not before 2000-01-01 | Enter an exam date that is not in the future. | `exam_attempts.exam_date` |
| F-004-05 | attemptNo | Attempt number | `number` | Yes | suggested | Integer 1-99 | Enter an attempt number from 1 to 99. | `exam_attempts.attempt_no` |
| F-004-06 | result | Official result | `select` | Yes | Pass | `Pass` or `Fail` | Select the official result. | `exam_attempts.result` |
| F-004-07 | score | Score (%) | `number` | No | empty | 0-100, up to 2 decimals | Enter a score from 0 to 100, or leave it blank. | `exam_attempts.score` |
| F-004-08 | note | Notes | `textarea` | No | empty | Max 2,000 characters | Notes must be 2,000 characters or fewer. | `exam_attempts.review_note` initial note |
| F-004-09 | slip | Result Slip | file | Yes | empty | PDF/PNG/JPEG/WebP/GIF, max 10 MiB, magic bytes verified | Attach a valid Result Slip (PDF or image, 10 MB maximum). | `result_slips` row |
| F-004-10 | uploadKey | Upload key | hidden | Yes | empty | Quarantine object owned by the actor, unexpired | Upload the Result Slip again. | storage finalisation |

Cross-field:
- Subject must belong to the selected category (server check and composite foreign key).
- Category must be assigned to the student.
- The combination student, category, subject and attempt must be unique.
- Score is independent of result; the system never derives Pass from score.

Submission: the file upload completes before submit. If finalisation fails, the attempt is
not created and the quarantine object is removed by the server or cleanup job. Success
redirects and the queue invalidates.

### FORM-005 — Verification decision

| Item | Value |
| --- | --- |
| Screen | SCR-008 |
| Actor | Staff, Administrator (reopen: Administrator only) |
| Submit action | ACT-009, ACT-010, ACT-011 / API-009, API-010, API-011 |
| Success | Status changes, audit written, detail refreshes |
| Failure | Missing checks, missing reason, stale version, invalid status, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-005-01 | checkIdentity | Student identity matches the submission | checkbox | Yes for approve | false | Must be true | Confirm the student identity check. | `document_checks.identity` |
| F-005-02 | checkExamDetails | Exam type, subject and date match | checkbox | Yes for approve | false | Must be true | Confirm the exam details check. | `document_checks.exam_details` |
| F-005-03 | checkResult | Result and score match and the slip is legible | checkbox | Yes for approve | false | Must be true | Confirm the result and legibility check. | `document_checks.result_legible` |
| F-005-04 | reviewNote | Review note | `textarea` | Yes for return and reopen; optional for approve | empty | Trimmed, 1-2,000 for return/reopen | Enter a reason before returning or reopening this record. | `review_note` |
| F-005-05 | expectedVersion | Version | hidden | Yes | current | Integer, matches the record | This record changed. Reload before deciding. | `exam_attempts.version` |

Cross-field: approve requires a current slip and all three checks. Return requires a
reason and does not require checks. Reopen requires an administrator, a verified status,
a reason and the expected version. The buttons are individually disabled but the server
enforces every rule.

### FORM-006 — Staff correction and resubmission

| Item | Value |
| --- | --- |
| Screen | SCR-008 correction dialog |
| Actor | Staff, Administrator |
| Submit action | ACT-012 / API-012 |
| Success | Status returns to awaiting; revision created; detail refreshes |
| Failure | Validation, duplicate, missing slip, stale version, forbidden |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-006-01 | categoryCode | Exam category | `select` | Yes | current | Student's assigned types or the original category | Select an assigned exam category. | `exam_attempts.category_code` |
| F-006-02 | subjectId | Subject | `select` | Yes | current | Belongs to the category | Select a subject for this category. | `exam_attempts.subject_id` |
| F-006-03 | examDate | Exam date | `date` | Yes | current | Not in the future, not before 2000-01-01 | Enter an exam date that is not in the future. | `exam_attempts.exam_date` |
| F-006-04 | attemptNo | Attempt number | `number` | Yes | current | Integer 1-99 | Enter an attempt number from 1 to 99. | `exam_attempts.attempt_no` |
| F-006-05 | result | Official result | `select` | Yes | current | Pass or Fail | Select the official result. | `exam_attempts.result` |
| F-006-06 | score | Score (%) | `number` | No | current | 0-100, 2 decimals | Enter a score from 0 to 100, or leave it blank. | `exam_attempts.score` |
| F-006-07 | replacementSlip | Replace Result Slip | file | No | empty | Same rules as F-004-09; retained slip allowed | Attach a valid Result Slip or keep the current one. | new `result_slips` row |
| F-006-08 | correctionNote | Correction note for staff | `textarea` | No | current student note | Max 2,000 | Correction note must be 2,000 characters or fewer. | `exam_attempts.student_note` |
| F-006-09 | expectedVersion | Version | hidden | Yes | current | Matches the record | This record changed. Reload before resubmitting. | `exam_attempts.version` |

Cross-field: uniqueness excludes the current attempt. A slip must exist after the change.
Changing category, subject or attempt may collide with another record and must be
reported as a conflict.

### FORM-007 — Student correction and resubmission (Phase 2B)

Same fields as FORM-006, except:

- The actor is the student who owns the record; ownership is checked in the service.
- Category is limited to the student's assigned types (or the original category).
- The correction note is optional and visible to staff.
- The slip may be retained or replaced; a slip must exist.
- The expected version is included.
- The submit action is ACT-013 / API-012 with a student actor, gated by the feature flag.

### FORM-008 — Create account

| Item | Value |
| --- | --- |
| Screen | SCR-014 dialog |
| Actor | Administrator |
| Submit action | ACT-017 / API-013 |
| Success | Dialog closes, list refreshes, audit written |
| Failure | Validation, duplicate email, wrong domain, last-admin invariant, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-008-01 | fullName | Full name | `text` | Yes | empty | 1-150 | Enter the account holder's name. | `users.name` |
| F-008-02 | email | Email | `email` | Yes | empty | Valid, max 254, unique, `@tif.ac.th` for staff/admin | Use a valid @tif.ac.th email that is not already registered. | `users.email` |
| F-008-03 | role | Role | `select` | Yes | Staff | `staff` or `admin` in Phase 1; `student` blocked | Select a role for this account. | `users.role` |
| F-008-04 | initialPassword | Initial password | `password` | Yes | empty | 12-128, not equal to email or name, no leading/trailing spaces | Use at least 12 characters and do not reuse the email. | `users.password_hash` |
| F-008-05 | confirmPassword | Confirm password | `password` | Yes | empty | Equals F-008-04 | Passwords do not match. | not stored |

The account is created with `must_change_password = true`. Passwords are shown only while
typing and are never returned after submit.

### FORM-009 — Change password

| Item | Value |
| --- | --- |
| Screen | SCR-016 |
| Actor | Any authenticated user |
| Submit action | ACT-021 / API-017 |
| Success | Toast; forced mode redirects to the role default |
| Failure | Wrong current password, weak password, mismatch, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-009-01 | currentPassword | Current password | `password` | Yes | empty | 1-128 | Enter your current password. | hash verify |
| F-009-02 | newPassword | New password | `password` | Yes | empty | 12-128, different from current, not equal to email | Use at least 12 characters and a new password. | `users.password_hash` |
| F-009-03 | confirmPassword | Confirm new password | `password` | Yes | empty | Equals F-009-02 | Passwords do not match. | not stored |

Password hashes are never echoed, logged or included in audit payloads. After success in
normal mode the session remains valid; in forced mode the gate is cleared.

### FORM-010 — Reset password

| Item | Value |
| --- | --- |
| Screen | SCR-014 dialog |
| Actor | Administrator |
| Submit action | ACT-020 / API-016 |
| Success | Dialog closes, notice created, target must change at next sign-in |
| Failure | Weak password, mismatch, self-target rules (allowed but audited), server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-010-01 | targetUserId | Account | hidden | Yes | current row | Active or inactive account | Select an account. | `users.id` |
| F-010-02 | newPassword | Temporary password | `password` | Yes | empty | 12-128, not equal to the email | Use at least 12 characters. | `users.password_hash` |
| F-010-03 | confirmPassword | Confirm temporary password | `password` | Yes | empty | Equals F-010-02 | Passwords do not match. | not stored |

The administrator reads the temporary password to the account holder through an approved
channel. The password is never shown again. The target's sessions become invalid on the
next request because the database status is re-read.

### FORM-011 — Student self-submission

| Item | Value |
| --- | --- |
| Screen | SCR-021 |
| Actor | Student, own linked record |
| Submit action | ACT-040 / API-006 with a student actor |
| Success | Attempt created as Awaiting verification; redirect to `/my/progress?submitted=1` |
| Failure | Validation, duplicate, missing or invalid slip, flag off, server error |

| Field ID | Name | Label | Type | Required | Default | Rules | Error message | Mapping |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-011-01 | categoryCode | Exam type | `select` | Yes | first assigned category | Must be assigned to the student; active | Choose an exam type. | `exam_attempts.category_code` |
| F-011-02 | subjectId | Subject | `select` | Yes | first subject | Active, belongs to the category | Choose a subject. | `exam_attempts.subject_id` |
| F-011-03 | examDate | Exam date | `date` | Yes | today in Bangkok | Real date, not in the future, not before 2000-01-01 | Enter a real date that is not in the future. | `exam_attempts.exam_date` |
| F-011-04 | attemptNo | Attempt number | `number` | Yes | next unused | Integer 1-99, unique with student, category and subject | This attempt number already exists for the subject. | `exam_attempts.attempt_no` |
| F-011-05 | result | Result | `select` | Yes | pass | `pass` or `fail` | Choose Pass or Fail. | `exam_attempts.result` |
| F-011-06 | score | Score (%) | `number` | No | empty | 0-100, at most two decimals; never derives the result | Enter a score from 0 to 100. | `exam_attempts.score` |
| F-011-07 | studentNote | Note | `textarea` | No | empty | At most 1,000 characters | Use no more than 1000 characters. | `exam_attempts.student_note` |
| F-011-08 | uploadPath | Result Slip | `file` | Yes | none | PDF, PNG, JPEG, WebP or GIF, at most 10 MiB; magic bytes must match | Upload the result slip. | `result_slips.storage_key` |

The student number is never a form field. The service derives it from `users.student_id`
in the session; a forged value cannot change the record owner.

---

## 6.13 ACTION SPECIFICATION

Every interactive control maps to exactly one action below. Navigation-only actions have
no server mutation. A button without an action ID is a defect. Duplicate-submission
handling is stated per action; the default is a disabled pending control plus a
server-side unique constraint or version check.

### 6.13.1 Authentication and navigation

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-001 | SCR-001 or SCR-022 submit | Anonymous; valid form; role matches the page audience | FORM-001 | Normalise email, rate-limit, verify Argon2id, create JWT session, update `last_login_at` | API-001. Success: redirect. Wrong page: page-specific message and no session. Failure: generic, 429, disabled, 500. Pending state blocks repeats |
| ACT-002 | User menu, SCR-019, SCR-022 notice | Authenticated | none | Clear session cookie | API-002. Success: `/sign-in` for staff/admin, `/student/sign-in` for students. Failure: message, session kept |
| ACT-003 | SCR-002, 003, 007, 009, 010, 011, 013, 015 | Read access to the screen | Query parameters | Validate filters, sort and page; update URL; server re-queries | No mutation. Invalid values fall back to defaults. Repeated changes are safe |
| ACT-023 | SCR-012 card | Authenticated | Fixed URL | Open in a new tab | No API. `noopener noreferrer`; no credentials |
| ACT-024 | Tables, grid, timeline | Record read access | Record id | Load detail and, for staff, a signed slip URL | No mutation. Out-of-scope id returns 404 |
| ACT-025 | Student name links, watchlist | Student read access | Student number | Navigate to profile | No mutation. Direct URL re-authorises |
| ACT-027 | List toolbars | Read access | none | Remove filters and restore defaults | URL updated; no data change |
| ACT-028 | SCR-004 cancel | Authenticated | none | Navigate back | No mutation; unsaved values discarded after confirmation only if dirty |
| ACT-029 | SCR-005 back | Authenticated | none | Return to `/students` | No mutation; prior list filters restored when available |
| ACT-030 | SCR-006, SCR-018 cancel | Authenticated | none | Navigate back | No mutation. An uploaded quarantine object is cleaned by the cron job |
| ACT-031 | File dropzone | Authenticated | none | Clear locally; call API-008 best-effort for an unreferenced quarantine object | No database mutation until submit. A previously finalised slip is never removed by this action |
| ACT-032 | SCR-007 Review | Staff or admin | Attempt id | Navigate to SCR-008 | No mutation; authorisation re-checked |
| ACT-033 | Stale-version banner | Staff or admin | none | Refetch the current record and version | No mutation. Prevents acting on stale data |
| ACT-035 | SCR-015 row | Administrator | Event id | Load before/after values | Read-only; no secrets |
| ACT-036 | SCR-014 student portal switch | Administrator | `enabled` | Upsert `system_settings.feature.student_portal`, audit, `303` | API-026. Success: `/settings/accounts?portal=...`. Failure: `?portal=error`; non-admin `403`. Repeated clicks are safe but audited |
| ACT-037 | SCR-012 student portal card | Staff or administrator | none | Opens `/student/sign-in`; copy writes the absolute URL | No mutation. Copy announces on an ARIA live region |
| ACT-038 | SCR-005 and SCR-014 generate password | Administrator | none | Generates a 16-character password with Web Crypto, fills the temporary and confirmation fields and reveals them | No mutation and no logging. The administrator must copy the value before submitting; generated values always satisfy the length policy and avoid `0/O` and `1/l/I` |
| ACT-039 | SCR-005 and SCR-014 copy issued password | Administrator | issued password from the completed form | Writes the temporary password to the clipboard and announces "Temporary password copied" | No mutation and no logging. The value exists only in the current browser session and is shown in CMP-076 after the write succeeds |

### 6.13.2 Student management

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-004 | SCR-004 submit | Administrator | FORM-002 | Validate, check uniqueness, insert student and exam-type rows and audit in one transaction | API-003. Success: redirect. Duplicate number/email: field error. Database constraint is the final guard |
| ACT-005 | SCR-005 edit dialog | Administrator; student exists | FORM-003 | Validate, check email uniqueness excluding the student, update and audit before/after | API-004. Success: close and refresh. Failure: inline error; form preserved |
| ACT-006 | SCR-005 archive | Administrator; active student | Confirmation | Set `status='archived'`, `archived_at`, audit | API-005. Already archived: no-op with message. History retained |
| ACT-026 | SCR-005 restore | Administrator; archived student | Confirmation | Set `status='active'`, clear `archived_at`, audit | API-024. Already active: no-op with message |

### 6.13.3 Results and slips

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-007 | SCR-006 submit | Staff or admin; active student with an assigned category | FORM-004 | Validate, verify quarantine object, move to final path, insert attempt, slip and audit in one transaction | API-006. Success: redirect to profile. Duplicate: conflict with field mapping. Upload expired: re-upload message |
| ACT-008 | SCR-006, 008, 018 file selection | Staff or admin; or student for own record | File | Check type and size client-side, request signed URL, upload to `quarantine/{actor}/{uuid}`, inspect on finalise | API-007 then finalisation inside API-006/012. Invalid object deleted. Signed TTL 5 minutes, single path |
| ACT-016 | SCR-005, 008, 063 | Record read access | Attempt id | Authorise, sign a 60-second URL, redirect | API-019. 401/403/404 as applicable. No URL stored or logged |
| ACT-034 | SCR-008 and SCR-018 revision lists | Staff, admin or student owner of the returned result | Attempt id and revision id | Authorise, sign a 60-second URL | API-019 with revision. Archived objects remain private |
| ACT-040 | SCR-021 submit | Student; both flags on; own linked active student; assigned category | FORM-011 | Validate the own schema, derive the student from the session, verify the quarantine slip, insert the attempt, slip and audit in one transaction | API-006 with a student actor. Never reads a submitted student number. Duplicate: conflict. Flag off: 404. No self-verification |

### 6.13.4 Verification and correction

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-009 | SCR-008 approve | Staff or admin; status awaiting; slip present; version matches | FORM-005 | Conditional update to `verified`, store checks, reviewer, time, audit in one transaction | API-009. Stale version: `STALE_VERSION`. Invalid status: `INVALID_TRANSITION`. Repeat click blocked |
| ACT-010 | SCR-008 return | Staff or admin; status awaiting; reason present; version matches | FORM-005 | Update to `returned`, store reason, create notification, audit | API-010. Missing reason: validation. Stale: conflict. One notification per successful return |
| ACT-011 | SCR-008 reopen | Administrator; status verified; reason present; version matches | FORM-005 | Archive revision, reset document fields, set awaiting, audit | API-011. Staff: 403. Stale: conflict. Repeat click blocked |
| ACT-012 | SCR-008 correction dialog | Staff or admin; status returned; version matches | FORM-006 | Validate, archive revision and slip, update, set awaiting, audit | API-012. Duplicate combination excludes self. Missing slip: validation |
| ACT-013 | SCR-018 resubmit | Signed-in linked student; portal enabled; owns record; status returned; version matches | FORM-007 | Same as ACT-012 with ownership enforcement | API-012. Out-of-scope: 404. Portal off: student sign-in and session access disabled. |

### 6.13.5 Reporting

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-014 | SCR-002, SCR-010 | Staff or admin | Month or all months | Authorise, query bounded rows, stream CSV, write export audit | API-020. Invalid month: 400. Empty month: headers only. Repeated clicks disabled |
| ACT-015 | SCR-010 compliance | Staff or admin | Category and state filters | Authorise, compute windows, stream CSV, write export audit | API-021. MER excluded from deadline classification. Repeated clicks disabled |

### 6.13.6 Account administration

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-017 | SCR-014 create dialog | Administrator | FORM-008 | Validate domain and password, hash, insert with forced change, audit, notice | API-013. Duplicate email: conflict. Weak password: field error |
| ACT-018 | SCR-014 row | Administrator; target is Staff or Administrator; not self | Role select and confirmation | Update role, audit, notice | API-014. Student target or last-admin invariant: rejection. Repeat: idempotent |
| ACT-019 | SCR-014 row | Administrator; target exists; not self; last-admin check | Confirmation | Toggle `is_active`, audit, notice | API-015. Next request by target is rejected. Repeat: idempotent |
| ACT-020 | SCR-014 reset dialog | Administrator; target exists | FORM-010 | Verify policy, hash new temporary password, set forced change, audit, notice without password | API-016. Weak/mismatch: field error. Password never returned |
| ACT-021 | SCR-016 form | Authenticated | FORM-009 | Verify current password, policy, hash, clear forced flag, audit | API-017. Wrong current: field error. Success in forced mode redirects |

### 6.13.7 Notifications

| Action | Screen and trigger | Permission and preconditions | Input | Processing and data changes | API, result, failure, duplicates |
| --- | --- | --- | --- | --- | --- |
| ACT-022 | SCR-013 item | Recipient of the notification | Notification id | Set `read_at` for the signed-in user, audit optional | API-018. Not owner: 404. Already read: no-op success. Student outbox: no action |

### 6.13.8 Action-to-screen coverage

| Screen | Actions |
| --- | --- |
| SCR-001 | ACT-001 |
| SCR-022 | ACT-001, ACT-002 |
| SCR-002 | ACT-003, ACT-014, ACT-024, ACT-025 |
| SCR-003 | ACT-003, ACT-004, ACT-025, ACT-027 |
| SCR-004 | ACT-004, ACT-028 |
| SCR-005 | ACT-005, ACT-006, ACT-016, ACT-024, ACT-025, ACT-026, ACT-029, ACT-038, ACT-039 |
| SCR-006 | ACT-007, ACT-008, ACT-030, ACT-031 |
| SCR-007 | ACT-003, ACT-025, ACT-027, ACT-032 |
| SCR-008 | ACT-009, ACT-010, ACT-011, ACT-012, ACT-016, ACT-024, ACT-025, ACT-033, ACT-034 |
| SCR-009 | ACT-003, ACT-024, ACT-025, ACT-027 |
| SCR-010 | ACT-003, ACT-014, ACT-015, ACT-025 |
| SCR-011 | ACT-003 |
| SCR-012 | ACT-023, ACT-037 |
| SCR-013 | ACT-003, ACT-022, ACT-024, ACT-025 |
| SCR-014 | ACT-003, ACT-017, ACT-018, ACT-019, ACT-020, ACT-027, ACT-038, ACT-039 |
| SCR-015 | ACT-003, ACT-027, ACT-035 |
| SCR-016 | ACT-021 |
| SCR-017 | ACT-013, ACT-023, ACT-024 |
| SCR-018 | ACT-008, ACT-013, ACT-030, ACT-031 |
| SCR-021 | ACT-008, ACT-030, ACT-040 |
| SCR-019 | ACT-002, ACT-025 |
| SCR-020 | ACT-025 |

---

## 6.14 BUSINESS RULE SPECIFICATION

Rules are normative. A task that needs to deviate must first update this section with a
change-log entry. Rule verification is provided by the task test cases that implement
the related feature; the traceability matrix in section 11 maps each requirement to its
tasks and tests. The formula subsections define the exact arithmetic; the tables define
the decision logic and boundaries.

### 6.14.1 Progress and completion window

| Rule | Rule statement | Trigger and decision logic | Exceptions and boundaries | Related |
| --- | --- | --- | --- | --- |
| BR-001 | A subject counts towards verified progress only when an attempt has status `Verified` and result `Pass`. | `count(distinct subject_id) where status='verified' and result='pass'`. Attempts with any other status or result are excluded. | A verified fail is not progress. A returned or awaiting pass is not progress. | REQ-007, FEAT-016 |
| BR-002 | The denominator is the number of active subjects in the category in the current catalogue. | `count(subjects where category_code = X and is_active)`. | A category with zero subjects shows 0 / 0 and no percentage; this is a catalogue defect to fix by migration. | REQ-002, REQ-007 |
| BR-003 | Displayed progress is a whole-number percentage. | `round(verifiedPasses / totalSubjects * 100)`; the ratio text is `n / total`. | If total is 0, display `0 / 0` and no bar. JavaScript `Math.round` is the reference. | REQ-007 |
| BR-004 | Each category has an 18-month completion window starting at the end of the month of the first recorded attempt. | `deadline = (first day of first exam month + 19 months) - 1 day`. Equivalent to the last day of the eighteenth following month. | The first attempt includes failed attempts and every verification status. MER is excluded (BR-047). | REQ-008 |
| BR-005 | A pass is "within the window" when it is verified and its exam date is on or before the deadline. | `status='verified' and result='pass' and exam_date <= deadline`. | MER has no deadline; verified passes count for display but completion is not asserted. | REQ-008, REQ-022 |
| BR-006 | Window status labels use this precedence: not started, MER rule pending, completed within window, overdue, deadline approaching (0-90 days), in progress (more than 90 days). | Evaluate in order; the first match wins. | "Completed within window" requires every active subject to have an in-window verified pass. 90 days is inclusive. Days are whole calendar days. | REQ-008 |
| BR-007 | The window start is provisional when the earliest recorded attempt is not `Verified`. | The deadline still displays; a "Provisional start" badge and note appear. | Once the earliest attempt is verified the badge disappears; the deadline does not move. | REQ-008 |
| BR-008 | The attempt grid shows columns 1 to 4 per subject. Attempts numbered 5 or higher are not discarded. | Render attempts 1-4; if any attempt number is greater than 4, show a note and keep those attempts in the timeline and history. | The grid is presentation only; there is no hard attempt cap (BR-011). | REQ-009 |
| BR-040 | Business dates display as `dd MMM yyyy`; timestamps display with time in `Asia/Bangkok`. Storage is UTC for timestamps and date-only for calendar dates. | Format at the presentation edge only; never parse a date through the browser's local timezone. | `YYYY-MM-DD` is the only wire format for dates. | REQ-028 |
| BR-044 | KPI definitions are fixed: active students (or distinct students with attempts in the selected month), recorded attempts, awaiting verification, verified passes. | All four respect the selected exam month by `exam_date`. | Without a month the student count is active students, not distinct students with attempts. | REQ-010 |
| BR-045 | Recent attempts show at most 10 rows, sorted by exam date descending then creation time descending. | Bounded query with `limit 10`. | No "show more" inside the panel; the records explorer is the full view. | REQ-010 |
| BR-046 | The verification queue defaults to awaiting records ordered by submission time ascending; age is computed in whole days and emphasised after 3 days. | `order by submitted_at asc`; age = floor(now - submitted_at in days). | Returned and verified tabs use their own timestamps. | REQ-023 |
| BR-047 | MER has no automatic completion window, no published question count and no configured pass threshold. Duration is 60 minutes and is display-only. | Never compute a MER deadline or classify MER as overdue; show "Deadline rule pending". | This remains until REQ-044 is confirmed. | REQ-008, REQ-044 |

#### BR-004 formula and worked examples

Definitions:

- `firstExamDate`: the earliest `exam_date` for the student and category, regardless of
  result or status.
- `firstMonthStart`: the first calendar day of the month containing `firstExamDate`.
- `deadline`: the last calendar day of `firstMonthStart + 18 months`.

SQL:

```sql
deadline = (date_trunc('month', first_exam_date) + interval '19 months' - interval '1 day')::date
```

TypeScript (date-only, no timezone drift):

```ts
const [year, month] = firstExamDate.split('-').map(Number);
const deadline = new Date(Date.UTC(year, month - 1 + 19, 0)); // day 0 = last day of the previous month
```

Worked examples:

| First exam date | First month | Deadline | Reason |
| --- | --- | --- | --- |
| 2026-10-20 | October 2026 | 2028-04-30 | October + 18 months = April 2028; last day is the 30th |
| 2026-01-31 | January 2026 | 2027-07-31 | January + 18 months = July 2027 |
| 2026-12-01 | December 2026 | 2028-06-30 | December + 18 months = June 2028 |
| 2027-08-15 | August 2027 | 2029-02-28 | 2029 is not a leap year |
| 2027-11-30 | November 2027 | 2029-05-31 | November + 18 months = May 2029 |

`daysRemaining = floor((deadline - today) / 86,400,000)` using UTC midnights for both
values, where `today` is the Bangkok calendar date. A negative value means overdue. The
value is never used to shift a date; it is only displayed.

#### BR-001 to BR-003 formula

For a category `C`:

```
totalSubjects(C)     = count(active subjects where category_code = C)
verifiedPasses(C)    = count(distinct subject_id
                             where student = S
                               and category = C
                               and status = 'verified'
                               and result = 'pass')
percent(C)           = totalSubjects(C) == 0 ? 0 : round(verifiedPasses(C) / totalSubjects(C) * 100)
```

Example: CPL(A) has 13 subjects, the student has verified passes in 010, 050 and 090 and
one unverified pass in 040. Displayed progress is `3 / 13 · 23%`. The unverified pass does
not change the figure. A second verified pass in 050 does not add a fourth subject.

In-window completion uses the same numerator with the BR-005 date condition. A student can
therefore show 100% lifetime progress but less than 100% in-window progress.

### 6.14.2 Attempt capture and evidence

| Rule | Rule statement | Trigger and decision logic | Exceptions and boundaries | Related |
| --- | --- | --- | --- | --- |
| BR-009 | The combination of student, category, subject and attempt number is unique. | Check in the service; enforce with a unique index. | Correction excludes the current attempt from the check. Database error 23505 maps to `CONFLICT`. | REQ-015 |
| BR-010 | The exam date must be a real calendar date and must not be after today in Asia/Bangkok. | Parse as `YYYY-MM-DD`; compare with the Bangkok today string. | A technical lower bound of 2000-01-01 catches typos. It is not a regulatory rule. | REQ-003 |
| BR-011 | The attempt number is an integer from 1 to 99. | Validate the parsed number; reject fractions, zero and negatives. | There is no hard cap on how many attempts may exist; 99 is a practical field bound. | REQ-003 |
| BR-012 | Score is optional, between 0 and 100 inclusive, with at most two decimal places. | Empty means null. The result is never derived from the score. | MER has no configured threshold; the official result remains manual. | REQ-003, BR-047 |
| BR-013 | The subject must belong to the category, and the category must be assigned to the student or be the original category of a correction. | Validate against the catalogue and the student assignment; enforce a composite foreign key from the attempt to the subject and category. | Removing an exam type after an attempt exists does not invalidate the attempt. | REQ-002, REQ-003 |
| BR-014 | A new attempt is created with status `Awaiting verification`, no reviewer, no review time and no document verification. | Set `submitted_by` and `submitted_at`; `version = 1`. | A resubmission is not a new attempt (BR-020). | REQ-003 |
| BR-015 | A Result Slip is mandatory for every new attempt. | Reject submission when no finalised slip exists. | A correction may retain the existing slip (BR-020). | REQ-003, REQ-005 |
| BR-022 | There is exactly one current slip per attempt. Replacing a slip marks the previous row not current and allocates the next revision number. | Partial unique index on `(attempt_id) where is_current`; `revision_no = max + 1`. | The previous object is retained for staff review; nothing is deleted. | REQ-005, REQ-006 |
| BR-023 | Accepted file types are PDF, PNG, JPEG, WebP and GIF, up to 10 MiB. Magic bytes must match the declared type. SVG and HTML are rejected. | Inspect the stored object before finalisation; delete the quarantine object on failure. | A file that merely renames an extension is rejected by the magic-byte check. | REQ-005 |
| BR-024 | Slips live in a private bucket under UUID paths and are served only through an authorized 60-second signed URL. | No public URL, no bucket listing, no path in the UI, logs or audit. | The signed URL is generated on demand and never stored. | REQ-005, REQ-027 |
| BR-057 | Quarantine objects older than 24 hours and not referenced by a slip row are deleted by the cleanup job. | Daily cron; delete in batches; log counts only. | A referenced object is never deleted. | REQ-005 |
| BR-058 | A signed upload URL is valid for 5 minutes, targets one quarantine path and does not allow overwriting. | Server creates the path with the actor id and a random UUID; finalisation verifies ownership and existence. | An expired upload is retried with a new URL. | REQ-005 |
| BR-059 | A student may create an attempt only for the active student linked to their own account, and only while `feature.student_submission` is enabled. | The service derives the student from `users.student_id` and ignores any submitted student number; the page and upload route check the same flag. | A missing link, archived student, wrong role or flag off returns 403/404 without creating anything. | REQ-046 |
| BR-060 | A student-created attempt starts at `Awaiting verification`. Students cannot verify, return or reopen an attempt. | The insert hard-codes the initial status. Under DC-018 the owning student can resubmit a returned attempt to `Awaiting verification`. | Only staff and administrators record a verification decision. | REQ-046 |
| BR-062 | Only administrators may delete or restore submissions. Deleted submissions retain evidence and prior status. | Check expected version and write the mutation and audit entry together. Filter out deleted rows from operational reads. | Restoring an occupied active identity fails without a mutation. | REQ-047 |

#### BR-011 attempt suggestion

`nextAttempt = max(attempt_no for student, category, subject) + 1`, or `1` when no attempt
exists. The value is prefilled and editable. If the maximum is 99, leave the field empty
and tell the user to review the attempt history; do not silently reuse 99.

### 6.14.3 Verification, corrections and reopen

| Rule | Rule statement | Trigger and decision logic | Exceptions and boundaries | Related |
| --- | --- | --- | --- | --- |
| BR-016 | Approval requires a current slip, all three document checks and status `Awaiting verification`. Return requires status `Awaiting verification` and a non-empty reason. | Evaluate the precondition set for the requested decision; reject otherwise. | Return does not require the checks. Approve does not require a note. | REQ-004 |
| BR-017 | Approval records the reviewer, review time, checks snapshot and `document_verified = true`. | Write in the same transaction as the status change and audit row. | A rejected decision writes nothing except a failed-attempt log. | REQ-004 |
| BR-018 | `Verified` is terminal except for an administrator reopen. A verified record cannot be edited, returned or approved again. | Reject any transition from `Verified` other than reopen. | Reopen is BR-019. | REQ-004, REQ-032 |
| BR-019 | Reopen requires an Administrator, a non-empty reason, a verified status and the expected version. It archives a revision, clears document verification fields and returns the record to awaiting. | Conditional update; revision and audit in one transaction. | Staff cannot reopen. The previous verified state is preserved in the revision. | REQ-032 |
| BR-020 | Resubmission preserves the attempt identity, archives the previous values and slip reference as a revision, resets status to awaiting, clears reviewer fields and stores the correction note. | Allocate `revision_no` sequentially; increment the attempt version; audit. | Staff may resubmit in Phase 1; a student may resubmit only their own returned record when the portal is enabled. | REQ-006 |
| BR-021 | Resubmission re-checks uniqueness excluding the current attempt. | If the new category, subject or attempt collides with another record, reject with a field error. | The slip may be retained or replaced. | REQ-006 |

#### BR-016 state transition table

| From | Event | To | Actor | Side effects |
| --- | --- | --- | --- | --- |
| `Awaiting verification` | Approve | `Verified` | Staff, Administrator | Reviewer, `reviewed_at`, checks snapshot, `document_verified`, audit |
| `Awaiting verification` | Return | `Returned` | Staff, Administrator | `review_note`, notification, audit |
| `Returned` | Resubmit | `Awaiting verification` | Staff (Phase 1), Student (Phase 2) | Revision, reviewer fields cleared, version + 1, audit |
| `Verified` | Reopen | `Awaiting verification` | Administrator | Revision, document verification cleared, version + 1, audit |
| Any | Any other event | Rejected | - | No data change; `INVALID_TRANSITION` |

`version` increments on every mutation. A decision carries the expected version; a
conditional update returning zero rows is resolved by re-reading the status: a status
change yields `INVALID_TRANSITION`, an unchanged status yields `STALE_VERSION`.

### 6.14.4 Identity, access and security

| Rule | Rule statement | Trigger and decision logic | Exceptions and boundaries | Related |
| --- | --- | --- | --- | --- |
| BR-027 | The student number is immutable after creation. | The edit form renders it read-only; the service ignores or rejects a changed value. | An incorrect number must be corrected by archiving and creating a new record, with an audit note. | REQ-001 |
| BR-028 | Student numbers and emails are unique, compared case-insensitively. | Use `citext` columns or `lower()` unique indexes; check before insert and rely on the index. | The current record is excluded from the edit uniqueness check. | REQ-001 |
| BR-029 | Emails are trimmed and lowercased before validation, storage and comparison. | Normalise at the schema boundary. | Display uses the stored lowercase value. | REQ-001 |
| BR-030 | Students are archived, not deleted. Archived students are excluded from active lists and dashboard counts but remain readable. | Set `status='archived'` and `archived_at`; restore clears both. | No reactivation of a hard-deleted record exists because hard delete does not exist. | REQ-001, REQ-029 |
| BR-031 | Hard delete is forbidden for students, attempts, slips, revisions and audit rows. | DC-019 permits administrators to soft-delete submissions. Database permissions and an append-only trigger protect audit. | Quarantine cleanup deletes only unreferenced temporary objects. | REQ-029, REQ-047 |
| BR-032 | The permission matrix in section 6.5 is authoritative. Every server action re-checks role and ownership. | Policy module; deny by default. | Hiding a control is never sufficient. | REQ-014 |
| BR-033 | An administrator cannot deactivate or demote their own account, and the last active administrator cannot be removed. | Count active administrators inside the transaction; reject self-targeted removal. | Another administrator may reset the owner's password. | REQ-024 |
| BR-034 | Passwords are 12-128 characters, must not equal the email or name, and are hashed with Argon2id (memory 19,456 KiB, time cost 2, parallelism 1). | Validate length and equality; hash with the approved parameters; never store or log plaintext. | No composition rules are imposed beyond length. | REQ-018 |
| BR-035 | Sign-in allows 5 failures per email and 20 per IP in 15 minutes. Errors are generic. | Sliding window in `rate_limit_events`; reset the email counter after success. | A throttled response states the retry window but not whether the account exists. | REQ-018 |
| BR-036 | Sessions last 8 hours, roll every 15 minutes of activity, and are revalidated against the database on every request. | JWT session with `httpOnly`, `secure` in production, `sameSite=lax`; reject inactive accounts. | An expired session redirects to sign-in with a notice. | REQ-018 |
| BR-037 | An account with `must_change_password` can access only the profile password form until the change succeeds. | Layout gate plus action guard. | Sign-out remains available. | REQ-034 |
| BR-038 | Verification decisions and resubmissions use optimistic concurrency on `exam_attempts.version`. | Conditional update with `where id = $1 and version = $2`; zero rows resolved as in BR-016. | The client must reload before retrying. | REQ-025 |
| BR-039 | Every mutation writes an audit entry in the same transaction. The audit table rejects update and delete. | Service writes actor, action, entity, before/after (sanitised), request ID. | Failed validations do not write audit rows; they are logged instead. | REQ-020 |
| BR-048 | In Phase 1, staff may correct and resubmit returned records because the student portal is disabled. | The service allows staff for `status='returned'`; the action is audited. | When the portal is enabled, staff retain this ability. | REQ-037 |
| BR-049 | In Phase 2, a student may read, submit for and correct only the record linked to their account. | Ownership check in the service; return 404 for another student's identifier. | Staff access is unchanged. | REQ-042, REQ-046 |
| BR-050 | A successful return creates exactly one in-app notification for the student. Read marking is allowed only for the notification recipient. | Insert the notification in the same transaction as the status change; repeated submits are prevented by the conditional update. | The email channel is `not_configured` in Phase 1 and no email is sent. A later return of the same record creates a new notice. | REQ-016, REQ-033 |
| BR-053 | Deactivating an account invalidates access on the next request even if a JWT is still valid. | Each request reads `is_active` from the database. | Reactivation restores access without a new password. | REQ-024 |
| BR-054 | Unauthenticated requests return 401 or redirect; wrong-role requests return 403; out-of-scope identifiers return 404. | Distinguish at the boundary; never leak existence. | Feature-disabled routes return the not-found screen. | REQ-014 |
| BR-061 | Staff/administrator and student sign-in are separate pages. A credential may create a session only on the page whose audience matches its role. | Pass `audience` from the page; the Auth.js `authorize` callback rejects a mismatch with a page-specific code and creates no session. | The legacy `/sign-in?student=1` URL redirects to `/student/sign-in`. A student page requires the student portal flag. | REQ-014, REQ-018, REQ-042 |

### 6.14.5 Reporting and interface

| Rule | Rule statement | Trigger and decision logic | Exceptions and boundaries | Related |
| --- | --- | --- | --- | --- |
| BR-025 | CSV files use UTF-8 with BOM, CRLF line endings, every cell quoted, embedded quotes doubled, and a leading apostrophe for any cell whose first non-space character is `=`, `+`, `-`, `@`, tab or carriage return. | Build rows through one helper; never concatenate raw values. | The apostrophe is data, not a formula; it must survive in Excel. | REQ-011 |
| BR-026 | The monthly CSV contains the fixed column list and is sorted by exam date, student number, subject code and attempt number ascending. The filename is `TIF-exam-report-YYYY-MM.csv` or `TIF-exam-report-all-months.csv`. | Deterministic query order; `Content-Disposition` attachment. | An empty month still produces a header row. | REQ-011 |
| BR-041 | Search requires at least 2 characters and debounces 300 ms. | Shorter input clears the query. | The server still validates length. | REQ-021 |
| BR-042 | Lists use 25 rows (students, queue, accounts, notifications) or 50 rows (records, audit) with a hard maximum of 100. | Page and page size are validated; out-of-range pages return an empty page with the correct total. | The CSV export is not paginated. | REQ-021 |
| BR-043 | Sorting is limited to the whitelist per screen. | Unknown sort fields fall back to the default without error. | `aria-sort` reflects the active column. | REQ-021 |
| BR-051 | The catalogue version is stored in `system_settings` and displayed on the catalogue and CSV. Changes are reviewed seed migrations. | No UI editing. | An absent version displays "Not recorded". | REQ-035 |
| BR-052 | External links open in a new tab with `rel="noopener noreferrer"`. | The destination host is visible as text. | No credentials are stored. | REQ-013 |
| BR-055 | Every export writes an audit entry with actor, report type, filters and row count. | Written when the export is accepted; a failed export is logged without a false success audit. | No export on an unauthenticated route. | REQ-026 |
| BR-056 | Logs contain no passwords, hashes, slip contents, full emails, tokens, signed URLs or student notes. | Log identifiers as opaque ids; hash email if correlation is required. | Request IDs and error codes are allowed. | REQ-030 |

### 6.14.6 CSV column contract

| Order | Column | Source | Format |
| --- | --- | --- | --- |
| 1 | Report period | filter | `YYYY-MM` or `All months` |
| 2 | Student ID | `students.student_number` | text |
| 3 | Student name | `students.full_name` | text |
| 4 | Registered course | course lookup | text |
| 5 | Exam category | `exam_attempts.category_code` | `CPL(A)` |
| 6 | Subject code | `subjects.code` | text |
| 7 | Subject name | `subjects.name` | text |
| 8 | Exam date | `exam_date` | `YYYY-MM-DD` |
| 9 | Attempt | `attempt_no` | integer |
| 10 | Result | `result` | `Pass` / `Fail` |
| 11 | Score (%) | `score` | `82.50` or empty |
| 12 | Verification status | `status` | `Verified` / `Awaiting verification` / `Returned` |
| 13 | Result Slip filename | current slip | sanitised filename or empty |
| 14 | Reviewer | reviewer name | text or empty |
| 15 | Verified at | `reviewed_at` | `YYYY-MM-DD HH:mm` in Asia/Bangkok or empty |
| 16 | Notes | review note | text or empty |
| 17 | Catalogue version | `system_settings` | text |

### 6.14.7 Time and display contract

- Date-only values never become JavaScript `Date` objects in business logic; they remain
  `YYYY-MM-DD` strings and are compared lexicographically.
- `todayInBangkok()` uses `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' })`.
- Deadline arithmetic uses `Date.UTC` midnights, never local constructors.
- Display dates use `Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short',
  year: 'numeric', timeZone: 'UTC' })` on a UTC midnight, producing `dd MMM yyyy`.
- Timestamps are stored as `timestamptz`, formatted for `Asia/Bangkok` at the edge, and
  labelled with the timezone in table captions where a column contains times.

---

## 6.15 DATA MODEL

Database: PostgreSQL 15+ on Neon, `ap-southeast-1`. Access is exclusively through the
Next.js server using Drizzle ORM and the `postgres` driver with `prepare: false` against
the Neon pooler. Migrations connect directly (DC-021).

Conventions:

- Identifiers are `snake_case`; tables are plural; primary keys are `uuid` generated by
  `gen_random_uuid()` unless an identity column is stated.
- Every table has `created_at timestamptz not null default now()`; mutable tables also
  have `updated_at timestamptz not null default now()` maintained by a shared trigger.
- Calendar dates use `date` and travel as `YYYY-MM-DD` strings.
- Foreign keys are mandatory. No `on delete cascade` for students, attempts, slips,
  revisions, notifications or audit. Hard delete is forbidden for those tables.
- Extensions: `pgcrypto` (UUIDs), `citext` (case-insensitive identifiers and emails),
  `pg_trgm` (name search indexes).
- Enumerated values are database enums where the set is stable; exam categories and
  subjects are lookup tables because they carry metadata and change by migration.

### 6.15.1 Enumerated types

| Enum | Values | Notes |
| --- | --- | --- |
| `user_role` | `admin`, `staff`, `student` | `student` exists for Phase 2 but cannot sign in while the flag is off |
| `student_status` | `active`, `archived` | No deleted state |
| `attempt_result` | `pass`, `fail` | Official result only |
| `attempt_status` | `awaiting_verification`, `verified`, `returned` | UI labels are title case |
| `revision_action` | `returned`, `resubmitted`, `reopened` | Why the snapshot was taken |
| `notification_type` | `result_returned`, `account_created`, `password_reset`, `account_role_changed`, `account_deactivated`, `system` | Extensible by migration |
| `notification_channel` | `in_app`, `email` | Email is not enabled in Phase 1 |
| `delivery_status` | `pending`, `delivered`, `sent`, `failed`, `skipped`, `not_configured` | `sent` applies only to email |

### 6.15.2 Entity summary

| Entity | Table | Purpose | Approx. rows (3 years) | Delete policy |
| --- | --- | --- | --- | --- |
| ENT-001 | `users` | Staff, admin and future student accounts | 20 | Deactivate, never delete |
| ENT-002 | `students` | Student registry | 1,000 | Archive, never delete |
| ENT-003 | `training_courses` | Controlled course list | 6 | Seed migration only |
| ENT-004 | `exam_categories` | Five exam categories | 5 | Seed migration only |
| ENT-005 | `subjects` | Subject catalogue per category | 43 | Seed migration only |
| ENT-006 | `student_exam_types` | Assigned categories per student | 2,500 | Assignment may be removed |
| ENT-007 | `exam_attempts` | One row per exam attempt | 8,000 | Never delete |
| ENT-008 | `result_slips` | Private evidence metadata | 10,000 | Never delete |
| ENT-009 | `attempt_revisions` | Previous states and slip references | 2,000 | Never delete |
| ENT-010 | `audit_log` | Append-only change history | 50,000 | Never delete |
| ENT-011 | `notifications` | In-app and future email notices | 5,000 | Never delete by users |
| ENT-012 | `system_settings` | Catalogue version and feature flags | 20 | Update only |
| ENT-013 | `rate_limit_events` | Login and export throttling | Transient | Cleanup after 24 hours |

### 6.15.3 ENT-001 — users

Purpose: authenticate staff, administrators and (Phase 2) students. Related: REQ-018,
REQ-024, REQ-034, REQ-039.

| Field | Type | Null | Default | Validation and meaning |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `name` | `text` | No | - | 1-150 characters; display name |
| `email` | `citext` | No | - | Unique, lowercased, valid address |
| `password_hash` | `text` | No | - | Argon2id encoded hash; never logged or returned |
| `role` | `user_role` | No | `staff` | Permission scope |
| `is_active` | `boolean` | No | `true` | `false` invalidates access on the next request |
| `must_change_password` | `boolean` | No | `true` | Forces the password gate |
| `student_id` | `uuid` | Yes | null | Set only for role `student`; FK to students |
| `last_login_at` | `timestamptz` | Yes | null | Updated on successful sign-in |
| `created_by` | `uuid` | Yes | null | FK to users, `on delete set null` |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Keys, constraints and indexes:

- PK `users_pkey (id)`; unique `users_email_key (email)`.
- FK `users_student_id_fkey` to `students(id)` `on delete restrict`.
- FK `users_created_by_fkey` to `users(id)` `on delete set null`.
- Check: `(role = 'student' and student_id is not null) or (role <> 'student' and student_id is null)`.
- Partial unique index `users_student_id_unique on users(student_id) where student_id is not null`.
- Indexes on `role`, `is_active`.
- Ownership: an account belongs to the organisation; only administrators manage it. A user
  may change only their own password.
- Delete: no delete path. Deactivation preserves audit references (audit stores snapshots,
  not foreign keys).

### 6.15.4 ENT-002 — students

Purpose: the authoritative student record. Related: REQ-001, REQ-017, REQ-029.

| Field | Type | Null | Default | Validation and meaning |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key; used in URLs only internally |
| `student_number` | `citext` | No | - | Unique, 1-40, immutable after creation |
| `full_name` | `text` | No | - | 1-150 characters; Thai or English |
| `email` | `citext` | No | - | Unique, lowercased, valid |
| `course_code` | `text` | No | - | FK to `training_courses(code)` |
| `aspeq_username` | `text` | Yes | null | Max 150; never a password |
| `status` | `student_status` | No | `active` | Active or archived |
| `archived_at` | `timestamptz` | Yes | null | Set on archive, cleared on restore |
| `created_by` | `uuid` | Yes | null | FK to users, `on delete set null` |
| `updated_by` | `uuid` | Yes | null | FK to users, `on delete set null` |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Keys, constraints and indexes:

- PK `students_pkey (id)`; unique `students_student_number_key`, `students_email_key`.
- FK `students_course_code_fkey` to `training_courses(code)` `on update cascade`
  `on delete restrict`.
- Check: `(status = 'archived' and archived_at is not null) or (status = 'active' and archived_at is null)`.
- Indexes: `students_status_idx`, `students_course_idx`, GIN trigram indexes on
  `full_name` and on `student_number::text` for search.
- Ownership: organisation-owned; administrators write, staff read.
- Delete: none. Archive only.

### 6.15.5 ENT-003 — training_courses

Purpose: controlled course list used by the student form. Related: REQ-001.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `code` | `text` | No | - | Primary key, stable identifier |
| `name` | `text` | No | - | Display name |
| `is_active` | `boolean` | No | `true` | Inactive courses are not offered |
| `sort_order` | `integer` | No | `0` | Display order |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Seed values: `PPL`; `CPL/IR integrated with ATPL knowledge`; `CPL/IR integrated (CPL + IR
Knowledge)`; `CPL Modular`; `IR Modular`; `ME Modular`.

Keys: PK `training_courses_pkey (code)`; index on `(is_active, sort_order)`.
Delete: restricted while referenced; changes by seed migration only.

### 6.15.6 ENT-004 — exam_categories

Purpose: the five CAAT knowledge exam categories. Related: REQ-002, REQ-035.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `code` | `text` | No | - | Primary key, exact label (`ATPL(A)`, `CPL(A)`, `IR(A)`, `PPL(A)`, `MER`) |
| `name` | `text` | No | - | Human-readable name |
| `is_active` | `boolean` | No | `true` | - |
| `sort_order` | `integer` | No | `0` | Display order |
| `source_reference` | `text` | Yes | null | Catalogue source label |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Keys: PK `exam_categories_pkey (code)`; index `(is_active, sort_order)`.
Delete: restricted; seed migration only.

### 6.15.7 ENT-005 — subjects

Purpose: subjects per category; drives progress denominators and attempt validity.
Related: REQ-002.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `category_code` | `text` | No | - | FK to `exam_categories(code)` |
| `code` | `text` | No | - | Subject code, unique within the category |
| `name` | `text` | No | - | Subject name |
| `sort_order` | `integer` | No | `0` | Display order |
| `is_active` | `boolean` | No | `true` | Drives the progress denominator |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Keys, constraints and indexes:

- PK `subjects_pkey (id)`.
- Unique `subjects_category_code_code_key (category_code, code)`.
- Unique `subjects_id_category_code_key (id, category_code)` to support the composite FK
  from attempts.
- FK to categories `on delete restrict`.
- Index `subjects_category_sort_idx (category_code, sort_order)`.
- Delete: restricted; seed migration only.

### 6.15.8 ENT-006 — student_exam_types

Purpose: many-to-many assignment of categories to a student. Related: REQ-001, REQ-006.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `student_id` | `uuid` | No | - | FK to students `on delete restrict` |
| `category_code` | `text` | No | - | FK to categories `on delete restrict` |
| `assigned_at` | `timestamptz` | No | `now()` | When assigned |
| `assigned_by` | `uuid` | Yes | null | FK to users `on delete set null` |

Keys: PK `(student_id, category_code)`; index `student_exam_types_category_idx`.
Delete: a join row may be removed when an exam type is unassigned; attempts are unaffected.

### 6.15.9 ENT-007 — exam_attempts

Purpose: one row per official exam attempt, with verification state and evidence linkage.
Related: REQ-003, REQ-004, REQ-006, REQ-009, REQ-025.

| Field | Type | Null | Default | Validation and meaning |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `student_id` | `uuid` | No | - | FK to students `on delete restrict` |
| `category_code` | `text` | No | - | FK to categories `on delete restrict` |
| `subject_id` | `uuid` | No | - | FK to subjects; must belong to the category |
| `exam_date` | `date` | No | - | Calendar date, not in the future |
| `attempt_no` | `smallint` | No | - | Integer 1-99 |
| `result` | `attempt_result` | No | - | `pass` or `fail` |
| `score` | `numeric(5,2)` | Yes | null | 0.00-100.00 |
| `status` | `attempt_status` | No | `awaiting_verification` | Decision state |
| `review_note` | `text` | Yes | null | Return reason or approval note, max 2,000 |
| `submitted_by` | `uuid` | Yes | null | FK to users `on delete set null` |
| `submitted_at` | `timestamptz` | No | `now()` | Queue age basis |
| `reviewed_by` | `uuid` | Yes | null | FK to users `on delete set null` |
| `reviewed_at` | `timestamptz` | Yes | null | Last decision time |
| `student_note` | `text` | Yes | null | Correction note, max 2,000 |
| `resubmitted_at` | `timestamptz` | Yes | null | Last resubmission |
| `document_verified` | `boolean` | No | `false` | Approval evidence flag |
| `document_verified_by` | `uuid` | Yes | null | FK to users `on delete set null` |
| `document_verified_at` | `timestamptz` | Yes | null | Approval evidence time |
| `document_checks` | `jsonb` | Yes | null | Snapshot of the three checks |
| `version` | `integer` | No | `1` | Optimistic concurrency |
| `created_at` | `timestamptz` | No | `now()` | - |
| `updated_at` | `timestamptz` | No | `now()` | Trigger maintained |

Keys, constraints and indexes:

- PK `exam_attempts_pkey (id)`.
- Unique `exam_attempts_identity_key (student_id, category_code, subject_id, attempt_no)`.
- Foreign keys: student, category, subject, users (three reviewer/submitter columns).
- Composite FK `(subject_id, category_code)` references `subjects(id, category_code)` so a
  subject cannot be recorded under the wrong category.
- Checks: `attempt_no between 1 and 99`; `score is null or (score >= 0 and score <= 100)`.
- Partial check (optional, service is authoritative): `status = 'verified'` requires
  `reviewed_by`, `reviewed_at`, `document_verified = true`; `status = 'returned'`
  requires a non-empty `review_note`.
- Indexes: `(student_id, category_code, exam_date)`, `(status, submitted_at)`,
  `(exam_date)`, `(reviewed_by)`, `(subject_id)`.
- Delete: never. No cascade from students; archiving a student keeps attempts.

### 6.15.10 ENT-008 — result_slips

Purpose: metadata for each stored private document version. Related: REQ-005, REQ-027.

| Field | Type | Null | Default | Validation and meaning |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `attempt_id` | `uuid` | No | - | FK to attempts `on delete restrict` |
| `revision_no` | `integer` | No | `1` | Sequential per attempt |
| `storage_key` | `text` | No | - | Private object path, unique |
| `original_filename` | `text` | No | - | Sanitised display name |
| `mime_type` | `text` | No | - | Declared and sniffed type |
| `size_bytes` | `bigint` | No | - | Greater than 0 and at most 10,485,760 |
| `checksum_sha256` | `text` | No | - | Integrity check |
| `uploaded_by` | `uuid` | Yes | null | FK to users `on delete set null` |
| `uploaded_at` | `timestamptz` | No | `now()` | - |
| `is_current` | `boolean` | No | `true` | Exactly one per attempt |
| `created_at` | `timestamptz` | No | `now()` | - |

Keys, constraints and indexes:

- PK `result_slips_pkey (id)`.
- Unique `result_slips_attempt_revision_key (attempt_id, revision_no)`.
- Unique `result_slips_storage_key_key (storage_key)`.
- Partial unique `result_slips_one_current_key on (attempt_id) where is_current`.
- Check `size_bytes > 0 and size_bytes <= 10485760`.
- Index `result_slips_attempt_idx (attempt_id, revision_no)`.
- Delete: never. Replaced slips are marked `is_current = false`; the object remains.

### 6.15.11 ENT-009 — attempt_revisions

Purpose: immutable snapshot of a previous attempt state and slip reference. Related:
REQ-006, REQ-032.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `attempt_id` | `uuid` | No | - | FK to attempts `on delete restrict` |
| `revision_no` | `integer` | No | - | Sequential per attempt |
| `snapshot` | `jsonb` | No | - | Previous values, excluding secrets |
| `previous_slip_id` | `uuid` | Yes | null | FK to result_slips `on delete set null` |
| `action` | `revision_action` | No | - | Why archived |
| `actor_user_id` | `uuid` | Yes | null | FK to users `on delete set null` |
| `actor_role` | `text` | No | - | Snapshot of the actor's role |
| `reason` | `text` | Yes | null | Return or reopen reason, or student note |
| `created_at` | `timestamptz` | No | `now()` | - |

Keys: PK; unique `(attempt_id, revision_no)`; index `(attempt_id, created_at)`.
Delete: never.

### 6.15.12 ENT-010 — audit_log

Purpose: append-only record of every mutation. Related: REQ-020, REQ-026.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `id` | `bigint` | No | identity | Primary key |
| `request_id` | `text` | No | - | Correlates with logs |
| `actor_user_id` | `uuid` | Yes | null | No FK, so history survives account changes |
| `actor_email` | `text` | Yes | null | Snapshot for human investigation |
| `actor_role` | `text` | Yes | null | Snapshot |
| `action` | `text` | No | - | Stable action key (`attempt.verified`) |
| `entity_type` | `text` | No | - | `student`, `attempt`, `account`, `report` |
| `entity_id` | `text` | No | - | Entity identifier |
| `summary` | `text` | No | - | One-line human summary, no PII beyond the record |
| `before` | `jsonb` | Yes | null | Sanitised previous values |
| `after` | `jsonb` | Yes | null | Sanitised new values |
| `created_at` | `timestamptz` | No | `now()` | - |

Keys and indexes: identity PK; `(created_at desc)`, `(actor_user_id)`,
`(entity_type, entity_id)`, `(action)`.
Protection: a trigger raises an exception on `UPDATE` or `DELETE`; the application role
has `INSERT` and `SELECT` only.
Delete: impossible by design. Retention is at least three years.

### 6.15.13 ENT-011 — notifications

Purpose: durable in-app notices and a future email outbox. Related: REQ-016, REQ-033,
REQ-043.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary key |
| `type` | `notification_type` | No | - | - |
| `channel` | `notification_channel` | No | `in_app` | Email is not enabled |
| `recipient_user_id` | `uuid` | Yes | null | FK to users `on delete set null` |
| `student_id` | `uuid` | Yes | null | FK to students `on delete restrict` |
| `attempt_id` | `uuid` | Yes | null | FK to attempts `on delete restrict` |
| `to_email` | `citext` | Yes | null | Snapshot for future email |
| `subject` | `text` | No | - | Max 200 |
| `body` | `text` | No | - | Max 4,000; no signed URLs |
| `delivery_status` | `delivery_status` | No | `pending` | Email only updates this |
| `error` | `text` | Yes | null | Provider error, no secrets |
| `read_at` | `timestamptz` | Yes | null | Recipient only |
| `created_at` | `timestamptz` | No | `now()` | - |
| `sent_at` | `timestamptz` | Yes | null | Email only |

Keys: PK; indexes `(recipient_user_id, read_at)`, `(student_id, created_at)`,
`(attempt_id)`, `(delivery_status)`.
Check: at least one of `recipient_user_id`, `student_id` or `to_email` is present.
Delete: no user delete; retention proposal in 6.15.17.

### 6.15.14 ENT-012 — system_settings

Purpose: versioned operational settings and feature flags. Related: REQ-035, REQ-042.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `key` | `text` | No | - | Primary key |
| `value` | `jsonb` | No | - | Typed by the reading service |
| `updated_by` | `uuid` | Yes | null | FK to users `on delete set null` |
| `updated_at` | `timestamptz` | No | `now()` | - |

Seed keys: `catalogue.version` = `"ASPEQ R08, November 2024"`;
`catalogue.effective_date` = `"2024-11-01"`;
`feature.student_portal` = `false`;
`feature.email_delivery` = `false`.

### 6.15.15 ENT-013 — rate_limit_events

Purpose: DB-backed throttling without extra infrastructure. Related: REQ-018, REQ-026.

| Field | Type | Null | Default | Validation |
| --- | --- | --- | --- | --- |
| `id` | `bigint` | No | identity | Primary key |
| `bucket` | `text` | No | - | Hash of action, email and IP as applicable |
| `occurred_at` | `timestamptz` | No | `now()` | - |

Index `(bucket, occurred_at)`. Rows older than 24 hours are deleted by the cleanup job.
This table is operational and may be pruned; it is not an audit record.

### 6.15.16 Relationships

- `users` 0..1 to 1 `students` for the Phase 2 student account; `students` has many
  `exam_attempts`, `student_exam_types` and `notifications`.
- `exam_categories` 1 to many `subjects`; many to many with `students` through
  `student_exam_types`.
- `training_courses` 1 to many `students`; a course change updates the student's course
  reference but does not rewrite history.
- `exam_attempts` 1 to many `result_slips` with exactly one current row; 1 to many
  `attempt_revisions`; 1 to many `notifications`.
- `audit_log` has no foreign keys by design; identifiers and actor snapshots are stored
  as values.

```mermaid
erDiagram
    TRAINING_COURSES ||--o{ STUDENTS : "course"
    STUDENTS ||--o{ STUDENT_EXAM_TYPES : "assigned"
    EXAM_CATEGORIES ||--o{ STUDENT_EXAM_TYPES : "assigns"
    EXAM_CATEGORIES ||--o{ SUBJECTS : "contains"
    STUDENTS ||--o{ EXAM_ATTEMPTS : "records"
    EXAM_CATEGORIES ||--o{ EXAM_ATTEMPTS : "categorises"
    SUBJECTS ||--o{ EXAM_ATTEMPTS : "subject"
    EXAM_ATTEMPTS ||--o{ RESULT_SLIPS : "evidence"
    EXAM_ATTEMPTS ||--o{ ATTEMPT_REVISIONS : "history"
    STUDENTS ||--o{ NOTIFICATIONS : "receives"
    EXAM_ATTEMPTS ||--o{ NOTIFICATIONS : "refers"
    USERS ||--o| STUDENTS : "student account"
```

### 6.15.17 Catalogue seed

Categories: `ATPL(A)`, `CPL(A)`, `IR(A)`, `PPL(A)`, `MER`.

`ATPL(A)` and `CPL(A)` share 13 subjects:

| Code | Name |
| --- | --- |
| 010 | Air Law |
| 021 | Airframe / Systems / Power Plant |
| 022 | Aircraft General Knowledge - Instrumentation |
| 031 | Mass and Balance |
| 032 | Performance (A) |
| 033 | Flight Planning and Monitoring |
| 040 | Human Performance |
| 050 | Meteorology |
| 061 | General Navigation |
| 062 | Radio Navigation |
| 071 | Operational Procedures |
| 081 | Principles of Flight (A) |
| 090 | Communications |

`IR(A)` has 7 subjects: 010, 022, 033, 040, 050, 062, 090 (same names).

`PPL(A)` has 9 subjects: 010 Air Law; 020 Aircraft General Knowledge (A); 030 Flight
Planning and Performance (A); 040 Human Performance; 050 Meteorology; 060 Navigation (A);
070 Operational Procedures (A); 081 Principles of Flight (A); 090 Communications.

`MER` has 1 item: code `MER`, name `Multi-engine rating`.

The seed is idempotent, runs by migration, and records the source version in
`system_settings`. Subject rows are per category, so ATPL(A) and CPL(A) have distinct ids
for the same code.

### 6.15.18 Index strategy and query patterns

| Query | Pattern | Index |
| --- | --- | --- |
| Student list | `status`, `course_code`, `order by full_name`, limit/offset | `(status)`, `(course_code)`, GIN trigram on `full_name` |
| Student search | `full_name ILIKE`, `student_number::text ILIKE` | GIN trigram on both |
| Profile attempts | `student_id = ? order by exam_date desc` | `(student_id, category_code, exam_date)` |
| Queue | `status = 'awaiting_verification' order by submitted_at` | `(status, submitted_at)` |
| Records filter | `exam_date between ?`, `category`, `status` | `(exam_date)`, `(status, submitted_at)`, `(subject_id)` |
| Progress | `student_id`, `category`, `status`, `result` | `(student_id, category_code, exam_date)` |
| Compliance first attempt | `min(exam_date)` grouped by student and category | same composite index |
| Audit | `order by created_at desc` plus filters | `(created_at desc)`, `(actor_user_id)`, `(entity_type, entity_id)` |
| Notifications | `recipient_user_id`, `read_at` | `(recipient_user_id, read_at)` |
| Slip lookup | `attempt_id`, `is_current` | partial unique on `(attempt_id) where is_current` |

All list queries are bounded and use keyset or limit/offset with a maximum page size. The
CSV export uses a cursor over the same index and never loads the full table into memory.

### 6.15.19 Migration and recovery

- Generate with `npx drizzle-kit generate`; review the SQL; commit it.
- Apply with `npx drizzle-kit migrate` using the direct connection, before the app deploy.
- Use expand/contract for renames and removals: add the new structure, backfill, switch
  the code, then remove the old structure in a later release.
- Never edit a migration that has been applied to a shared environment.
- Every destructive change requires a verified backup and a change-log entry.
- Rollback is forward-first: deploy the previous application version and, where possible,
  apply a corrective migration. Supabase point-in-time recovery is the last resort.
- The seed script is idempotent and safe to re-run; it never deletes user data.

### 6.15.20 Retention (proposed, pending approval)

These defaults are proposed and must be confirmed by the owner (OQ-10):

| Data | Retention | Behaviour |
| --- | --- | --- |
| Students and attempts | Life of the training record | Archive only |
| Result Slips | Life of the attempt plus any regulatory retention | Private, never deleted by users |
| Revisions | Life of the attempt | Append-only |
| Audit log | At least 3 years | Append-only, then archive by policy |
| Notifications | 2 years | May be pruned by an approved job |
| Rate-limit events | 24 hours | Automatic cleanup |
| Quarantine objects | 24 hours | Automatic cleanup |

---

## 6.16 API AND SERVER ACTION CONTRACTS

Transaction requirements are stated per mutation; the global invalidation matrix is
6.16.29. Every mutation is a Server Action unless the operation is a file transfer, a CSV
stream, authentication, a health probe, a cron job or the student portal switch (API-026).
Route Handlers exist only for those cases. Every action and route authorizes independently; a layout check is never sufficient.

### 6.16.1 Result type and error codes

```ts
type ErrorCode =
  | "UNAUTHENTICATED" | "SESSION_EXPIRED" | "ACCOUNT_DISABLED" | "FORBIDDEN"
  | "NOT_FOUND" | "VALIDATION_ERROR" | "CONFLICT" | "STALE_VERSION"
  | "INVALID_TRANSITION" | "FILE_TOO_LARGE" | "UNSUPPORTED_FILE_TYPE"
  | "UPLOAD_EXPIRED" | "RATE_LIMITED" | "FEATURE_DISABLED" | "INTERNAL";

type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: {
      code: ErrorCode;
      message: string;
      fieldErrors?: Record<string, string[]>;
      requestId: string;
    } };
```

Rules:

- Expected failures return `ok: false`; they never throw across the action boundary.
- `message` is safe for display and never contains SQL, paths, hashes or stack traces.
- `fieldErrors` keys match the form field names in section 6.12.
- `INTERNAL` always logs the real error with the same `requestId`.
- Route handlers return JSON errors with `{ error: { code, message, requestId } }`.

### 6.16.2 API-001 — Credentials sign-in

- Type: Auth.js Credentials provider `authorize` callback, invoked by API-023.
- Caller: anonymous browser.
- Input: `email: string` (trim, lowercase, max 254), `password: string` (1-128),
  `audience: "staff" | "student"` (default `staff`).
- Authentication: none before the call.
- Authorization: account `is_active = true`; the role must match `audience` (DC-013); a
  student also requires the student portal flag.
- Processing: apply the email and IP rate limits; load the account; verify Argon2id; reset
  the failure counter; reject a role/audience mismatch with a specific code without
  creating a session; check the student portal flag; update `last_login_at`; return
  `{ id, email, name, role }`.
- Output: an Auth.js user, `null`, or a `CredentialsSignin` code.
- Errors: `null` for any credential or status failure; `wrong_portal_staff` for a student
  on SCR-001; `wrong_portal_student` for a staff/administrator on SCR-022;
  `student_portal_disabled` when the student portal is off. A throttled attempt returns
  `null` and records a throttle event. A wrong-portal attempt does not count as a password
  failure.
- Side effects: login attempt row; last login timestamp; structured log without PII.
- Transaction: not required. Idempotency: repeated submissions are naturally rejected or
  allowed again after the rate window.

### 6.16.3 API-002 — Sign out

- Type: Server Action `signOutAction`.
- Input: none. Authentication: session. Authorization: any role.
- Processing: Auth.js sign-out; clear the session cookie.
- Output: redirect to `/sign-in` for staff and administrators, `/student/sign-in` for
  students (DC-013).
- Errors: `INTERNAL` only; the client stays signed in.
- Cache: no revalidation. Idempotent.

### 6.16.4 API-003 — createStudentAction

- Input (`studentCreateSchema`): `studentNumber` (trim, 1-40), `fullName` (trim, 1-150),
  `email` (trim, lowercase, valid, max 254), `courseCode` (active course),
  `examTypes` (non-empty array of active category codes), `aspeqUsername` (optional, max 150).
- Authentication and authorization: `requireRole("admin")`.
- Processing: normalise; validate; check uniqueness of number and email; insert student;
  insert `student_exam_types`; write audit `student.created`; return the new number.
- Output: `{ id: string; studentNumber: string }`.
- Errors: `VALIDATION_ERROR` with field errors; `CONFLICT` for a duplicate number or email;
  `FORBIDDEN` for staff; `INTERNAL`.
- Database: one transaction; unique indexes as the final guard.
- Side effects: audit row; `revalidatePath("/students")`, `/dashboard`.
- Idempotency: a repeated submission conflicts on the unique keys.

### 6.16.5 API-004 — updateStudentAction

- Input (`studentUpdateSchema`): `studentId`, `fullName`, `email`, `courseCode`,
  `examTypes`, `aspeqUsername`.
- Authentication and authorization: `requireRole("admin")`; the student must exist.
- Processing: validate; check email uniqueness excluding the student; update fields;
  replace the exam-type set in the same transaction; write audit `student.updated` with
  before/after; return the student number.
- Output: `{ studentNumber: string }`.
- Errors: `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `FORBIDDEN`, `INTERNAL`.
- Cache: revalidate the profile, the list and the dashboard.
- Note: `studentNumber` is ignored if supplied; the service rejects a changed value.

### 6.16.6 API-005 — archiveStudentAction

- Input: `{ studentId: uuid }`.
- Authorization: `requireRole("admin")`.
- Processing: set `status='archived'`, `archived_at=now()` if active; write audit
  `student.archived`; return the number.
- Output: `{ studentNumber: string }`.
- Errors: `NOT_FOUND`, `INVALID_TRANSITION` (already archived, treated as a no-op success
  with a message), `FORBIDDEN`, `INTERNAL`.
- Cache: revalidate the list, profile and dashboard.
- Idempotency: archiving an archived student returns success without a second audit row.

### 6.16.7 API-006 — createAttemptAction / createOwnAttemptAction

- Input (`attemptCreateSchema`): `studentId`, `categoryCode`, `subjectId`, `examDate`
  (`YYYY-MM-DD`), `attemptNo` (1-99), `result` (`pass`/`fail`), `score` (optional 0-100),
  `note` (optional max 2,000), `uploadKey` (opaque signed key), `originalFilename`,
  `mimeType`, `sizeBytes`.
- Authentication and authorization: `requireRole("staff","admin")`, or `requireRole("student")`
  for an own submission when `feature.student_submission` is enabled (DC-012). Student must
  be active; category must be assigned; subject must belong to the category. For a student
  actor the student number is derived from `users.student_id`; a submitted value is ignored.
- Processing:
  1. Verify the upload key signature, actor, path, age (at most 5 minutes) and single-use
     intent.
  2. Load the quarantine object; verify it exists, size matches, MIME is allowed and the
     magic bytes match. Compute SHA-256.
  3. Move the object to `slips/{studentId}/{attemptId}/revision-1.{ext}`.
  4. In one transaction: insert the attempt with `Awaiting verification`; insert the
     current slip; write audit `attempt.created`.
  5. On transaction failure, delete the moved object best-effort and return `INTERNAL`.
- Output: `{ attemptId: string; studentNumber: string }`.
- Errors: `VALIDATION_ERROR`, `CONFLICT` (identity), `UPLOAD_EXPIRED`,
  `UNSUPPORTED_FILE_TYPE`, `FILE_TOO_LARGE`, `FORBIDDEN`, `INTERNAL`.
- Cache: revalidate the queue, dashboard, profile and records.
- Idempotency: the unique attempt key prevents duplicates; the upload key is single-use.

### 6.16.8 API-007 — requestSlipUploadAction

- Input: `{ fileName: string; mimeType: string; sizeBytes: number }`.
- Authorization: `requireRole("staff","admin")`, or a student for their own submission or
  correction when the portal and the relevant feature flag are enabled.
- For student correction, `POST /api/slips/upload-url?attemptId=<uuid>` checks that the
  linked student owns the returned attempt before issuing a signed upload URL. The portal
  switch gates correction independently of the self-submission switch (DC-018).
- Processing: validate the declared type and size; generate `quarantine/{actorId}/{uuid}`;
  create a Supabase signed upload URL for that exact path; sign an opaque `uploadKey`
  containing actor, path, original name, MIME, size, issue time and nonce.
- Output: `{ uploadUrl: string; uploadKey: string; path: string; expiresAt: string }`.
- Errors: `VALIDATION_ERROR`, `UNSUPPORTED_FILE_TYPE`, `FILE_TOO_LARGE`, `RATE_LIMITED`,
  `FORBIDDEN`, `INTERNAL`.
- Side effects: none in the database. The signed URL is never logged or audited.
- TTL: the application upload key is valid for 5 minutes; the provider URL is used
  immediately and never shared.
- Idempotency: each call creates a new path; an unused path is cleaned by cron.

### 6.16.9 API-008 — discardSlipUploadAction

- Input: `{ uploadKey: string }`.
- Authorization: the actor in the signed key.
- Processing: verify the key; delete the quarantine object if it exists and is not
  referenced by a slip row; return success.
- Output: `{}`.
- Errors: `UPLOAD_EXPIRED`, `NOT_FOUND` (already gone, success semantics), `FORBIDDEN`.
- Side effects: storage delete only; best effort. The cleanup job is the fallback.

### 6.16.10 API-009 — approveAttemptAction

- Input: `{ attemptId, expectedVersion, checks: { identity: true, examDetails: true,
  resultLegible: true }, note?: string }`.
- Authorization: `requireRole("staff","admin")`.
- Preconditions: status `awaiting_verification`; current slip exists; all checks true.
- Processing: conditional update
  `set status='verified', reviewed_by=?, reviewed_at=now(), document_verified=true,
  document_verified_by=?, document_verified_at=now(), document_checks=?, version=version+1
  where id=? and version=? and status='awaiting_verification'`; insert audit
  `attempt.verified` with before/after.
- Output: `{ attemptId, status: "verified" }`.
- Errors: `VALIDATION_ERROR`, `INVALID_TRANSITION`, `STALE_VERSION`, `NOT_FOUND`,
  `FORBIDDEN`, `INTERNAL`.
- Database: one transaction for update and audit.
- Cache: revalidate the queue, detail, dashboard and profile.

### 6.16.11 API-010 — returnAttemptAction

- Input: `{ attemptId, expectedVersion, reason }` (reason trimmed, 1-2,000).
- Authorization: `requireRole("staff","admin")`.
- Preconditions: status `awaiting_verification`; reason present.
- Processing: conditional update to `returned`, store the reason, increment version;
  insert the student notification and audit `attempt.returned` in the same transaction.
- Output: `{ attemptId, status: "returned", notificationId }`.
- Errors: `VALIDATION_ERROR`, `INVALID_TRANSITION`, `STALE_VERSION`, `NOT_FOUND`,
  `FORBIDDEN`, `INTERNAL`.
- Cache: revalidate the queue, detail, profile and notifications.
- Idempotency: the conditional status change prevents a second notification for the same
  decision.

### 6.16.12 API-011 — reopenAttemptAction

- Input: `{ attemptId, expectedVersion, reason }`.
- Authorization: `requireRole("admin")`.
- Preconditions: status `verified`; reason present.
- Processing: archive a revision with the verified snapshot; clear `reviewed_by`,
  `reviewed_at`, `document_verified`, `document_verified_by`, `document_verified_at`,
  `document_checks`; set status awaiting; increment version; audit `attempt.reopened`.
- Output: `{ attemptId, status: "awaiting_verification" }`.
- Errors: `VALIDATION_ERROR`, `INVALID_TRANSITION`, `STALE_VERSION`, `FORBIDDEN`, `NOT_FOUND`.
- Cache: revalidate the queue and detail.

### 6.16.13 API-012 — resubmitAttemptAction

- Input: `resubmitAttemptSchema`: `attemptId`, `version`, `categoryCode`, `subjectId`,
  `examDate`, `attemptNo`, `result`, `score?`, `correctionNote` (optional for a student), optional replacement
  `{ uploadPath, uploadFilename, uploadMimeType, uploadSize }` from the signed upload flow.
- Authorization: staff or administrator, or a signed-in student whose active linked record owns
  the attempt and whose student portal access is enabled (DC-018).
- Preconditions: status `returned`; a slip will exist after the change; uniqueness
  excluding the current attempt.
- Processing: validate; inspect and move a replacement object if provided; in one
  transaction archive a revision (old values, old slip id), mark the previous slip not
  current, insert the new current slip if replaced, update the attempt, set status
  awaiting, clear reviewer fields, increment version; audit `attempt.resubmitted`.
- Output: `{ attemptId, status: "awaiting_verification" }`.
- Errors: `VALIDATION_ERROR`, `CONFLICT`, `INVALID_TRANSITION`, `STALE_VERSION`,
  `UNSUPPORTED_FILE_TYPE`, `FILE_TOO_LARGE`, `UPLOAD_EXPIRED`, `NOT_FOUND`, `FORBIDDEN`.
- Cache: revalidate the detail, queue, profile, notifications and records.

### 6.16.14 API-013 — createAccountAction

- Input (`accountCreateSchema`): `fullName` (1-150), `email` (valid, unique, `@tif.ac.th`
  for staff and admin), `role` (`staff` or `admin`; `student` blocked in Phase 1),
  `password` (12-128, not equal to email or name).
- Authorization: `requireRole("admin")`.
- Processing: normalise; validate; hash with Argon2id; insert with
  `must_change_password=true`; write audit `account.created`; create an in-app
  `account_created` notification for the new user.
- Output: `{ userId: string }`.
- Errors: `VALIDATION_ERROR`, `CONFLICT` (email), `FORBIDDEN`, `INTERNAL`.
- Transaction: account, audit and notification together.
- Security: the password and hash never appear in the response, log or audit.
- Cache: revalidate `/settings/accounts`.

### 6.16.15 API-014 — updateAccountRoleAction

- Input: `{ userId: uuid, role: "admin" | "staff" }`.
- Authorization: `requireRole("admin")`.
- Processing: reject Student targets with `FORBIDDEN` before any mutation or role-change
  audit (DC-016). For Staff and Administrator targets, lock the target row and count
  active administrators in one transaction; reject removing the last active administrator
  and self-demotion; update the role; audit `account.role_changed`; create a role notice.
- Output: `{ userId, role }`.
- Errors: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT` (invariant), `FORBIDDEN`.
- Idempotency: setting the same role returns success without a duplicate notice.

### 6.16.16 API-015 — setAccountActiveAction

- Input: `{ userId: uuid, isActive: boolean }`.
- Authorization: `requireRole("admin")`.
- Processing: lock the target; reject self-deactivation and removing the last active
  administrator; update `is_active`; audit `account.deactivated` or `account.reactivated`;
  create a notice for the target.
- Output: `{ userId, isActive }`.
- Errors: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `FORBIDDEN`.
- Effect: the target's next request fails the database status check and is signed out.

### 6.16.17 API-016 — resetPasswordAction

- Input: `{ userId: uuid, newPassword: string, confirmPassword: string }`.
- Authorization: `requireRole("admin")`.
- Processing: validate the policy and match; hash; update `password_hash` and
  `must_change_password=true`; audit `account.password_reset`; create a notice that does
  not contain the password.
- Output: `{}`.
- Errors: `VALIDATION_ERROR`, `NOT_FOUND`, `FORBIDDEN`, `INTERNAL`.
- Security: the temporary password is shown only in the dialog and is never persisted in
  plaintext or recorded.

### 6.16.18 API-017 — changeOwnPasswordAction

- Input: `{ currentPassword, newPassword, confirmPassword }`.
- Authorization: authenticated; own account only.
- Processing: verify the current hash; enforce the policy and difference from the current
  password; hash; update; clear `must_change_password`; audit `account.password_changed`.
- Output: `{ mustChangePassword: false }`.
- Errors: `VALIDATION_ERROR` (wrong current, weak, mismatch), `FORBIDDEN`, `INTERNAL`.
- Cache: the forced gate redirects to the role default after success.

### 6.16.19 API-018 — markNotificationReadAction

- Input: `{ notificationId: uuid }`.
- Authorization: the notification `recipient_user_id` must equal the actor.
- Processing: set `read_at = now()` when null; return the unread count.
- Output: `{ unreadCount: number }`.
- Errors: `NOT_FOUND` (including another user's notice), `UNAUTHORIZED`, `INTERNAL`.
- Idempotency: an already-read notice returns success without changing the timestamp.

### 6.16.20 API-019 — GET /api/slips/[attemptId]

- Caller: staff, administrator, or the owning student (Phase 2).
- Query: `revision` optional (`current` by default, or a slip id).
- Authentication and authorization: session; load the attempt and its student; staff and
  administrators may read any, a student only their own.
- On SCR-018, the signed-link action accepts a revision id only for the student's own
  returned attempt and checks the revision and slip belong to that attempt (DC-018).
- Processing: select the slip row; create a Supabase signed URL for the private object
  with a 60-second TTL; respond `302` with `Location` and `Cache-Control: no-store`.
- Errors: `401`, `403`, `404` (unknown or out of scope), `410` for a missing object,
  `500` generic.
- Side effects: structured log without the URL or path.
- Never: return JSON containing the storage key, list the bucket or issue a long-lived URL.

### 6.16.21 API-020 — GET /api/reports/monthly

- Query: `month` optional, matching `^\d{4}-(0[1-9]|1[0-2])$`.
- Authorization: `requireRole("staff","admin")`.
- Processing: validate; query the fixed column set ordered by exam date, student number,
  subject code and attempt; stream UTF-8 BOM, CRLF, quoted cells and neutralised formula
  prefixes; write audit `report.exported` with type `monthly`, month and row count.
- Response: `200` with `Content-Type: text/csv; charset=utf-8`,
  `Content-Disposition: attachment; filename="TIF-exam-report-YYYY-MM.csv"`,
  `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
- Errors: `400` invalid month, `401`, `403`, `500` before the stream starts.
- Idempotency: each request writes one audit row; repeated downloads are allowed.

### 6.16.22 API-021 — GET /api/reports/compliance

- Query: `category` optional; `state` one of `all`, `at_risk`, `overdue`, `due_30`,
  `due_90`, `in_progress`, `not_started`, `completed`.
- Authorization: `requireRole("staff","admin")`.
- Processing: compute windows as of Bangkok today; classify; exclude MER from deadline
  classification; stream the compliance CSV; audit `report.exported` with type
  `compliance` and filters.
- Response: headers as API-020 with `TIF-exam-compliance-YYYY-MM-DD.csv`.
- Errors: `400` invalid filter, `401`, `403`, `500`.

### 6.16.23 API-022 — GET /api/health

- Authentication: none; the response is minimal and contains no student data.
- Processing: `select 1` with a 2-second timeout; `storage.from(bucket).list("", { limit: 1 })`
  as a reachability probe; read the build commit and migration count.
- Response `200`: `{ status: "ok", db: "ok", storage: "ok", version: "<sha>", checkedAt }`.
  Response `503`: `{ status: "degraded", db: "error", storage: "ok" | "error" }`.
- Headers: `Cache-Control: no-store`.
- Optionally require `HEALTH_TOKEN` when `HEALTH_TOKEN` is set.

### 6.16.24 API-023 — /api/auth/[...nextauth]

- Auth.js route handler for `GET` and `POST` (sign-in, callback, session, CSRF, sign-out).
- CSRF and origin checks are provided by Auth.js; do not add a second scheme.
- This route must run on the Node runtime because Argon2id is native.

### 6.16.25 API-024 — restoreStudentAction

- Input: `{ studentId: uuid }`.
- Authorization: `requireRole("admin")`.
- Processing: set `status='active'`, `archived_at=null`; audit `student.restored`.
- Output: `{ studentNumber: string }`.
- Errors: `NOT_FOUND`, `INVALID_TRANSITION` (already active returns a no-op message).
- Cache: revalidate the list, profile and dashboard.

### 6.16.26 API-025 — GET /api/cron/cleanup

- Authentication: `Authorization: Bearer <CRON_SECRET>` compared in constant time.
  Vercel Cron supplies the header; the endpoint is not otherwise public.
- Processing:
  1. Delete `rate_limit_events` older than 24 hours.
  2. List the `quarantine/` prefix and delete objects older than 24 hours that are not
     referenced by a `result_slips.storage_key`.
  3. Optionally prune notifications older than the approved retention; disabled by default.
- Response: `{ rateLimitDeleted: n, quarantineDeleted: n, durationMs }`; no PII.
- Errors: `401` missing or wrong secret, `500` generic.
- Idempotency: safe to run repeatedly.

### 6.16.27 API-026 — POST /api/settings/student-portal

- Purpose: enable or disable student sign-in from SCR-014 (DC-006).
- Authentication: session cookie; the account is re-read on every request.
- Authorization: administrator only; other authenticated roles receive `403`.
- CSRF: same-origin `Origin` check plus SameSite cookies; POST only.
- Input: form field `enabled` = `true` or `false`.
- Processing: upsert `system_settings.feature.student_portal` and write the audit row in
  one transaction.
- Success: `303 See Other` to `/settings/accounts?portal=enabled|disabled`.
- Errors: invalid value or database failure 303 to `?portal=error`; anonymous 303 to
  `/sign-in?callbackUrl=%2Fsettings%2Faccounts`; non-admin `403`.
- Idempotency: setting the same value twice is safe; each call writes an audit row.
- Note: a Route Handler is used because a Server Action redirect is not followed reliably
  in this application (DC-006).

### 6.16.28 List and query contracts

List screens are Server Components, not APIs. They read validated `searchParams` and call
repository queries with:

- `page` (default 1), `pageSize` (default 25 or 50, maximum 100).
- `sort` from the screen whitelist, `direction` (`asc`/`desc`).
- `q` trimmed, minimum 2 characters for search screens.
- `category`, `subject`, `status`, `result`, `from`, `to` where applicable.
- The total count is queried with the same filters; rows and count are requested in
  parallel where the driver allows.

Every query is parameterised through Drizzle. No string interpolation of user input.

### 6.16.29 Invalidation matrix

| Mutation | Revalidated paths |
| --- | --- |
| Student create/update/archive/restore | `/students`, `/students/[number]`, `/dashboard`, `/records`, `/reports` |
| Attempt create | `/verification`, `/dashboard`, `/students/[number]`, `/records` |
| Approve/return/reopen/resubmit | `/verification`, `/verification/[id]`, `/dashboard`, `/students/[number]`, `/records`, `/notifications` |
| Account changes | `/settings/accounts`, `/audit` |
| Student portal toggle | `/settings/accounts`, `/sign-in`, `/my/progress` |
| Student self-submission toggle | `/settings/accounts`, `/my/progress`, `/my/results/new` |

### 6.16.30 API-027 — POST /api/settings/student-submission

- Purpose: enable or disable student self-submission from SCR-014 (DC-012).
- Authentication: session cookie; the account is re-read on every request.
- Authorization: administrator only; other authenticated roles receive `403`.
- CSRF: same-origin `Origin` check plus SameSite cookies; POST only.
- Input: form field `enabled` = `true` or `false`.
- Processing: upsert `system_settings.feature.student_submission` and write the audit row
  `settings.student_submission_changed` in one transaction.
- Success: `303 See Other` to `/settings/accounts?submission=enabled|disabled`.
- Errors: invalid value or database failure 303 to `?submission=error`; anonymous 303 to
  `/sign-in?callbackUrl=%2Fsettings%2Faccounts`; non-admin `403`.
- Idempotency: setting the same value twice is safe; each call writes an audit row.
- Note: a Route Handler is used for the same redirect reliability reason as API-026.
| Notification read | `/notifications` |
| CSV export | no page revalidation; audit row only |

Authenticated pages are dynamic. Do not add a global `revalidate` or cache private data
across users. `revalidatePath` is used for the client router cache and does not create a
shared cache.

---

### 6.16.31 API-028 and API-029 — Delete and restore submission

- Server Actions. Admin only. Both accept `attemptId` and current `version`. Delete also requires a trimmed `reason` of 1–1000 characters.
- Delete sets deletion metadata; restore clears it without changing the original verification status. Both increment the version and append the audit event in the transaction.
- Stale versions, invalid states and identity collisions return typed errors. The client reloads the corresponding dynamic page after success.
- No database row or storage object is physically removed.

## 6.17 SYSTEM ARCHITECTURE

### 6.17.1 Overview

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| V[Vercel Next.js Node runtime]
    V -->|Drizzle and postgres.js| P[(Neon PostgreSQL)]
    V -->|Service role, signed URLs| S[(Supabase private Storage)]
    B -->|Direct signed upload| S
    C[Vercel Cron] -->|Bearer secret| V
    V -->|Structured JSON logs| L[Vercel log drain]
```

There is one deployable application. The browser never holds a database credential and
never calls Supabase with a role key. The only browser-to-Supabase traffic is a PUT to a
short-lived signed upload URL and a GET to a short-lived signed download URL.

Vercel Functions run in Singapore (`sin1`) alongside Supabase (`ap-southeast-1`).
The region is declared in `web/vercel.json` (DC-020).

### 6.17.2 Runtime boundaries

| Boundary | Runs where | Allowed to | Not allowed to |
| --- | --- | --- | --- |
| React Server Components | Vercel Node | Query repositories, read env, render HTML | Use browser APIs |
| Client Components | Browser | Interaction, file upload, local form state | Import server modules, read secrets, query the database |
| Server Actions | Vercel Node | Validate, authorize, mutate, audit, revalidate | Stream large files |
| Route Handlers | Vercel Node | Auth.js, slip redirect, CSV, health, cron | Contain business logic beyond their stated contract |
| Repositories | Vercel Node | Drizzle queries | Make authorization decisions |
| Services | Vercel Node | Business rules, transactions, policy | Render React |
| Storage adapter | Vercel Node | Sign, inspect, move, delete quarantine | Expose the service key to the client |

### 6.17.3 Module responsibilities

| Module path | Responsibility | Key exports |
| --- | --- | --- |
| `src/modules/auth` | Auth.js config, password hashing, session helpers, route gates | `auth`, `signIn`, `signOut`, `hashPassword`, `verifyPassword`, `requireUser` |
| `src/modules/accounts` | Account administration and invariants | `createAccount`, `updateRole`, `setActive`, `resetPassword` |
| `src/modules/students` | Registry, search, profile assembly | `createStudent`, `updateStudent`, `archiveStudent`, `getStudentProfile` |
| `src/modules/catalogue` | Read-only catalogue queries and version | `getCatalogue`, `getSubjectsForCategory` |
| `src/modules/attempts` | Attempt capture, verification, corrections | `createAttempt`, `approveAttempt`, `returnAttempt`, `reopenAttempt`, `resubmitAttempt` |
| `src/modules/slips` | Upload signing, inspection, finalisation, signed download | `createUploadIntent`, `finaliseUpload`, `signDownload` |
| `src/modules/progress` | Pure window and progress calculations | `computeWindow`, `computeProgress`, `classifyWindow` |
| `src/modules/reporting` | Dashboard aggregates, CSV, compliance | `getDashboard`, `streamMonthlyCsv`, `streamComplianceCsv` |
| `src/modules/notifications` | Creation, listing, read state | `createReturnNotice`, `listNotifications`, `markRead` |
| `src/modules/audit` | Append-only writes and queries | `writeAudit`, `listAudit`, `listEntityActivity` |
| `src/lib` | Cross-cutting primitives only | `env`, `db`, `dates`, `logger`, `actionResult`, `rateLimit`, `requestId` |

### 6.17.4 Directory proposal

```
web/
  src/
    app/
      (auth)/sign-in/page.tsx
      (app)/layout.tsx
      (app)/dashboard/{page.tsx,loading.tsx,error.tsx}
      (app)/students/{page.tsx,new/page.tsx,[studentNumber]/page.tsx}
      (app)/results/new/page.tsx
      (app)/verification/{page.tsx,[attemptId]/page.tsx}
      (app)/records/page.tsx
      (app)/reports/page.tsx
      (app)/catalogue/page.tsx
      (app)/links/page.tsx
      (app)/notifications/page.tsx
      (app)/settings/accounts/page.tsx
      (app)/settings/profile/page.tsx
      (app)/audit/page.tsx
      (student)/my/progress/page.tsx
      (student)/my/results/[attemptId]/correct/page.tsx
      api/auth/[...nextauth]/route.ts
      api/slips/[attemptId]/route.ts
      api/reports/[report]/route.ts
      api/health/route.ts
      api/cron/cleanup/route.ts
      forbidden/page.tsx
      not-found.tsx
      error.tsx
      globals.css
    modules/...
    components/{ui,app}/...
    lib/{db,env.ts,dates.ts,logger.ts,action-result.ts,rate-limit.ts,request-id.ts}
    db/{index.ts,schema/,migrations/,seed/}
  e2e/
  drizzle.config.ts
  next.config.ts
  playwright.config.ts
  vitest.config.ts
  .env.example
```

### 6.17.5 Read path

1. The request reaches the `(app)` layout. Middleware has already redirected a missing
   cookie; the layout calls `requireUser()`.
2. `requireUser()` loads the account from PostgreSQL, rejects inactive accounts and caches
   the result for the request with React `cache()`.
3. The page validates `searchParams` and calls one or more repository queries through a
   service. Services apply data scoping for the role.
4. Server Components render the page, a `loading.tsx` covers the asynchronous segment and
   an `error.tsx` catches unexpected failures.
5. Private data is never cached across users. The response is `no-store` by default for
   authenticated pages.

### 6.17.6 Write path

1. A Client Component submits a Server Action with `FormData`.
2. The action wrapper creates a request ID, calls `requireUser()` and the required role,
   parses the input with Zod and invokes the service.
3. The service performs business checks, opens a transaction and writes the mutation and
   the audit row together.
4. The action maps known failures to `ActionResult` codes, logs unexpected failures with
   the request ID, calls `revalidatePath` for affected routes and returns.
5. The client shows a toast, refreshes or redirects. A conflict or stale version keeps the
   form and offers a reload.

### 6.17.7 Slip upload path

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Server Action
    participant S as Supabase Storage
    participant D as PostgreSQL
    U->>A: requestSlipUploadAction(file metadata)
    A->>A: authorize, validate, sign uploadKey
    A-->>U: uploadUrl, uploadKey, path
    U->>S: PUT quarantine path
    U->>A: createAttemptAction(metadata, uploadKey)
    A->>S: inspect object, size, MIME, magic bytes, checksum
    A->>S: move to slips/student/attempt/revision-1
    A->>D: insert attempt, slip, audit (transaction)
    A-->>U: attemptId, redirect
```

If the transaction fails after the move, the server deletes the moved object best-effort.
Unreferenced quarantine objects are removed by API-025.

### 6.17.8 Authentication flow

Auth.js Credentials is the only provider in Phase 1. The session strategy is JWT because
Credentials does not support database sessions without a custom adapter. The JWT carries
the user id, role and `mustChangePassword`; however, every request re-reads the account
from PostgreSQL so a role change or deactivation takes effect immediately. The cookie is
`httpOnly`, `secure` in production, `sameSite=lax`, and the session lifetime is eight
hours with a fifteen-minute rolling update. The Auth.js route runs on the Node runtime.

### 6.17.9 Authorization flow

1. Middleware: cookie presence only, for a fast redirect.
2. Layout: `requireUser()` loads the account and rejects inactive users.
3. Page or action: `requireRole()` checks the role.
4. Service: resource ownership and state checks (for example, student own-record access,
   `Returned` status for a correction, `Awaiting` for a decision).
5. Repository: parameterised query only.

Deny by default. A new action must call the policy module explicitly; forgetting it is a
review defect, not a silent allow.

### 6.17.10 Error handling strategy

| Layer | Expected failure | Unexpected failure |
| --- | --- | --- |
| Client Component | Inline field errors, toast | Generic toast with request ID |
| Server Action | `ActionResult` with code and field errors | Log with request ID, return `INTERNAL` |
| Route Handler | JSON error with status | Log, return `500` generic |
| Page | `error.tsx` boundary with retry | `error.tsx` boundary, no stack trace |
| Service | Throws typed domain error | Propagates to the action wrapper |
| Repository | Throws driver error | Mapped to `INTERNAL`; never surfaced |

### 6.17.11 Server and client component boundaries

Client Components are limited to: the student picker, the file dropzone and upload
progress, dialogs and confirmation prompts, the mobile navigation sheet, the month and
filter controls that update the URL, the password show/hide control, the toast region and
the notification mark-read button. Everything else is a Server Component.

No Client Component receives a full student record, password hash, storage key, signed URL
or service key. It receives ids, display labels, counts and pre-signed URLs only for the
slip viewer, which are short-lived attributes and never text content in the DOM.

### 6.17.12 Background work

Maximum background work: one daily cron route (API-025) and the notification outbox table.
No queue, worker or event bus is introduced. Email sending is blocked; when approved it
will be a provider call from the same route or a dedicated cron, not a new service.

### 6.17.13 Deliberate non-abstractions

- No generic repository base class; each repository is a small set of typed functions.
- No service layer for read-only lookup tables beyond the catalogue module.
- No state management library; URL state and Server Components cover the needs.
- No API layer duplicating Server Actions.
- No client-side data fetching library; lists are server-rendered.

---

## 6.18 SECURITY ARCHITECTURE

### 6.18.1 Assets and trust boundaries

| Asset | Sensitivity | Store | Access |
| --- | --- | --- | --- |
| Result Slips | High (identity and exam evidence) | Private bucket | Authorized users, 60-second signed URL |
| Student identity and contact | Medium-high (personal data) | PostgreSQL | Staff and administrators; student self in Phase 2 |
| Exam attempts | Medium | PostgreSQL | Same as student |
| Account credentials | Critical | PostgreSQL hash only | No read access; verification only |
| Audit log | High (integrity) | PostgreSQL append-only | Administrators; record-level for staff |
| Session cookie | Critical | Browser | httpOnly, secure, sameSite |

Trust boundaries: browser to Vercel, Vercel to PostgreSQL, Vercel to Storage, browser to
Storage through a signed URL, and Vercel Cron to the cron route.

### 6.18.2 Threat scenarios and controls

| Threat | Vector | Control | Verification |
| --- | --- | --- | --- |
| Credential stuffing | Automated sign-in attempts | Argon2id, 5/email and 20/IP per 15 minutes, generic errors, dummy hash verification for unknown emails | API-001 integration and E2E throttle test |
| Session theft | XSS or insecure cookie | httpOnly, secure, sameSite=lax, CSP, no token in storage, 8-hour lifetime, DB revalidation | Header and cookie inspection; E2E sign-out |
| IDOR on attempts or slips | Guessing an id in a URL or route | Service authorization; 404 for out-of-scope; signed URL only after authorization | Integration tests for cross-student access |
| Privilege escalation | Changing a role in the request or UI | Role read from PostgreSQL; no role input accepted for actions | Policy unit tests and E2E staff/admin checks |
| Malicious upload | SVG with script, HTML, polyglot, oversized file | MIME allowlist, magic bytes, no SVG, 10 MiB, private bucket, PDF in a sandboxed frame, `nosniff` | Upload integration tests with fixtures |
| CSV formula injection | Note beginning with `=` | Leading apostrophe for `=`, `+`, `-`, `@`, tab and CR; quote every cell | Unit tests for the CSV helper |
| Stored XSS | Student name or note containing HTML | React escaping, no `dangerouslySetInnerHTML`, CSP without inline scripts | E2E with a script-like name |
| SQL injection | Search or filter values | Drizzle parameterisation, Zod parsing, no raw strings | Repository tests |
| CSRF | Cross-site form post | Auth.js CSRF and Next.js Server Action origin checks | E2E origin rejection |
| Account enumeration | Different errors or timing | One generic message, dummy hash verify, uniform response time | API-001 tests |
| Signed URL leakage | Logs, referrer, browser history | 60-second TTL, `no-store`, no logging, referrer policy, short-lived page | Log review; header tests |
| Audit tampering | Direct update or delete | Append-only trigger, INSERT/SELECT privileges only | Migration test that expects an exception |
| Denial of service | Large files, deep pagination, export spam | Size and page caps, rate limits, bounded queries, streaming export | Load plan in 6.19 |
| Dependency compromise | Malicious package | Lockfile, minimal dependency set, licence and size review, CI audit | `npm audit` review, dependency policy |
| Insider misuse | Staff changing records | Audit before/after, admin-only reopen and account actions, no hard delete | Audit review, E2E authorization |

### 6.18.3 Authentication controls

- Argon2id with memory 19,456 KiB, time cost 2, parallelism 1.
- Unknown emails verify a fixed dummy hash to reduce timing differences.
- Login failures are counted by hashed email and by IP; counters reset on success.
- The session is a JWT with an eight-hour lifetime and a fifteen-minute rolling update.
- `must_change_password` gates all routes except the profile password form and sign-out.
- The password form requires the current password; there is no email-based reset in
  Phase 1 because email is not configured. Administrators reset passwords.
- MFA is not implemented; it is an open decision (OQ-06).

### 6.18.4 Authorization controls

- The permission matrix in section 6.5 is the single source.
- Every action calls `requireUser()` and `requireRole()` before parsing business input.
- Ownership checks occur in the service, not only in the route.
- Administrators cannot remove themselves or the last active administrator.
- Students cannot verify, export, create students or read other students.
- Feature flags are read server-side; a client cannot enable the student portal.

### 6.18.5 Input and output

- Zod at every boundary; FormData parsed into a plain object first.
- Strings trimmed; emails lowercased; control characters rejected; lengths enforced.
- Enumerations validated against the database lookup, not a duplicated list.
- Output relies on React escaping. No `dangerouslySetInnerHTML` anywhere.
- External links use `rel="noopener noreferrer"` and `target="_blank"`.
- JSON responses contain only the fields in the contract.

### 6.18.6 File upload

- Accepted types: `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `image/gif`.
- Maximum 10 MiB; the bucket also enforces the limit and the allowlist.
- Magic-byte signatures:
  - PDF `%PDF-`
  - PNG `89 50 4E 47 0D 0A 1A 0A`
  - JPEG `FF D8 FF`
  - GIF `47 49 46 38`
  - WebP `RIFF....WEBP`
- The declared MIME and the sniffed type must both be allowed and must agree with the
  extension family.
- Filenames are sanitised for display only; the storage key is a UUID path.
- Files are inspected in quarantine before a slip row exists.
- No SVG, HTML, XML, Office document or archive is accepted.
- PDFs render in an iframe with a restrictive `sandbox` attribute where the browser
  permits; otherwise the user opens the signed URL in a new tab.
- Antivirus scanning is not enabled in Phase 1 (residual risk, OQ-13).

### 6.18.7 CSRF and CORS

- Auth.js provides CSRF for the authentication endpoints.
- Next.js Server Actions validate the origin for same-origin requests.
- No custom CSRF token is added.
- Route handlers are same-origin; no CORS headers are added for application endpoints.
- Supabase Storage handles the signed URL request and is restricted to the exact path.

### 6.18.8 Secrets and environment

- `SUPABASE_SERVICE_ROLE_KEY` is server-only and guarded with `import "server-only"` in
  the storage module.
- No secret is prefixed `NEXT_PUBLIC_`.
- `.env*` is ignored except `.env.example`.
- `lib/env.ts` validates with Zod at import time and fails fast in production.
- Secrets are rotated by updating Vercel environment variables; a rotation invalidates
  existing signed URLs but not sessions unless `AUTH_SECRET` changes.

### 6.18.9 Security headers and CSP

Set in `next.config.ts` for all routes, with a nonce generated in middleware for scripts:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-<nonce>' 'strict-dynamic';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob: https://*.supabase.co;
  font-src 'self';
  connect-src 'self' https://*.supabase.co;
  frame-src https://*.supabase.co;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  upgrade-insecure-requests
```

`style-src 'unsafe-inline'` is required for Radix positioning attributes; scripts remain
nonce-based. Because the nonce is issued per request, any page that ships client
components must render at request time. A statically prerendered document keeps the
build-time `<script>` tags without a nonce, and `'strict-dynamic'` then blocks every
chunk, so React never hydrates (DC-014). Additional headers:

| Header | Value |
| --- | --- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |
| `X-Frame-Options` | `DENY` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Robots-Tag` | `noindex, nofollow` |

### 6.18.10 Rate limiting

| Scope | Limit | Storage |
| --- | --- | --- |
| Sign-in per email | 5 failures per 15 minutes | `rate_limit_events` |
| Sign-in per IP | 20 failures per 15 minutes | `rate_limit_events` |
| CSV export per user | 10 per minute | `rate_limit_events` |
| Upload intent per user | 20 per hour | `rate_limit_events` |

Limits return `429 RATE_LIMITED` with a retry window. The counter key is a hash; raw emails
and IPs are not stored.

### 6.18.11 Audit and privacy

- Audit entries record actor snapshots and entity ids, never passwords, hashes, tokens,
  signed URLs, slip contents or full notes.
- Logs use request IDs and opaque ids. Email addresses are hashed if correlation is
  required.
- Signed URLs never appear in logs, audit or error messages.
- Data retention follows section 6.15.20 pending approval.
- Access to the global audit log is administrator-only.

### 6.18.12 Data residency

Production data is stored in Supabase `ap-southeast-1`. The SharePoint/Microsoft 365
decision is unresolved (REQ-045, BLK-04). No production data is copied to preview
environments; preview deployments use a separate Supabase project with synthetic data.

### 6.18.13 Residual risks

| Risk | Status | Mitigation / next step |
| --- | --- | --- |
| No MFA | Deferred for Phase 1; not approved | OQ-06; enforce for administrators before wider rollout |
| No antivirus scan | Deferred for Phase 1; not approved | OQ-13; add scanning before enabling student uploads |
| Single database role | Design choice | All access is server-side; no browser client; revisit if a client DB is introduced |
| No RLS as a second layer | Design choice | Service authorization plus database constraints; documented in AGENTS.md |
| Email disabled | Blocked | REQ-043; no false delivery claims |
| PDF viewer script execution | Partially mitigated | `nosniff`, sandboxed frame, private origin; consider download-only mode |

---

## 6.19 PERFORMANCE AND SCALABILITY

### 6.19.1 Workload assumptions

| Dimension | Assumption | Basis |
| --- | --- | --- |
| Active staff and administrators | 10 concurrent, 15 total | Initial five accounts plus growth |
| Active students | 1,000 | A-09 |
| Attempts per student per category | 1-4 typical, up to 99 field bound | Trial grid and re-sits |
| Attempts total after 3 years | 8,000 | 1,000 students x 4 categories x 2 attempts |
| Students with attempts in a month | 150-300 | Training intake pattern |
| Result Slips | One per attempt plus revisions, about 10,000 | 10 MiB maximum each |
| Audit rows per year | 15,000-20,000 | Mutations, exports and account events |
| Peak window | Working hours in Asia/Bangkok | Staff operations |

### 6.19.2 Performance budgets

| Metric | Budget | Measurement |
| --- | --- | --- |
| Authenticated page server response p95 | Under 800 ms | Vercel analytics and logs |
| Largest list page first byte p95 | Under 1.2 s | Synthetic check |
| Mutation action p95 | Under 1.5 s excluding upload | Structured logs |
| Upload finalisation p95 | Under 3 s for a 10 MiB file | Structured logs |
| CSV export first byte | Under 1 s | Structured logs |
| JavaScript transferred on a list page | Under 250 KiB compressed | Build report |
| Cumulative layout shift | Under 0.1 | Lighthouse on key screens |
| Interactive at 4G | Under 3 s | Lighthouse mobile |

### 6.19.3 Query strategy

- Every list is paginated and count-bounded (BR-042).
- Profile reads use one student query, one attempt query ordered by date, and two
  aggregates; they are issued in parallel.
- Dashboard uses four aggregate queries with `filter (where ...)` and bounded previews; it
  does not load all attempts.
- Compliance computes `min(exam_date)` per student and category and counts verified passes
  in one grouped query; it does not iterate students in the application.
- CSV streams rows from a cursor and never materialises the full result set.
- Indexes are listed in 6.15.18. Before release, `EXPLAIN (ANALYZE, BUFFERS)` is recorded
  for the student search, queue, records, compliance and audit queries.
- No `select *` in application code; only the required columns.

### 6.19.4 Caching policy

| Data | Cache | Reason |
| --- | --- | --- |
| Current user | Per-request `cache()` | Repeated use in one render; no cross-request cache |
| Catalogue | Per-request cache, revalidated by seed deploy | Small and stable, but private pages remain dynamic |
| Student list, queue, records, dashboard | None across requests | Private and changing |
| Slip signed URL | Browser only for the stated TTL | Never stored server-side |
| Static assets and fonts | Immutable, hashed | Next.js defaults |
| CSV responses | `no-store` | Personal data |

Global `revalidate` is not set on authenticated routes. `unstable_cache` and `fetch` caches
are not used for student data. Mutations call `revalidatePath` only for the client router
cache (6.16.29).

### 6.19.5 Connections and serverless behaviour

- Runtime uses Neon pooled TLS with `prepare: false`. Migrations use direct TLS (DC-021).
- The `postgres` client is cached on `globalThis` and reused, with `max` bounded at 5.
  Every route bundle shares the pool; without the cache each chunk opened its own pool
  and the project connection limit was reached.
- Long transactions are avoided; file inspection happens before the transaction, and the
  transaction covers only database writes.
- Cron and health checks use short timeouts.

### 6.19.6 Images, fonts and bundle

- Fonts use `next/font` with `display: swap` and only the weights in use.
- The logo is a local PNG with explicit width and height to avoid layout shift.
- No image optimisation service is needed for slips; they are documents rendered from a
  signed URL, not responsive imagery.
- Icons are imported per component from `lucide-react`; no whole-library import.
- Client Components are listed in 6.17.11 and kept small.
- `sonner`, Radix primitives and form controls are the only client UI dependencies.

### 6.19.7 Vercel limits

- Request bodies through Server Actions stay small because files never pass through them.
- The 4.5 MB serverless body limit is irrelevant to slip uploads by design.
- Functions run on the Node runtime; Edge is used only for middleware if needed.
- Cron runs once daily; the handler is idempotent and bounded in batches.

### 6.19.8 Load and regression plan

1. Seed a test database with 1,000 students, 8,000 attempts and 10,000 slip metadata rows.
2. Measure the student search, queue, records, dashboard and compliance queries with
   `EXPLAIN (ANALYZE, BUFFERS)`; record plans in the walkthrough.
3. Run a k6 or Playwright-based smoke with 10 concurrent virtual users for 10 minutes on
   the test deployment; record p50, p95 and error rate.
4. Verify no query performs a sequential scan at the target volume.
5. Re-run after any index or query change.

---

## 6.20 RELIABILITY AND OPERATIONS

### 6.20.1 Structured logging

One JSON line per event:

```json
{
  "level": "info",
  "msg": "attempt.verified",
  "requestId": "req_01J...",
  "actorId": "uuid",
  "action": "attempt.verified",
  "entityType": "attempt",
  "entityId": "uuid",
  "durationMs": 142,
  "errorCode": null,
  "timestamp": "2026-11-07T07:32:11.000Z"
}
```

Never logged: passwords, hashes, tokens, signed URLs, storage paths, slip contents, full
notes, raw emails or IPs. Email and IP are hashed when correlation is required.

### 6.20.2 Request IDs

- Generated per request in middleware or the action wrapper.
- Returned in `ActionResult.error.requestId` and in error pages.
- Included in every log line and audit row for the request.
- Format `req_` plus a ULID or UUID; no user data.

### 6.20.3 Error monitoring

- Phase 1 uses Vercel logs and the health endpoint.
- Sentry or an equivalent is proposed, not approved (budget and data-processing review).
- If added, it must scrub PII and disable request-body capture.
- Error boundaries show a generic message and the request ID.

### 6.20.4 Health and readiness

- `/api/health` checks the database and storage with short timeouts.
- A non-200 response indicates degradation.
- The cron route reports its own success in logs; a missed run is detected by the absence
  of a daily log line or by an external uptime check.

### 6.20.5 Environment variables

| Variable | Scope | Required | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | server | Yes | Neon pooled TLS (DC-021) |
| `DIRECT_URL` | server, migrations | Yes | Neon direct TLS (DC-021) |
| `AUTH_SECRET` | server | Yes | At least 32 random bytes |
| `AUTH_URL` | server | Production | Canonical application URL |
| `AUTH_TRUST_HOST` | server | Yes on Vercel | Required behind the proxy |
| `APP_BASE_URL` | server | Yes | Used in notices and links |
| `SUPABASE_URL` | server | Yes | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Yes | Never client-side |
| `SUPABASE_SLIP_BUCKET` | server | Yes | `result-slips` |
| `STUDENT_PORTAL_ENABLED` | server | No | Default `false` |
| `CRON_SECRET` | server | Yes | Bearer token for API-025 |
| `HEALTH_TOKEN` | server | No | If set, health requires it |
| `LOG_LEVEL` | server | No | `info` by default |
| `E2E_SEED_ENABLED` | test only | No | Must never be set in production |

`.env.example` contains names and safe placeholders only. No real secret is committed.

### 6.20.6 CI checks

1. Install with a frozen lockfile.
2. `npm run lint`.
3. `npm run typecheck`.
4. `npm run test:unit`.
5. `npm run test:integration` against an ephemeral PostgreSQL service.
6. `npm run build`.
7. `npm run test:e2e` against a seeded test database and storage bucket.
8. `drizzle-kit check` and a migration diff against the test database.
9. `npm audit --omit=dev` reviewed; high or critical findings block release.
10. No secret scan findings; no `.env` committed.

### 6.20.7 Deployment procedure

1. Merge to `main` after review and green CI.
2. Apply pending migrations to the staging database from the CI job using `DIRECT_URL`.
3. Deploy the application to Vercel (root directory `web`).
4. Run the smoke suite against the deployment.
5. Apply the same migrations to production before the production app promotion, or during
   the promotion window with a backward-compatible schema.
6. Run `/api/health` and a read-only smoke check.
7. Record the deployment SHA and migration count in the walkthrough.

### 6.20.8 Migration operations

- Migrations are reviewed SQL and never edited after application.
- Expand first: add nullable columns, indexes concurrently where supported, backfill,
  switch reads, then contract in a later release.
- A migration that locks a large table is scheduled outside working hours.
- A failed migration stops the deployment; the previous app version remains live.
- Rollback is application rollback plus a forward corrective migration. Point-in-time
  recovery is a last resort with owner approval.

### 6.20.9 Backup and restore

- Supabase daily backups plus point-in-time recovery within the plan retention (target 7
  days; confirm plan).
- Quarterly restore drill into a non-production project; record the outcome.
- Result Slips are backed up with the storage provider; a restore test verifies one
  current and one archived object.
- Exported CSVs are never used as a backup.

### 6.20.10 Alerts

| Signal | Threshold | Action |
| --- | --- | --- |
| 5xx rate | Over 2% for 5 minutes | Investigate logs, roll back if new |
| p95 page latency | Over 1.5 s for 10 minutes | Check database and queries |
| Failed sign-ins | Spike above 20 in 15 minutes | Check rate limiting and source |
| Queue age | Oldest awaiting over 5 working days | Notify the standards owner |
| Health check | Two consecutive failures | Page the on-call owner |
| Cron failure | No success line for 24 hours | Re-run manually, inspect |
| Storage errors | Any sustained 5xx | Check Supabase status; pause uploads |

### 6.20.11 Runbooks

- **Database unreachable:** health 503, pages error; check Neon status, connection
  string and pooler; do not restart the app repeatedly; restore from a known state only
  with approval.
- **Storage unreachable:** uploads fail, existing slips fail to sign; the rest of the app
  remains usable; communicate that verification is paused.
- **Mass failed sign-ins:** confirm the rate limit is active, review hashed sources,
  coordinate with IT; do not disable rate limiting.
- **Stuck queue:** sort by age, identify the category or staff member, contact the owner;
  do not bulk-approve.
- **Suspected slip exposure:** revoke the service key, rotate `AUTH_SECRET`, review audit
  and logs, follow the incident process; signed URLs expire in 60 seconds.
- **Account compromise:** deactivate the account, reset the password, review audit, notify
  the owner.
- **Migration failure:** stop the deploy, keep the previous version, inspect the failing
  statement, fix forward in a new migration.

---

## 6.21 SEO AND ANALYTICS

The application is a private internal tool. Search discovery is not a goal and must be
actively prevented for every route, including sign-in.

| Concern | Decision |
| --- | --- |
| Indexing | `robots: { index: false, follow: false }` in the root metadata; `X-Robots-Tag: noindex, nofollow` header; `robots.txt` disallows all |
| Sitemap | Not generated |
| Canonical URLs | Not set; no public content |
| Open Graph / social cards | Not provided |
| Structured data | None |
| Metadata | Title template `%s | TIF Exam Tracker`; description is generic and contains no student data |
| Sign-in page | Noindex; no organisation secrets; no student names |
| Error pages | 403 and 404 render with the correct status and noindex |
| Internal linking | Sidebar, breadcrumbs and table links only; no orphan pages |
| Redirects | 308 for permanent path changes; no SEO redirect chains |
| Analytics | None in Phase 1. If added later, use a privacy-respecting tool with no PII, no cross-site tracking and an approved consent position |
| Cookies | Session cookie only; no analytics or marketing cookies |
| Public exposure | The deployment is internal; access requires an account. No public marketing page is in scope |

---

## 7. IMPLEMENTATION TASKS

Tasks are ordered by dependency. See each task for its current status. A task may start
only when every dependency is `Done`. Each task
follows the template in section 7.1 and uses the acceptance and test IDs defined here.

### 7.1 Task template

Every task below contains: objective, business value, related specifications,
dependencies, preconditions, implementation scope, detailed steps, expected files, data
and integration, business rules, UI/UX requirements, error and edge cases, security
requirements, acceptance criteria, test cases, test type, verification steps and the
definition of done. A task lists existing files only when it modifies one; the legacy
trial is never modified, and every unlisted path is proposed.

### TASK-001 — Scaffold the production application

- STATUS: Done | PRIORITY: Critical | MODULE: foundation
- OBJECTIVE: Create the `web/` Next.js application with the approved stack, tooling,
  scripts and a CI skeleton.
- BUSINESS VALUE: Every later task depends on a reproducible build and quality gate.
- RELATED: REQ-018, REQ-030; FEAT-001, FEAT-029; no screen; BR-032; no entity; no API.
- DEPENDENCIES: none.
- PRECONDITIONS: Node.js 22 and npm are available; the legacy trial files are untouched.
- SCOPE: Initialise `web/` with Next.js 15 App Router, TypeScript strict, Tailwind CSS v4,
  ESLint 9 flat config, Prettier 3, Vitest and Playwright config skeletons. Add scripts
  for lint, typecheck, unit, integration, e2e and build. Add a GitHub Actions workflow
  that runs install, lint, typecheck, unit and build.
- STEPS:
  1. Run `create-next-app` in `web/` with TypeScript, App Router, Tailwind and ESLint.
  2. Enable `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` and
     `noFallthroughCasesInSwitch` in `tsconfig.json`.
  3. Initialise shadcn/ui and add only the primitives used by the design system.
  4. Add Prettier and an import order rule; add `vitest.config.ts` and
     `playwright.config.ts` skeletons.
  5. Create the `src/modules`, `src/components`, `src/lib`, `src/db` and `e2e` folders with
     placeholder README files (no barrel exports).
  6. Add npm scripts: `lint`, `typecheck`, `test:unit`, `test:integration`, `test:e2e`,
     `build`, `db:generate`, `db:migrate`, `db:seed`.
  7. Add the CI workflow at `.github/workflows/ci.yml` with a PostgreSQL service.
- FILES: Existing: `AGENTS.md`, `design+screen+task.md`, legacy root files.
  Proposed: `web/package.json`, `web/tsconfig.json`, `web/next.config.ts`,
  `web/eslint.config.mjs`, `web/.prettierrc`, `web/vitest.config.ts`,
  `web/playwright.config.ts`, `web/src/app/layout.tsx`, `web/src/app/page.tsx`,
  `.github/workflows/ci.yml`.
- DATA & INTEGRATION: no database yet; the CI service is prepared for later tasks.
- RULES: BR-032; AGENTS.md dependency policy.
- UI/UX: a minimal white page with the product name and no dashboard yet.
- ERRORS: a missing script or failing typecheck blocks the task.
- SECURITY: no secret in the repository; `.gitignore` covers `.env*`, `.next`, coverage,
  Playwright artefacts and uploaded fixtures.
- ACCEPTANCE CRITERIA:
  - AC-001-01: `npm run build` succeeds from a clean install.
  - AC-001-02: `npm run lint` and `npm run typecheck` pass with zero errors.
  - AC-001-03: The scripts listed in the scope exist and do not silently skip checks.
  - AC-001-04: No dependency outside the approved stack is added.
- TEST CASES:
  - TEST-001-01 — Pre: clean checkout. Data: none. Steps: install and run build. Expected:
    exit code 0 and a production build.
  - TEST-001-02 — Pre: clean checkout. Data: a deliberate type error. Steps: run
    typecheck. Expected: non-zero exit naming the error.
  - TEST-001-03 — Pre: CI enabled. Data: a pull request. Steps: run the workflow.
    Expected: all static jobs pass and the build artefact is produced.
- TEST TYPE: Static validation and build.
- VERIFICATION:
  1. Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` in `web/`.
  2. Confirm the legacy trial files are unchanged.
  3. Record the command output in `walkthrough.md`.
- DEFINITION OF DONE:
  - [ ] Build, lint and typecheck pass.
  - [ ] Scripts exist and are documented in `package.json`.
  - [ ] CI runs the same commands.
  - [ ] Walkthrough entry appended.

### TASK-002 — Environment configuration and secret guards

- STATUS: Done | PRIORITY: Critical | MODULE: foundation
- OBJECTIVE: Validate every environment variable once and prevent server secrets from
  reaching the client bundle.
- BUSINESS VALUE: Misconfiguration is caught at build or boot time, not in production.
- RELATED: REQ-018, REQ-030; FEAT-001; no screen; BR-056; no entity; API-022.
- DEPENDENCIES: TASK-001.
- PRECONDITIONS: The application builds.
- SCOPE: Implement `src/lib/env.ts` with Zod, a server-only import guard, a typed export,
  and `.env.example`. Add `import "server-only"` to storage and database modules.
- STEPS:
  1. Define schemas for `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL`,
     `AUTH_TRUST_HOST`, `APP_BASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
     `SUPABASE_SLIP_BUCKET`, `STUDENT_PORTAL_ENABLED`, `CRON_SECRET`, `HEALTH_TOKEN`
     (optional), `LOG_LEVEL`.
  2. Parse once at module load; fail fast with a clear message that names the missing
     variable but never prints values.
  3. Export a frozen typed object.
  4. Create `.env.example` with placeholders and comments.
  5. Add a unit test that a missing required variable throws and a valid set parses.
  6. Add a client-bundle check: no `SUPABASE_SERVICE_ROLE_KEY` or `AUTH_SECRET` string in
     `.next/static`.
- FILES: Proposed: `web/src/lib/env.ts`, `web/.env.example`,
  `web/src/lib/env.test.ts`, `web/src/modules/slips/storage.ts` (guard only).
- DATA & INTEGRATION: Supabase and Auth.js configuration.
- RULES: BR-056.
- UI/UX: configuration errors render a generic 500, never the variable value.
- ERRORS: missing or malformed variables fail fast in production; in development the
  message names the variable.
- SECURITY: no secret prefixed `NEXT_PUBLIC_`; no secret in logs.
- ACCEPTANCE CRITERIA:
  - AC-002-01: A missing required variable prevents production start with a clear error.
  - AC-002-02: `.env.example` lists every required variable and no real value.
  - AC-002-03: No secret appears in the built client bundle.
  - AC-002-04: `LOG_LEVEL` and the feature flag parse to the correct types.
- TEST CASES:
  - TEST-002-01 — Pre: test process. Data: missing `AUTH_SECRET`. Steps: import env.
    Expected: a descriptive throw.
  - TEST-002-02 — Pre: valid environment. Data: all variables. Steps: import env.
    Expected: typed values and boolean parsing.
  - TEST-002-03 — Pre: production build. Data: none. Steps: search `.next/static` for the
    service key value. Expected: no match.
- TEST TYPE: Unit and static.
- VERIFICATION:
  1. Run `npm run test:unit -- env`.
  2. Build and grep the client output for secret values.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] Environment parsing is tested.
  - [ ] `.env.example` is complete.
  - [ ] Build contains no secret.
  - [ ] Walkthrough entry appended.

### TASK-053 — Neon database configuration

- STATUS: In Progress | PRIORITY: High | MODULE: foundation
- Dependencies: TASK-003 (Done). REQ-030, API-022, DC-021.
- Verify pooled and direct access, migrations, application health and regression suites. Preserve slip access and isolate tests.

### TASK-003 — Database client, Drizzle configuration and migration pipeline

- STATUS: Done | PRIORITY: Critical | MODULE: foundation
- OBJECTIVE: Provide a pooled server-only database client, Drizzle configuration and a
  repeatable migration and test-database workflow.
- BUSINESS VALUE: All later data work needs a safe connection and migration discipline.
- RELATED: REQ-030; FEAT-029; no screen; BR-031; all entities; API-022.
- DEPENDENCIES: TASK-001, TASK-002.
- PRECONDITIONS: A Neon project and isolated test database URLs exist for local and test.
- SCOPE: Create the Drizzle client with `postgres.js`, `prepare: false`, a global reuse
  pattern for serverless, `drizzle.config.ts` using `DIRECT_URL`, and a test harness that
  migrates an ephemeral database and truncates between tests.
- STEPS:
  1. Add `drizzle-orm`, `drizzle-kit` and `postgres`.
  2. Implement `src/lib/db/index.ts` with a module-level client, `max` bounded, and
     `prepare: false`.
  3. Configure `drizzle.config.ts` with the schema path, migrations output and
     `DIRECT_URL`.
  4. Add `src/db/schema/` and the migration script commands.
  5. Add a Vitest integration setup that creates the schema, runs migrations and truncates
     tables between tests.
  6. Add a health query helper `select 1`.
  7. Document the pooler and direct connection split in the repository.
- FILES: Proposed: `web/src/lib/db/index.ts`, `web/drizzle.config.ts`,
  `web/src/db/schema/index.ts`, `web/vitest.integration.config.ts`,
  `web/src/test/db.ts`.
- DATA & INTEGRATION: Supabase pooler on 6543; direct connection on 5432.
- RULES: AGENTS.md database rules.
- UI/UX: none.
- ERRORS: connection failures return a generic health failure; they never expose the
  connection string.
- SECURITY: the client is server-only; no browser import.
- ACCEPTANCE CRITERIA:
  - AC-003-01: The client connects with `prepare: false` and is reused per instance.
  - AC-003-02: `db:generate` produces a SQL migration.
  - AC-003-03: The integration harness migrates and truncates deterministically.
  - AC-003-04: A database import from a Client Component fails at build time.
- TEST CASES:
  - TEST-003-01 — Pre: test database. Data: none. Steps: run migrations. Expected: all
    tables and extensions exist.
  - TEST-003-02 — Pre: migrated test database. Data: an inserted then truncated table.
    Steps: run two tests. Expected: no cross-test leakage.
  - TEST-003-03 — Pre: build. Data: a client import of the db module. Steps: build.
    Expected: a server-only error.
- TEST TYPE: Integration and static.
- VERIFICATION:
  1. Run `npm run db:generate` and inspect the SQL.
  2. Run `npm run test:integration`.
  3. Record the output.
- DEFINITION OF DONE:
  - [ ] Migrations run against a clean database.
  - [ ] Integration isolation is proven.
  - [ ] Server-only guard is proven.
  - [ ] Walkthrough entry appended.

### TASK-004 — Schema part A: identity, students, catalogue and settings

- STATUS: Done | PRIORITY: Critical | MODULE: database
- OBJECTIVE: Implement the identity, student, course, category, subject, assignment and
  settings tables with constraints, indexes and updated-at triggers.
- BUSINESS VALUE: Students and the catalogue are the root of every workflow.
- RELATED: REQ-001, REQ-002, REQ-017, REQ-024, REQ-035; FEAT-004, FEAT-007; no screen;
  BR-027 to BR-034, BR-051; ENT-001 to ENT-006, ENT-012; no API.
- DEPENDENCIES: TASK-003.
- PRECONDITIONS: The migration pipeline works.
- SCOPE: Add the six enums used by identity and attempts that are needed now, the six
  entities in 6.15.3 to 6.15.8 and `system_settings`, plus the shared `set_updated_at`
  trigger and indexes.
- STEPS:
  1. Enable `pgcrypto`, `citext` and `pg_trgm`.
  2. Create enums `user_role`, `student_status`.
  3. Create `training_courses`, `exam_categories`, `subjects`, `students`, `users`,
     `student_exam_types`, `system_settings` in dependency order.
  4. Add unique constraints, checks, foreign keys and indexes from 6.15.
  5. Add the `set_updated_at` trigger to mutable tables.
  6. Add trigram indexes for student name and number search.
  7. Write integration tests for uniqueness, checks and the updated-at trigger.
- FILES: Proposed: `web/src/db/schema/identity.ts`, `catalogue.ts`, `students.ts`,
  `settings.ts`, `web/src/db/migrations/0001_*.sql`,
  `web/src/modules/students/students.repository.test.ts`.
- DATA & INTEGRATION: PostgreSQL; no seed values yet.
- RULES: BR-027, BR-028, BR-029, BR-030, BR-031, BR-033, BR-034, BR-051.
- UI/UX: none.
- ERRORS: constraint violations map to service errors in later tasks.
- SECURITY: the application role has no delete on these tables in production policy.
- ACCEPTANCE CRITERIA:
  - AC-004-01: Duplicate student number and email are rejected case-insensitively.
  - AC-004-02: A user with role `student` requires a linked student; other roles forbid it.
  - AC-004-03: Archived status requires `archived_at`; active forbids it.
  - AC-004-04: The updated-at trigger fires on every update.
- TEST CASES:
  - TEST-004-01 — Pre: migrated database. Data: two students with the same number in
    different case. Steps: insert both. Expected: unique violation on the second.
  - TEST-004-02 — Pre: migrated database. Data: a staff user with a student id. Steps:
    insert. Expected: check violation.
  - TEST-004-03 — Pre: migrated database. Data: an archived student without
    `archived_at`. Steps: insert. Expected: check violation.
  - TEST-004-04 — Pre: existing student. Data: a name update. Steps: update and read
    `updated_at`. Expected: a later timestamp.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Apply migrations to a clean database.
  2. Run the integration tests.
  3. Record `EXPLAIN` for a sample student search.
- DEFINITION OF DONE:
  - [ ] All constraints exist and are tested.
  - [ ] Indexes exist for the documented queries.
  - [ ] Triggers fire.
  - [ ] Walkthrough entry appended.

### TASK-005 — Schema part B: attempts, evidence, revisions, audit, notifications and rate limits

- STATUS: Done | PRIORITY: Critical | MODULE: database
- OBJECTIVE: Implement the attempt, slip, revision, audit, notification, settings and
  rate-limit tables with uniqueness, concurrency and append-only protection.
- BUSINESS VALUE: This schema holds the exam evidence and the defensible history.
- RELATED: REQ-003 to REQ-006, REQ-015, REQ-016, REQ-020, REQ-025, REQ-027; FEAT-008 to
  FEAT-015, FEAT-022, FEAT-023; no screen; BR-009 to BR-026, BR-038, BR-039, BR-050;
  ENT-007 to ENT-013; no API.
- DEPENDENCIES: TASK-004.
- PRECONDITIONS: Part A is migrated.
- SCOPE: Add the remaining enums and the seven tables in 6.15.9 to 6.15.15, including the
  composite subject/category foreign key, the partial unique current slip index, the
  attempt identity unique key and the audit append-only trigger.
- STEPS:
  1. Create enums `attempt_result`, `attempt_status`, `revision_action`,
     `notification_type`, `notification_channel`, `delivery_status`.
  2. Create `exam_attempts` with checks, the composite FK and the unique identity key.
  3. Create `result_slips` with the size check, unique revision and partial current index.
  4. Create `attempt_revisions`, `audit_log`, `notifications`, `rate_limit_events`.
  5. Create the audit trigger that raises on update and delete.
  6. Add indexes from 6.15.18.
  7. Write integration tests for every constraint and the trigger.
- FILES: Proposed: `web/src/db/schema/attempts.ts`, `slips.ts`, `audit.ts`,
  `notifications.ts`, `rate-limits.ts`, `web/src/db/migrations/0002_*.sql`,
  `web/src/modules/attempts/attempts.repository.test.ts`.
- DATA & INTEGRATION: PostgreSQL; no rows yet.
- RULES: BR-009, BR-010, BR-011, BR-012, BR-013, BR-014, BR-015, BR-022, BR-023,
  BR-024, BR-038, BR-039, BR-050.
- UI/UX: none.
- ERRORS: unique and check violations map to `CONFLICT` and `VALIDATION_ERROR` in the
  service layer.
- SECURITY: the audit table is append-only; the app role has no update or delete.
- ACCEPTANCE CRITERIA:
  - AC-005-01: A duplicate attempt identity is rejected.
  - AC-005-02: A subject cannot be attached to the wrong category.
  - AC-005-03: Two current slips for one attempt are rejected.
  - AC-005-04: Updating or deleting an audit row raises an exception.
  - AC-005-05: Attempt score and number checks reject invalid values.
- TEST CASES:
  - TEST-005-01 — Pre: student and subjects seeded. Data: duplicate attempt. Steps:
    insert twice. Expected: unique violation.
  - TEST-005-02 — Pre: subjects seeded. Data: attempt with a subject from another
    category. Steps: insert. Expected: foreign key violation.
  - TEST-005-03 — Pre: attempt with one current slip. Data: a second current slip.
    Steps: insert. Expected: partial unique violation.
  - TEST-005-04 — Pre: one audit row. Data: an update statement. Steps: execute.
    Expected: exception and unchanged row.
  - TEST-005-05 — Pre: student and subject. Data: score 101 and attempt 0. Steps: insert
    each. Expected: check violations.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Apply migrations to a clean database.
  2. Run the integration tests.
  3. Confirm the audit trigger in the database.
- DEFINITION OF DONE:
  - [ ] All constraints are tested.
  - [ ] The audit trigger is enabled.
  - [ ] Indexes match 6.15.18.
  - [ ] Walkthrough entry appended.

### TASK-006 — Seed the catalogue, courses and settings

- STATUS: Done | PRIORITY: High | MODULE: database
- OBJECTIVE: Seed the approved courses, five categories, all subjects, settings and
  catalogue version, idempotently.
- BUSINESS VALUE: Attempt entry and progress are impossible without the catalogue.
- RELATED: REQ-002, REQ-035; FEAT-007; SCR-011; FLOW-019; BR-002, BR-047, BR-051;
  ENT-003, ENT-004, ENT-005, ENT-012; no API.
- DEPENDENCIES: TASK-004.
- PRECONDITIONS: Part A schema is migrated.
- SCOPE: Implement `src/db/seed/catalogue.ts` with upserts for six courses, five
  categories, 43 subject rows and settings keys, and a development fixture script that is
  never used in production.
- STEPS:
  1. Define the seed data exactly as in 6.15.17.
  2. Upsert by natural keys (`code`, `category_code + code`), never delete.
  3. Set `catalogue.version` and `catalogue.effective_date`.
  4. Add a `db:seed` script that fails if `NODE_ENV=production` unless an explicit flag is
     provided.
  5. Add development fixtures in `src/db/seed/dev.ts` guarded by
     `E2E_SEED_ENABLED` or `NODE_ENV=test`.
  6. Add an integration test for counts and idempotency.
- FILES: Proposed: `web/src/db/seed/catalogue.ts`, `web/src/db/seed/dev.ts`,
  `web/src/db/seed/catalogue.test.ts`.
- DATA & INTEGRATION: PostgreSQL.
- RULES: BR-002, BR-047, BR-051.
- UI/UX: the catalogue page later reads these rows.
- ERRORS: a partial seed rolls back; re-running does not duplicate.
- SECURITY: no real student data in fixtures; fixtures are clearly synthetic.
- ACCEPTANCE CRITERIA:
  - AC-006-01: The counts are 6 courses, 5 categories, 13 + 13 + 7 + 9 + 1 subjects.
  - AC-006-02: Running the seed twice produces the same counts.
  - AC-006-03: The version and effective date are present.
  - AC-006-04: Production seeding refuses to run without explicit approval.
- TEST CASES:
  - TEST-006-01 — Pre: migrated database. Data: none. Steps: run seed. Expected: exact
    counts.
  - TEST-006-02 — Pre: seeded database. Data: none. Steps: run seed again. Expected:
    unchanged counts.
  - TEST-006-03 — Pre: production-like env. Data: none. Steps: run seed. Expected: refusal.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Seed a clean database and query counts.
  2. Run the seed twice.
  3. Record the output.
- DEFINITION OF DONE:
  - [ ] Seed counts match the approved catalogue.
  - [ ] Idempotency is proven.
  - [ ] Production guard works.
  - [ ] Walkthrough entry appended.

### TASK-007 — Authentication, password hashing and sign-in

- STATUS: Done | PRIORITY: Critical | MODULE: auth
- OBJECTIVE: Implement Auth.js Credentials, Argon2id hashing, sign-in, sign-out and the
  session contract.
- BUSINESS VALUE: Real identity replaces the trial's role selector.
- RELATED: REQ-014, REQ-018, REQ-034, REQ-037, REQ-039; FEAT-001; SCR-001, SCR-016;
  FLOW-001, FLOW-002, FLOW-017; BR-034, BR-035, BR-036, BR-037; ENT-001, ENT-013;
  API-001, API-002, API-023.
- DEPENDENCIES: TASK-002, TASK-004, TASK-005, TASK-010.
- PRECONDITIONS: The users table exists; design tokens are available.
- SCOPE: Add `@node-rs/argon2` and Auth.js v5; configure the Credentials provider, JWT
  callbacks and session; implement the sign-in page, sign-out action and login throttling
  against `rate_limit_events`.
- STEPS:
  1. Implement `hashPassword` and `verifyPassword` with the approved Argon2id parameters
     and a dummy hash for unknown emails.
  2. Configure Auth.js with the Credentials provider, JWT strategy, 8-hour max age and
     15-minute rolling update; expose id, role and `mustChangePassword` in the session.
  3. Implement the credentials check with normalisation, rate limiting, active-account
     check and a generic failure.
  4. Build SCR-001 per FORM-001 and the design system, with the navy brand panel, error
     summary and accessible states.
  5. Implement `signOutAction` and the session route.
  6. Add structured logs without PII.
  7. Write unit tests for hashing and integration tests for the provider and throttle.
- FILES: Proposed: `web/src/modules/auth/config.ts`, `password.ts`, `policy.ts`,
  `actions.ts`, `web/src/app/(auth)/sign-in/page.tsx`,
  `web/src/app/(auth)/sign-in/sign-in-form.tsx`,
  `web/src/app/api/auth/[...nextauth]/route.ts`,
  `web/src/modules/auth/auth.test.ts`.
- DATA & INTEGRATION: `users`, `rate_limit_events`.
- RULES: BR-034, BR-035, BR-036, BR-037.
- UI/UX: SCR-001 and FORM-001; no gradients, no emoji, white form panel, navy brand panel,
  generic error, keyboard operable.
- ERRORS: wrong password, unknown email, disabled account, throttled, server error; all
  failures are safe and non-enumerating.
- SECURITY: cookie `httpOnly`, `secure` in production, `sameSite=lax`; no password logged;
  dummy hash verification for unknown emails.
- ACCEPTANCE CRITERIA:
  - AC-007-01: Correct credentials create a session and wrong credentials fail generically.
  - AC-007-02: Six failures for one email in 15 minutes are throttled.
  - AC-007-03: A disabled account cannot sign in.
  - AC-007-04: Sign-out clears access.
  - AC-007-05: The hash parameters match BR-034.
- TEST CASES:
  - TEST-007-01 — Pre: an active admin and staff. Data: correct passwords. Steps: sign in
    as each. Expected: sessions with the correct role.
  - TEST-007-02 — Pre: one account. Data: a wrong password six times. Steps: attempt each.
    Expected: generic failure and a throttle on the sixth.
  - TEST-007-03 — Pre: an inactive account. Data: correct password. Steps: sign in.
    Expected: refusal with the generic message.
  - TEST-007-04 — Pre: signed in. Data: none. Steps: sign out and revisit a protected
    page. Expected: redirect to sign-in.
  - TEST-007-05 — Pre: unit test. Data: a known password. Steps: hash and verify.
    Expected: a valid Argon2id encoded hash and a successful verify.
- TEST TYPE: Unit, integration and browser verification.
- VERIFICATION:
  1. Run `npm run test:unit -- auth`.
  2. Run the auth integration tests.
  3. Manually verify sign-in, throttle and sign-out; record the result.
- DEFINITION OF DONE:
  - [ ] Sign-in and sign-out work end to end.
  - [ ] Throttling is server-side.
  - [ ] Cookie flags are correct.
  - [ ] Walkthrough entry appended.

### TASK-008 — Authorization, route protection and data scoping

- STATUS: Done | PRIORITY: Critical | MODULE: auth
- OBJECTIVE: Enforce the permission matrix on the server for pages, actions and records.
- BUSINESS VALUE: Prevents staff, students and anonymous users from crossing boundaries.
- RELATED: REQ-014, REQ-019, REQ-042; FEAT-002; SCR-019; FLOW-018; BR-032, BR-049,
  BR-053, BR-054; ENT-001, ENT-002; API-001.
- DEPENDENCIES: TASK-007.
- PRECONDITIONS: Authentication works.
- SCOPE: Implement `requireUser`, `requireRole`, the per-request cached current user,
  middleware redirect, the `(app)` layout gate and ownership helpers.
- STEPS:
  1. Implement `getCurrentUser()` with React `cache()`, reading the account from the
     database and rejecting inactive accounts.
  2. Implement `requireUser()` and `requireRole(...roles)` returning typed results or
     throwing a redirect.
  3. Add middleware that redirects page requests without a session cookie, without
     database access.
  4. Gate the `(app)` and `(student)` layouts; implement the forced-password redirect.
  5. Implement a minimal `/forbidden` page and a `notFound()` helper for out-of-scope
     records.
  6. Add unit tests for the permission matrix and integration tests for scoping helpers.
- FILES: Proposed: `web/src/modules/auth/guards.ts`, `policy.ts`,
  `web/src/middleware.ts`, `web/src/app/(app)/layout.tsx`,
  `web/src/app/forbidden/page.tsx`, `web/src/modules/auth/policy.test.ts`.
- DATA & INTEGRATION: `users`, `students`.
- RULES: BR-032, BR-049, BR-053, BR-054.
- UI/UX: 403 page from SCR-019; no data leaks; redirects preserve an internal callback.
- ERRORS: 401/403/404 semantics; inactive account signed out; feature-flag routes 404.
- SECURITY: role always from the database; no role parameter; deny by default.
- ACCEPTANCE CRITERIA:
  - AC-008-01: Anonymous page requests redirect; action requests return 401.
  - AC-008-02: A staff account receives 403 on admin-only routes.
  - AC-008-03: A deactivated account loses access on the next request.
  - AC-008-04: A student helper returns 404 for another student's record (Phase 2).
  - AC-008-05: `must_change_password` gates other pages.
- TEST CASES:
  - TEST-008-01 — Pre: signed out. Data: none. Steps: open `/dashboard`. Expected:
    redirect to `/sign-in` with a callback.
  - TEST-008-02 — Pre: staff session. Data: none. Steps: open `/settings/accounts`.
    Expected: 403.
  - TEST-008-03 — Pre: session. Data: deactivate the account. Steps: make another request.
    Expected: redirect or 401.
  - TEST-008-04 — Pre: student fixture. Data: another student's id. Steps: call the
    ownership helper. Expected: 404.
- TEST TYPE: Unit, integration and browser verification.
- VERIFICATION:
  1. Run the policy unit tests.
  2. Run the authorization integration tests.
  3. Verify the redirect and 403 states in a browser.
- DEFINITION OF DONE:
  - [ ] Every protected route is gated.
  - [ ] Actions enforce roles independently.
  - [ ] No role is accepted from the client.
  - [ ] Walkthrough entry appended.

### TASK-009 — Application shell and navigation

- STATUS: Done | PRIORITY: High | MODULE: shared
- OBJECTIVE: Build the authenticated shell: sidebar, header, breadcrumbs, user menu,
  mobile navigation and skip link.
- BUSINESS VALUE: Every screen needs consistent, role-aware navigation.
- RELATED: REQ-010 to REQ-013; FEAT-019, FEAT-024; SCR-002 to SCR-016; FLOW-011;
  BR-032; no entity; no API.
- DEPENDENCIES: TASK-008, TASK-010.
- PRECONDITIONS: Roles and design primitives exist.
- SCOPE: Implement CMP-001, CMP-002, CMP-004, CMP-005, CMP-006, CMP-007 and
  CMP-027, with role filtering, active states and responsive behaviour.
- STEPS:
  1. Build the sidebar with the items and icons in 6.8.2, filtered by role.
  2. Implement active state, `aria-current="page"` and a gold active indicator.
  3. Build the header with breadcrumbs, notification link and user menu.
  4. Add the mobile sheet with focus trap, Escape, overlay click and focus return.
  5. Add the skip link to `#main` and ensure the `main` landmark.
  6. Wire sign-out and profile links.
  7. Verify keyboard order at desktop and mobile widths.
- FILES: Proposed: `web/src/components/app/app-sidebar.tsx`, `top-bar.tsx`,
  `breadcrumbs.tsx`, `user-menu.tsx`, `mobile-nav-sheet.tsx`,
  `web/src/app/(app)/layout.tsx`, `globals.css` tokens already present.
- DATA & INTEGRATION: Current user from the layout.
- RULES: BR-032.
- UI/UX: 248 px navy sidebar, 72 px header, white content, no dead links, 40 px targets.
- ERRORS: missing role falls back to the least privilege; unknown route shows 404.
- SECURITY: navigation hides but never substitutes for authorization.
- ACCEPTANCE CRITERIA:
  - AC-009-01: Staff see no Accounts or Audit items; administrators do.
  - AC-009-02: The active item is marked and announced.
  - AC-009-03: Mobile navigation is focus-trapped and returns focus.
  - AC-009-04: Every navigation item reaches a real screen.
  - AC-009-05: The skip link is the first focusable element.
- TEST CASES:
  - TEST-009-01 — Pre: staff session. Data: none. Steps: inspect the sidebar. Expected:
    no admin items.
  - TEST-009-02 — Pre: admin session. Data: none. Steps: select Audit. Expected: active
    state and `/audit`.
  - TEST-009-03 — Pre: mobile viewport. Data: none. Steps: open and close the sheet with
    keyboard. Expected: focus trapped, Escape closes, focus returns.
  - TEST-009-04 — Pre: any page. Data: none. Steps: press Tab once. Expected: skip link
    visible.
- TEST TYPE: Browser verification and Playwright.
- VERIFICATION:
  1. Run the shell Playwright spec.
  2. Check desktop, tablet and mobile widths.
  3. Record screenshots or results.
- DEFINITION OF DONE:
  - [ ] Role-aware navigation works.
  - [ ] Keyboard and focus behaviour pass.
  - [ ] No dead links.
  - [ ] Walkthrough entry appended.

### TASK-010 — Design tokens, primitives and shared states

- STATUS: Done | PRIORITY: High | MODULE: shared
- OBJECTIVE: Implement the design tokens and the shared UI primitives used by every
  screen, including states and accessibility.
- BUSINESS VALUE: Consistency and accessibility are cheaper to build once than per screen.
- RELATED: REQ-038; FEAT-001; SCR-001 to SCR-020; BR-040; no entity; no API.
- DEPENDENCIES: TASK-001.
- PRECONDITIONS: The application builds.
- SCOPE: Add the token set from 6.9.2 to `globals.css`, map it into Tailwind, configure
  the font, and build CMP-040 to CMP-054, CMP-010 shell, CMP-016, CMP-017, CMP-018,
  CMP-019, CMP-020, CMP-021, CMP-045, CMP-050, CMP-051 and CMP-052.
- STEPS:
  1. Define light tokens and the disabled dark token set; no gradient definitions.
  2. Map tokens to Tailwind theme names; forbid raw hex in components.
  3. Load Inter with `next/font`.
  4. Implement button variants and sizes, inputs, selects, textareas, fields, checkbox
     group, badges, cards, dialogs, confirm dialogs, skeletons, empty and error states,
     and the toast region.
  5. Implement focus rings, disabled, loading and error states exactly as specified.
  6. Add a component gallery route for internal review only (not in navigation).
  7. Check contrast and keyboard behaviour.
- FILES: Proposed: `web/src/app/globals.css`, `web/src/components/ui/*`,
  `web/src/components/app/{status-badge,result-badge,empty-state,error-state,kpi-card}.tsx`,
  `web/src/app/(app)/design/page.tsx` (development only).
- DATA & INTEGRATION: none.
- RULES: BR-040.
- UI/UX: section 6.9; no gradients; no emoji; white background; navy and gold accents.
- ERRORS: error and empty states are part of the primitives.
- SECURITY: no user data in the gallery.
- ACCEPTANCE CRITERIA:
  - AC-010-01: All light tokens exist and components use them.
  - AC-010-02: Button, input and dialog states match 6.9.6.
  - AC-010-03: Focus rings are visible on every interactive control.
  - AC-010-04: No component contains a raw hex value.
  - AC-010-05: The gallery is not linked from navigation.
- TEST CASES:
  - TEST-010-01 — Pre: component gallery. Data: none. Steps: inspect each primitive.
    Expected: all variants and states render.
  - TEST-010-02 — Pre: keyboard. Data: none. Steps: tab through the gallery. Expected:
    visible focus on every control.
  - TEST-010-03 — Pre: source scan. Data: none. Steps: search components for `#`. Expected:
    no raw hex.
  - TEST-010-04 — Pre: dialog open. Data: none. Steps: press Escape. Expected: closes and
    returns focus.
- TEST TYPE: Static and browser verification.
- VERIFICATION:
  1. Run lint and typecheck.
  2. Inspect the gallery at 320, 768 and 1440 px.
  3. Record contrast and focus results.
- DEFINITION OF DONE:
  - [ ] Tokens and primitives are complete.
  - [ ] Contrast and focus pass.
  - [ ] No raw hex in components.
  - [ ] Walkthrough entry appended.

### TASK-011 — Action result, errors, request IDs and toasts

- STATUS: Done | PRIORITY: High | MODULE: shared
- OBJECTIVE: Provide one typed result contract, one error taxonomy and consistent
  client feedback.
- BUSINESS VALUE: Predictable failures and traceable support without leaking internals.
- RELATED: REQ-030; FEAT-029; all screens; BR-054, BR-056; no entity; all APIs.
- DEPENDENCIES: TASK-001, TASK-010.
- PRECONDITIONS: Primitives exist.
- SCOPE: Implement `lib/action-result.ts`, `lib/request-id.ts`, the server action wrapper,
  error mapping and the toast region.
- STEPS:
  1. Define `ErrorCode` and `ActionResult` exactly as 6.16.1.
  2. Implement the action wrapper: request ID, `requireUser`, input parse, service call,
     error mapping, log and `revalidatePath` hook.
  3. Map known domain errors and PostgreSQL codes (23505, 23503, 23514) to safe codes.
  4. Add the `sonner` toast region with success, error and info styles and live regions.
  5. Add an `error.tsx` and `global-error.tsx` that show a request ID and retry.
  6. Add unit tests for the mapping and a test that unexpected errors never include the
     original message.
- FILES: Proposed: `web/src/lib/action-result.ts`, `request-id.ts`, `logger.ts`,
  `web/src/modules/shared/action-wrapper.ts`,
  `web/src/components/app/toast-region.tsx`, `web/src/app/error.tsx`,
  `web/src/app/global-error.tsx`.
- DATA & INTEGRATION: none.
- RULES: BR-054, BR-056.
- UI/UX: toasts are announced, do not replace inline errors, and never claim an unsent
  email.
- ERRORS: validation, conflict, stale, forbidden, internal.
- SECURITY: no SQL, paths, stack traces or secrets in messages.
- ACCEPTANCE CRITERIA:
  - AC-011-01: Every action returns the typed result.
  - AC-011-02: An unexpected error returns `INTERNAL` with a request ID.
  - AC-011-03: The request ID appears in the log.
  - AC-011-04: Toasts are announced and dismissible.
- TEST CASES:
  - TEST-011-01 — Pre: unit test. Data: a unique violation. Steps: map it. Expected:
    `CONFLICT` with field errors.
  - TEST-011-02 — Pre: unit test. Data: an unexpected error. Steps: map it. Expected:
    `INTERNAL` and no original text.
  - TEST-011-03 — Pre: browser. Data: a forced failure. Steps: submit. Expected: a toast
    and inline message with a request ID.
- TEST TYPE: Unit and browser verification.
- VERIFICATION:
  1. Run the unit tests.
  2. Trigger a failure in development and confirm the request ID appears.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] Result type is used by every action.
  - [ ] Error mapping is tested.
  - [ ] No internal detail leaks.
  - [ ] Walkthrough entry appended.

### TASK-012 — Audit logging service

- STATUS: Done | PRIORITY: High | MODULE: audit
- OBJECTIVE: Write and query append-only audit entries for every mutation.
- BUSINESS VALUE: Verification and corrections must be defensible.
- RELATED: REQ-020, REQ-026; FEAT-022; SCR-008, SCR-015; BR-039, BR-055, BR-056;
  ENT-010; no public API.
- DEPENDENCIES: TASK-005, TASK-011.
- PRECONDITIONS: The audit table and trigger exist.
- SCOPE: Implement `writeAudit` inside transactions, `listAudit`, `listEntityActivity`, a
  sanitiser and action keys.
- STEPS:
  1. Define the action key list (`student.created`, `attempt.verified`, etc.).
  2. Implement `writeAudit(tx, entry)` requiring a transaction client.
  3. Sanitise before/after values: drop password hashes, tokens, signed URLs and storage
     keys; cap value length.
  4. Implement list and entity activity queries with pagination and filters.
  5. Add integration tests that a mutation and its audit commit or roll back together.
  6. Verify the database trigger rejects update and delete.
- FILES: Proposed: `web/src/modules/audit/audit.service.ts`,
  `audit.repository.ts`, `audit.schema.ts`, `audit.test.ts`.
- DATA & INTEGRATION: `audit_log`.
- RULES: BR-039, BR-055, BR-056.
- UI/UX: none on this task; used by SCR-008 and SCR-015.
- ERRORS: an audit failure rolls back the mutation.
- SECURITY: no secrets in payloads; append-only enforcement.
- ACCEPTANCE CRITERIA:
  - AC-012-01: A successful mutation writes exactly one audit row.
  - AC-012-02: A failed mutation writes no audit row.
  - AC-012-03: Update and delete on audit are rejected.
  - AC-012-04: The sanitiser removes secrets.
- TEST CASES:
  - TEST-012-01 — Pre: test transaction. Data: a mutation with audit. Steps: commit.
    Expected: both rows exist.
  - TEST-012-02 — Pre: test transaction. Data: an audit insert followed by a rollback.
    Steps: roll back. Expected: no audit row.
  - TEST-012-03 — Pre: an audit row. Data: an update. Steps: execute. Expected: exception.
  - TEST-012-04 — Pre: a payload containing a hash and a path. Data: sanitise. Steps:
    inspect. Expected: both removed.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Run the audit integration tests.
  2. Inspect a real audit row from a test mutation.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] Audit is transactional.
  - [ ] Trigger protection is proven.
  - [ ] Sanitiser is tested.
  - [ ] Walkthrough entry appended.

### TASK-013 — Rate limiting service and cleanup

- STATUS: Done | PRIORITY: High | MODULE: auth
- OBJECTIVE: Provide DB-backed throttling for sign-in, exports and upload intents with
  cleanup.
- BUSINESS VALUE: Reduces brute force and export abuse without adding infrastructure.
- RELATED: REQ-018, REQ-026; FEAT-001; SCR-001; BR-035, BR-055; ENT-013;
  API-001, API-025.
- DEPENDENCIES: TASK-005, TASK-007, TASK-011.
- PRECONDITIONS: The rate-limit table exists.
- SCOPE: Implement `consume(bucket, limit, windowMs)`, hashed keys, cleanup, and wire the
  sign-in limit. Export and upload limits are wired in their tasks.
- STEPS:
  1. Implement a sliding-window count with a single parameterised query.
  2. Hash the email and IP with a server-side salt; never store raw values.
  3. Implement `retryAfter` and a `RATE_LIMITED` result.
  4. Add the cleanup function used by API-025.
  5. Replace the inline login check from TASK-007 with the shared service, preserving behaviour.
  6. Add unit tests with an injected clock and integration tests for the window boundary.
- FILES: Proposed: `web/src/lib/rate-limit.ts`, `web/src/lib/rate-limit.test.ts`,
  `web/src/modules/audit/cleanup.ts`.
- DATA & INTEGRATION: `rate_limit_events`.
- RULES: BR-035, BR-055.
- UI/UX: a clear retry message; no account enumeration.
- ERRORS: database failure fails closed for sign-in (deny) and logs.
- SECURITY: hashed keys; no raw PII.
- ACCEPTANCE CRITERIA:
  - AC-013-01: The sixth attempt in the window is rejected.
  - AC-013-02: The limit resets after the window.
  - AC-013-03: Cleanup removes only old rows.
  - AC-013-04: The bucket contains no raw email or IP.
- TEST CASES:
  - TEST-013-01 — Pre: empty table. Data: five consumes. Steps: consume a sixth.
    Expected: allowed for five, rejected for six.
  - TEST-013-02 — Pre: a full bucket. Data: an advanced clock. Steps: consume after the
    window. Expected: allowed.
  - TEST-013-03 — Pre: old and new rows. Data: cleanup. Steps: run. Expected: only old
    rows removed.
- TEST TYPE: Unit and integration.
- VERIFICATION:
  1. Run the unit tests with a fake clock.
  2. Run the integration boundary tests.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] Window logic is exact.
  - [ ] Keys are hashed.
  - [ ] Cleanup is safe.
  - [ ] Walkthrough entry appended.

### TASK-014 — Storage adapter, signed uploads and signed downloads

- STATUS: Done | PRIORITY: Critical | MODULE: slips
- OBJECTIVE: Implement the private slip storage pipeline: signed upload, inspection,
  move, signed download and quarantine deletion.
- BUSINESS VALUE: Confidential evidence must never be public and must be verifiable.
- RELATED: REQ-005, REQ-027; FEAT-009; SCR-006, SCR-008; FLOW-006; BR-022, BR-023,
  BR-024, BR-057, BR-058; ENT-008; API-007, API-008, API-019, API-025.
- DEPENDENCIES: TASK-002, TASK-005.
- PRECONDITIONS: A private `result-slips` bucket exists with a 10 MiB limit and the MIME
  allowlist.
- SCOPE: Implement the server-only Supabase adapter, the upload key, object inspection,
  finalisation move, signed download and discard.
- STEPS:
  1. Create the server-only Supabase client with the service role.
  2. Implement `createUploadIntent` and an HMAC-signed upload key (actor, path, filename,
     MIME, size, issued time, nonce).
  3. Implement `inspect`: existence, size, MIME, magic bytes, SHA-256.
  4. Implement `finalise`: move from quarantine to the final path, with compensation on
     failure.
  5. Implement `signDownload` with a 60-second TTL.
  6. Implement `discard` for unreferenced quarantine objects.
  7. Add unit tests with an in-memory adapter and integration tests against a test bucket.
- FILES: Proposed: `web/src/modules/slips/storage.ts`, `upload-key.ts`, `inspect.ts`,
  `storage.test.ts`, `web/src/app/api/slips/[attemptId]/route.ts`.
- DATA & INTEGRATION: Supabase Storage private bucket.
- RULES: BR-022, BR-023, BR-024, BR-057, BR-058.
- UI/UX: none; consumed by the dropzone and viewer.
- ERRORS: expired key, wrong actor, missing object, wrong size, wrong type, storage
  failure; all safe.
- SECURITY: `import "server-only"`; no public URL; no bucket listing; path traversal
  impossible with UUID paths; signed URL never logged.
- ACCEPTANCE CRITERIA:
  - AC-014-01: Only allowed types with matching magic bytes are accepted.
  - AC-014-02: A file over 10 MiB is rejected before a row exists.
  - AC-014-03: The final object is private and reachable only through a signed URL.
  - AC-014-04: A key for another actor or an expired key is rejected.
  - AC-014-05: Discard removes only an unreferenced quarantine object.
- TEST CASES:
  - TEST-014-01 — Pre: test bucket. Data: a valid PDF. Steps: intent, upload, inspect,
    finalise. Expected: a private object and a success.
  - TEST-014-02 — Pre: test bucket. Data: a PNG renamed to `.pdf`. Steps: inspect.
    Expected: `UNSUPPORTED_FILE_TYPE`.
  - TEST-014-03 — Pre: valid attempt. Data: none. Steps: request the download route.
    Expected: a 302 to a signed URL with a short TTL.
  - TEST-014-04 — Pre: signed key. Data: an expired key. Steps: finalise. Expected:
    `UPLOAD_EXPIRED`.
- TEST TYPE: Unit and integration.
- VERIFICATION:
  1. Run the storage unit tests.
  2. Run the integration tests against the test bucket.
  3. Confirm no public URL works.
- DEFINITION OF DONE:
  - [ ] Upload, inspect, move and download work.
  - [ ] Private access is proven.
  - [ ] Failures clean up or are covered by cron.
  - [ ] Walkthrough entry appended.

### TASK-015 — Window, progress and status calculations

- STATUS: Done | PRIORITY: Critical | MODULE: progress
- OBJECTIVE: Implement and unit-test the pure business calculations for deadlines,
  progress and window status.
- BUSINESS VALUE: The regulator-facing numbers must be exact and independently testable.
- RELATED: REQ-007, REQ-008, REQ-009, REQ-022, REQ-028; FEAT-016, FEAT-017, FEAT-018;
  SCR-005, SCR-010; BR-001 to BR-008, BR-040, BR-047; ENT-005, ENT-007; no API.
- DEPENDENCIES: TASK-004.
- PRECONDITIONS: The catalogue tables exist.
- SCOPE: Implement `lib/dates.ts`, `modules/progress/window.ts`, `progress.ts` and
  `status.ts` with injected `today`.
- STEPS:
  1. Implement `todayInBangkok`, `formatDateOnly`, `parseDateOnly`, `lastDayOfMonth`.
  2. Implement `computeWindow(firstExamDate)` using the BR-004 formula.
  3. Implement `computeProgress(attempts, subjects)` for lifetime and in-window counts.
  4. Implement `classifyWindow` with the BR-006 precedence and MER handling.
  5. Implement attempt-number suggestion.
  6. Add exhaustive unit tests for month ends, leap years, 0/1/90/91 days, MER, removed
     categories and duplicate attempts.
- FILES: Proposed: `web/src/lib/dates.ts`, `web/src/modules/progress/window.ts`,
  `progress.ts`, `status.ts`, `suggest-attempt.ts`, `*.test.ts`.
- DATA & INTEGRATION: pure functions; no I/O.
- RULES: BR-001 to BR-008, BR-040, BR-047.
- UI/UX: none; consumed by the profile, dashboard and reports.
- ERRORS: invalid date strings return a typed error; they never throw to the UI.
- SECURITY: no data access.
- ACCEPTANCE CRITERIA:
  - AC-015-01: The five worked examples in BR-004 produce the exact deadlines.
  - AC-015-02: The 90-day boundary is inclusive and 91 is in progress.
  - AC-015-03: MER never receives a deadline.
  - AC-015-04: Verified non-pass attempts do not count.
  - AC-015-05: Attempt suggestion is correct for empty and non-empty history.
- TEST CASES:
  - TEST-015-01 — Pre: none. Data: first exam 2026-10-20. Steps: compute. Expected:
    deadline 2028-04-30.
  - TEST-015-02 — Pre: none. Data: 90 and 91 days remaining. Steps: classify. Expected:
    due 90 and in progress.
  - TEST-015-03 — Pre: none. Data: MER attempts. Steps: compute. Expected: pending rule
    and no deadline.
  - TEST-015-04 — Pre: none. Data: a verified fail and an awaiting pass. Steps: compute
    progress. Expected: zero counted.
  - TEST-015-05 — Pre: none. Data: attempts 1 and 3. Steps: suggest. Expected: 4.
- TEST TYPE: Unit.
- VERIFICATION:
  1. Run the unit tests.
  2. Check coverage for the boundary table.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] All formulas are implemented.
  - [ ] Boundary tests pass.
  - [ ] No timezone-dependent test.
  - [ ] Walkthrough entry appended.

### TASK-016 — Shared Zod schemas and parsers

- STATUS: Done | PRIORITY: High | MODULE: shared
- OBJECTIVE: Define every input contract once, with parse helpers for FormData and
  search parameters.
- BUSINESS VALUE: Server validation is consistent and testable across screens.
- RELATED: all requirements with input; all forms; BR-009 to BR-013, BR-027 to BR-029,
  BR-041 to BR-043; ENT-001 to ENT-008; all actions.
- DEPENDENCIES: TASK-004, TASK-005.
- PRECONDITIONS: The schema exists.
- SCOPE: Implement `student.schema.ts`, `attempt.schema.ts`, `auth.schema.ts`,
  `account.schema.ts`, `report.schema.ts`, `list.schema.ts`, plus shared refinements.
- STEPS:
  1. Implement trim, lowercase email, control-character rejection and length limits.
  2. Implement date-only refinement and the Bangkok future-date check.
  3. Implement score, attempt and page-size refinements.
  4. Implement `parseFormData(schema, formData)` that joins repeated keys.
  5. Implement list schemas with whitelisted sort fields and fallbacks.
  6. Add table-driven unit tests for valid and invalid cases.
- FILES: Proposed: `web/src/modules/students/student.schema.ts`,
  `web/src/modules/attempts/attempt.schema.ts`,
  `web/src/modules/auth/auth.schema.ts`,
  `web/src/modules/accounts/account.schema.ts`,
  `web/src/modules/reporting/report.schema.ts`,
  `web/src/lib/list-params.ts`, `*.test.ts`.
- DATA & INTEGRATION: none.
- RULES: BR-009, BR-010, BR-011, BR-012, BR-013, BR-027, BR-028, BR-029, BR-041,
  BR-042, BR-043.
- UI/UX: error messages map to the fields in section 6.12.
- ERRORS: `VALIDATION_ERROR` with a field map.
- SECURITY: reject unknown keys; never pass raw `FormData` to a service.
- ACCEPTANCE CRITERIA:
  - AC-016-01: A future exam date is rejected with the field mapped.
  - AC-016-02: Score, attempt and page bounds are rejected outside range.
  - AC-016-03: An unknown sort field falls back to the default.
  - AC-016-04: Repeated checkbox values parse into an array.
- TEST CASES:
  - TEST-016-01 — Pre: none. Data: tomorrow in Bangkok. Steps: parse. Expected: field
    error on `examDate`.
  - TEST-016-02 — Pre: none. Data: score 100.01 and attempt 0. Steps: parse. Expected:
    two field errors.
  - TEST-016-03 — Pre: none. Data: `sort=password_hash`. Steps: parse. Expected: default
    sort.
  - TEST-016-04 — Pre: none. Data: two `examTypes` entries. Steps: parse. Expected: a
    two-item array.
- TEST TYPE: Unit.
- VERIFICATION:
  1. Run the schema unit tests.
  2. Confirm field names match the form specification.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] All schemas exist and are tested.
  - [ ] FormData parsing is shared.
  - [ ] Error messages match the design.
  - [ ] Walkthrough entry appended.

### TASK-017 — Students list

- STATUS: Done | PRIORITY: High | MODULE: students
- OBJECTIVE: Build the searchable, filterable, paginated student directory.
- BUSINESS VALUE: Staff need to find a student quickly.
- RELATED: REQ-001, REQ-021; FEAT-004, FEAT-005; SCR-003; FLOW-011; BR-041, BR-042,
  BR-043; ENT-002, ENT-006; no API.
- DEPENDENCIES: TASK-008, TASK-009, TASK-010, TASK-015, TASK-016.
- PRECONDITIONS: Students can be seeded; the shell exists.
- SCOPE: Implement the page, service and repository for the student list, including
  URL state, role gating, table and mobile card modes.
- STEPS:
  1. Implement the repository query with filters, whitelisted sort, count and pagination.
  2. Implement the service that shapes rows, including progress per exam type and the
     nearest deadline from TASK-015.
  3. Build the page with CMP-003, CMP-012, CMP-013, CMP-010, CMP-022, CMP-025, CMP-015.
  4. Implement the mobile card list with the same data and a visible action.
  5. Add `loading.tsx` and `error.tsx`; implement empty states for no students and no
     matches.
  6. Hide the create action for staff and enforce it server-side in TASK-020.
- FILES: Proposed: `web/src/app/(app)/students/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/modules/students/students.service.ts`, `students.repository.ts`,
  `components/student-table.tsx`, `students.test.ts`.
- DATA & INTEGRATION: `students`, `student_exam_types`, `exam_attempts`, `subjects`.
- RULES: BR-001, BR-002, BR-004, BR-041, BR-042, BR-043.
- UI/UX: SCR-003; count sentence, filters, no dead rows, mobile cards.
- ERRORS: invalid filter values fall back; query failure shows the error panel.
- SECURITY: read-only for staff; no student fields beyond those specified.
- ACCEPTANCE CRITERIA:
  - AC-017-01: Search, filters and sort combine and persist in the URL.
  - AC-017-02: Pagination shows 25 rows with a correct total.
  - AC-017-03: Progress and nearest deadline match the calculations.
  - AC-017-04: Staff see no create action.
  - AC-017-05: Mobile cards expose the same information.
- TEST CASES:
  - TEST-017-01 — Pre: 30 students. Data: no filter. Steps: open the list. Expected: 25
    rows and a total of 30.
  - TEST-017-02 — Pre: seeded students. Data: a partial name. Steps: search. Expected:
    matching rows only.
  - TEST-017-03 — Pre: students with attempts. Data: a verified pass. Steps: inspect
    progress. Expected: the correct ratio.
  - TEST-017-04 — Pre: staff session. Data: none. Steps: inspect the header. Expected: no
    create button.
  - TEST-017-05 — Pre: mobile viewport. Data: none. Steps: open the list. Expected: cards
    with name, course, types and progress.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the list integration tests.
  2. Run the students Playwright spec at desktop and mobile.
  3. Record counts and results.
- DEFINITION OF DONE:
  - [ ] URL state works.
  - [ ] Pagination and counts are correct.
  - [ ] Mobile parity is proven.
  - [ ] Walkthrough entry appended.

### TASK-018 — Student profile

- STATUS: Done | PRIORITY: High | MODULE: students
- OBJECTIVE: Build the student profile with identity, summary, attempt history and the
  hooks for progress sections.
- BUSINESS VALUE: One place to understand a student's record.
- RELATED: REQ-001, REQ-007, REQ-017, REQ-029; FEAT-004, FEAT-006; SCR-005; FLOW-011;
  BR-001, BR-002, BR-004, BR-030; ENT-002, ENT-006, ENT-007, ENT-008; no API.
- DEPENDENCIES: TASK-015, TASK-016, TASK-017.
- PRECONDITIONS: The list works; the student service exists.
- SCOPE: Implement `/students/[studentNumber]` with header, status, summary cards, ASPEQ
  username, attempt history table, archived banner and the attempt detail dialog. The
  grid, month track and timeline are added by TASK-019.
- STEPS:
  1. Implement `getStudentProfile` with parallel student, assignment and attempt queries.
  2. Build the header with admin-only Edit/Archive/Restore actions.
  3. Build the summary cards and the ASPEQ read-only field for staff.
  4. Build the attempt history table with filters and pagination.
  5. Implement CMP-063 with metadata and an authorized slip link.
  6. Add `loading.tsx`, `error.tsx`, not-found handling and the archived banner.
  7. Reserve the progress section container for TASK-019.
- FILES: Proposed: `web/src/app/(app)/students/[studentNumber]/page.tsx`,
  `loading.tsx`, `error.tsx`,
  `web/src/modules/students/student-profile.service.ts`,
  `web/src/components/app/attempt-detail-dialog.tsx`, `student-profile.test.ts`.
- DATA & INTEGRATION: students, assignments, attempts, current slips.
- RULES: BR-001, BR-002, BR-004, BR-030.
- UI/UX: SCR-005; archived banner; staff read-only; no dead actions.
- ERRORS: unknown number 404; archived readable; forbidden for out-of-scope.
- SECURITY: profile query scoped; slip only through API-019.
- ACCEPTANCE CRITERIA:
  - AC-018-01: The profile shows identity, course, types and ASPEQ username.
  - AC-018-02: An archived student shows the banner and restore action for an admin.
  - AC-018-03: The attempt history is paginated and filterable.
  - AC-018-04: Selecting an attempt opens an authorized detail.
  - AC-018-05: Staff see no edit, archive or restore action.
- TEST CASES:
  - TEST-018-01 — Pre: a student with attempts. Data: none. Steps: open the profile.
    Expected: header, cards and history.
  - TEST-018-02 — Pre: an archived student. Data: none. Steps: open. Expected: banner and
    readable history.
  - TEST-018-03 — Pre: staff session. Data: none. Steps: inspect actions. Expected: no
    admin controls.
  - TEST-018-04 — Pre: an attempt with a slip. Data: none. Steps: open detail. Expected:
    metadata and a slip link.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the profile integration tests.
  2. Run the profile Playwright spec.
  3. Verify the archived and staff states.
- DEFINITION OF DONE:
  - [ ] Profile data is correct.
  - [ ] Archived state works.
  - [ ] Role actions are correct.
  - [ ] Walkthrough entry appended.

### TASK-019 — Attempt grid, month track and timeline

- STATUS: Done | PRIORITY: High | MODULE: progress
- OBJECTIVE: Build the visual progress components and integrate them into the profile.
- BUSINESS VALUE: Staff and students read progress and deadlines at a glance.
- RELATED: REQ-007, REQ-008, REQ-009; FEAT-016, FEAT-017, FEAT-018; SCR-005, SCR-017;
  BR-001 to BR-008, BR-047; ENT-005, ENT-007; no API.
- DEPENDENCIES: TASK-015, TASK-018.
- PRECONDITIONS: Calculations and the profile exist.
- SCOPE: Implement CMP-022, CMP-025, CMP-030, CMP-031, CMP-032, CMP-033 and CMP-034, and
  render them per category on the profile.
- STEPS:
  1. Implement the category section with heading, progress bar, window summary and status.
  2. Build the 19-cell month track with counts and keyboard scrolling.
  3. Build the four-column attempt grid with a sticky subject column and cell states.
  4. Build the timeline grouped by month with detail actions.
  5. Add the note for attempts numbered above four.
  6. Handle removed categories with history and a "Not currently assigned" label.
  7. Add component and Playwright checks at desktop and mobile.
- FILES: Proposed: `web/src/components/app/progress-bar.tsx`, `month-track.tsx`,
  `attempt-grid.tsx`, `attempt-cell.tsx`, `timeline-panel.tsx`,
  `window-summary.tsx`, `web/src/modules/progress/components.test.tsx`.
- DATA & INTEGRATION: attempts and catalogue from the profile service.
- RULES: BR-001 to BR-008, BR-047.
- UI/UX: 6.9.6; sticky column; status not by colour alone; no emoji.
- ERRORS: no window shows the not-started state; missing slip shows "No slip".
- SECURITY: cell detail only through the authorized dialog.
- ACCEPTANCE CRITERIA:
  - AC-019-01: Four attempt columns render per subject with the correct cell state.
  - AC-019-02: Attempt 5 is not lost and is noted.
  - AC-019-03: The month track shows 19 cells and attempt counts.
  - AC-019-04: The timeline groups by month and opens detail.
  - AC-019-05: The grid is keyboard scrollable and labelled.
- TEST CASES:
  - TEST-019-01 — Pre: a subject with attempts 1, 2 and 5. Data: none. Steps: render.
    Expected: cells 1 and 2 filled, attempt 5 noted and in the timeline.
  - TEST-019-02 — Pre: a first exam. Data: none. Steps: render the track. Expected: 19
    cells from the first month to the deadline month.
  - TEST-019-03 — Pre: mobile viewport. Data: none. Steps: scroll the grid. Expected: the
    subject column stays visible and the region is focusable.
  - TEST-019-04 — Pre: a removed category with history. Data: none. Steps: render.
    Expected: section with the "Not currently assigned" label.
- TEST TYPE: Component and Playwright.
- VERIFICATION:
  1. Run the component tests.
  2. Run the profile Playwright spec at 1440 and 390 px.
  3. Record screenshots or results.
- DEFINITION OF DONE:
  - [ ] Grid, track and timeline match the spec.
  - [ ] Keyboard access works.
  - [ ] Later attempts are visible.
  - [ ] Walkthrough entry appended.

### TASK-020 — Create student

- STATUS: Done | PRIORITY: High | MODULE: students
- OBJECTIVE: Implement the administrator-only create-student form and action.
- BUSINESS VALUE: Provisioning starts the whole workflow.
- RELATED: REQ-001, REQ-017; FEAT-004; SCR-004; FLOW-003; FORM-002; BR-027, BR-028,
  BR-029, BR-039; ENT-002, ENT-006; API-003.
- DEPENDENCIES: TASK-012, TASK-016, TASK-017.
- PRECONDITIONS: The student list and catalogue exist.
- SCOPE: Build SCR-004, FORM-002, `createStudentAction` and the service transaction.
- STEPS:
  1. Implement the schema and the service with uniqueness checks.
  2. Build the form with the guidance panel and exam-type fieldset.
  3. Implement the action: authorize, parse, create, audit and revalidate.
  4. Map duplicate errors to the correct fields.
  5. Redirect to the new profile with a toast.
  6. Add integration tests for success, duplicates, invalid course and empty exam types.
  7. Add an E2E happy path in TASK-044.
- FILES: Proposed: `web/src/app/(app)/students/new/page.tsx`,
  `web/src/modules/students/students.actions.ts`, `students.service.ts`,
  `web/src/components/app/student-form.tsx`, `students.actions.test.ts`.
- DATA & INTEGRATION: `students`, `student_exam_types`, `training_courses`,
  `exam_categories`, `audit_log`.
- RULES: BR-027, BR-028, BR-029, BR-039.
- UI/UX: SCR-004; required markers, error summary, focus, guidance.
- ERRORS: validation, conflict, forbidden, internal.
- SECURITY: admin only; no plaintext sensitive data; audit.
- ACCEPTANCE CRITERIA:
  - AC-020-01: A valid form creates the student and assignments.
  - AC-020-02: Duplicate number or email maps to the field.
  - AC-020-03: An empty exam-type list is rejected.
  - AC-020-04: Staff receive 403 and no form.
  - AC-020-05: The audit row contains the before/after.
- TEST CASES:
  - TEST-020-01 — Pre: admin session. Data: a complete form. Steps: submit. Expected:
    redirect and a new profile.
  - TEST-020-02 — Pre: an existing number. Data: the same number in another case. Steps:
    submit. Expected: a field error and no row.
  - TEST-020-03 — Pre: no exam types. Data: the form. Steps: submit. Expected: a group
    error.
  - TEST-020-04 — Pre: staff session. Data: a direct POST. Steps: call the action.
    Expected: `FORBIDDEN`.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the action integration tests.
  2. Run the create-student E2E.
  3. Verify the audit row.
- DEFINITION OF DONE:
  - [ ] Create and duplicate paths work.
  - [ ] Admin gate is enforced.
  - [ ] Audit is written.
  - [ ] Walkthrough entry appended.

### TASK-021 — Edit, archive and restore a student

- STATUS: Done | PRIORITY: High | MODULE: students
- OBJECTIVE: Implement administrator editing, archiving and restoration of a student.
- BUSINESS VALUE: Records must be correctable without deleting history.
- RELATED: REQ-001, REQ-017, REQ-029; FEAT-004, FEAT-006; SCR-005; FLOW-004, FLOW-005;
  FORM-003; BR-027 to BR-031, BR-053; ENT-002, ENT-006; API-004, API-005, API-024.
- DEPENDENCIES: TASK-012, TASK-018, TASK-020.
- PRECONDITIONS: The profile and create flow exist.
- SCOPE: Implement the edit dialog, archive and restore actions, and their audit and
  revalidation.
- STEPS:
  1. Build FORM-003 in CMP-050 with a read-only student number.
  2. Implement `updateStudentAction` with email uniqueness excluding the student.
  3. Replace the exam-type set in a transaction and preserve attempts for removed types.
  4. Implement `archiveStudentAction` and `restoreStudentAction` with confirmation.
  5. Update the profile state and toasts.
  6. Add integration tests for duplicates, archived edit rejection and idempotency.
  7. Wire Playwright coverage in TASK-044.
- FILES: Proposed: `web/src/modules/students/students.actions.ts`,
  `web/src/components/app/student-edit-dialog.tsx`,
  `web/src/components/app/archive-student-dialog.tsx`, `students.actions.test.ts`.
- DATA & INTEGRATION: students, assignments, audit.
- RULES: BR-027, BR-028, BR-029, BR-030, BR-031, BR-053.
- UI/UX: dialog focus management; consequence text names the student; archived is
  read-only until restored.
- ERRORS: duplicate email, not found, invalid transition, forbidden, internal.
- SECURITY: admin only; audit before/after; no hard delete.
- ACCEPTANCE CRITERIA:
  - AC-021-01: Editing saves permitted fields and rejects a changed student number.
  - AC-021-02: Removing an exam type keeps historical attempts and labels the category.
  - AC-021-03: Archive hides the student from active lists but keeps the profile readable.
  - AC-021-04: Restore returns the student to active lists.
  - AC-021-05: Both actions are audited.
- TEST CASES:
  - TEST-021-01 — Pre: admin and a student. Data: a new name and email. Steps: save.
    Expected: updated profile and audit.
  - TEST-021-02 — Pre: admin. Data: an email used by another student. Steps: save.
    Expected: field error.
  - TEST-021-03 — Pre: active student. Data: none. Steps: archive. Expected: hidden from
    the active list, profile readable with a banner.
  - TEST-021-04 — Pre: archived student. Data: none. Steps: restore. Expected: active
    again.
  - TEST-021-05 — Pre: staff session. Data: a direct action call. Steps: call update.
    Expected: `FORBIDDEN`.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the student action integration tests.
  2. Run the edit/archive Playwright spec.
  3. Inspect the audit rows.
- DEFINITION OF DONE:
  - [ ] Edit, archive and restore work.
  - [ ] History is preserved.
  - [ ] Audit and authorization pass.
  - [ ] Walkthrough entry appended.

### TASK-022 — Slip upload client workflow

- STATUS: Done | PRIORITY: Critical | MODULE: slips
- OBJECTIVE: Build the client dropzone that uploads directly to private quarantine with
  progress, retry and removal.
- BUSINESS VALUE: The 10 MiB evidence upload must not pass through a Server Action.
- RELATED: REQ-005, REQ-027; FEAT-009; SCR-006, SCR-008, SCR-018; FLOW-006; BR-023,
  BR-024, BR-058; ENT-008; API-007, API-008.
- DEPENDENCIES: TASK-014, TASK-016.
- PRECONDITIONS: The storage adapter and upload intent exist.
- SCOPE: Implement CMP-048 as a Client Component, with client checks, upload intent,
  direct upload, progress, retry, replacement and removal.
- STEPS:
  1. Validate type and size before requesting an intent; show advisory errors.
  2. Call `requestSlipUploadAction`; receive the URL and upload key.
  3. Upload with `XMLHttpRequest` to report progress; do not use a Server Action.
  4. Keep the upload key in component state only; never in local storage or the URL.
  5. Provide retry, replace and remove; call `discardSlipUploadAction` when removing.
  6. Announce progress and errors; link errors with `aria-describedby`.
  7. Add component tests with a fake transport and a browser check for the file picker.
- FILES: Proposed: `web/src/components/app/file-dropzone.tsx`,
  `web/src/modules/slips/upload-client.ts`, `file-dropzone.test.tsx`.
- DATA & INTEGRATION: Supabase signed upload URL.
- RULES: BR-023, BR-024, BR-058.
- UI/UX: dashed zone, drag-over, selected, uploading, error; keyboard opens the picker;
  full width on mobile.
- ERRORS: invalid type, oversize, expired intent, network failure, storage rejection.
- SECURITY: no file through a Server Action; no key persistence; no public URL.
- ACCEPTANCE CRITERIA:
  - AC-022-01: A valid file uploads to the quarantine path and returns an upload key.
  - AC-022-02: An invalid type or oversize file is blocked before upload.
  - AC-022-03: Progress is visible and announced.
  - AC-022-04: Retry and remove work; remove discards the object.
  - AC-022-05: The picker is keyboard operable.
- TEST CASES:
  - TEST-022-01 — Pre: a form. Data: a valid PDF. Steps: select. Expected: progress then
    a ready state with the filename and size.
  - TEST-022-02 — Pre: a form. Data: an SVG and a 12 MiB file. Steps: select each.
    Expected: an immediate error and no upload request.
  - TEST-022-03 — Pre: an upload. Data: a simulated network failure. Steps: retry.
    Expected: a new attempt and a success state.
  - TEST-022-04 — Pre: an uploaded file. Data: none. Steps: remove. Expected: a discard
    call and an empty state.
- TEST TYPE: Component and browser verification.
- VERIFICATION:
  1. Run the component tests.
  2. Manually verify progress, retry and remove in a browser.
  3. Confirm no `localStorage` write for the key.
- DEFINITION OF DONE:
  - [ ] Upload works without a Server Action.
  - [ ] Progress and errors are accessible.
  - [ ] Retry and remove work.
  - [ ] Walkthrough entry appended.

### TASK-023 — Create attempt server action

- STATUS: Done | PRIORITY: Critical | MODULE: attempts
- OBJECTIVE: Implement the transactional attempt creation with slip finalisation.
- BUSINESS VALUE: This is the core write path of the tracker.
- RELATED: REQ-003, REQ-005, REQ-015, REQ-025; FEAT-008, FEAT-009, FEAT-010; SCR-006;
  FLOW-006; FORM-004; BR-009 to BR-015, BR-023, BR-024, BR-038, BR-039; ENT-007, ENT-008;
  API-006.
- DEPENDENCIES: TASK-012, TASK-014, TASK-016.
- PRECONDITIONS: The storage adapter and schemas exist.
- SCOPE: Implement `createAttemptAction` and the attempt service, including upload
  verification, object move, transaction, audit and conflict mapping.
- STEPS:
  1. Verify the upload key and inspect the object.
  2. Validate the student, assignment, category, subject, date, attempt and score.
  3. Check the attempt identity and map a unique violation to a field error.
  4. Move the object to the final path and compute the checksum.
  5. Insert the attempt, current slip and audit in one transaction.
  6. Compensate on transaction failure and return `INTERNAL`.
  7. Revalidate the queue, dashboard, profile and records.
- FILES: Proposed: `web/src/modules/attempts/attempts.actions.ts`,
  `attempts.service.ts`, `attempts.repository.ts`, `attempts.actions.test.ts`.
- DATA & INTEGRATION: attempts, slips, audit, storage.
- RULES: BR-009 to BR-015, BR-023, BR-024, BR-038, BR-039.
- UI/UX: none directly; called by TASK-024.
- ERRORS: validation, conflict, upload expired, unsupported file, forbidden, internal.
- SECURITY: staff or admin; object ownership; no path traversal; audit.
- ACCEPTANCE CRITERIA:
  - AC-023-01: A valid submission creates the attempt and the current slip.
  - AC-023-02: A duplicate identity returns `CONFLICT` and writes nothing.
  - AC-023-03: A future date or wrong category is rejected.
  - AC-023-04: A storage failure leaves no attempt row.
  - AC-023-05: The audit row is committed with the attempt.
- TEST CASES:
  - TEST-023-01 — Pre: student with CPL(A). Data: a valid PDF and fields. Steps: submit.
    Expected: an awaiting attempt and a current slip.
  - TEST-023-02 — Pre: an existing attempt. Data: the same identity. Steps: submit.
    Expected: a conflict and no new row.
  - TEST-023-03 — Pre: a valid student. Data: tomorrow's date. Steps: submit. Expected:
    a date field error.
  - TEST-023-04 — Pre: a valid upload. Data: a forced database failure. Steps: submit.
    Expected: `INTERNAL` and no attempt.
  - TEST-023-05 — Pre: a valid attempt. Data: none. Steps: inspect audit. Expected: one
    `attempt.created` row.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Run the attempt action integration tests.
  2. Verify the slip object path and current flag.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] Valid and invalid paths work.
  - [ ] Atomicity is proven.
  - [ ] Audit and revalidation are correct.
  - [ ] Walkthrough entry appended.

### TASK-024 — Submit result page

- STATUS: Done | PRIORITY: High | MODULE: attempts
- OBJECTIVE: Build the result submission screen with dependent selects, suggestion and
  the upload workflow.
- BUSINESS VALUE: Staff need an efficient, error-resistant entry screen.
- RELATED: REQ-003, REQ-005, REQ-040; FEAT-008, FEAT-009; SCR-006; FLOW-006; FORM-004;
  BR-010 to BR-015; ENT-002, ENT-005, ENT-007; API-006, API-007.
- DEPENDENCIES: TASK-016, TASK-018, TASK-022, TASK-023.
- PRECONDITIONS: The action and dropzone work.
- SCOPE: Build SCR-006 with CMP-068, CMP-042, CMP-041, CMP-048 and the guidance panel.
- STEPS:
  1. Load active students and their exam types in a bounded query.
  2. Implement the searchable picker with number and name.
  3. Limit categories to assigned types and load subjects on change.
  4. Prefill the next attempt number from the server data.
  5. Wire the dropzone and submit; disable submit until the slip is ready.
  6. Map server errors to fields and preserve the form.
  7. Redirect to the profile on success.
- FILES: Proposed: `web/src/app/(app)/results/new/page.tsx`,
  `web/src/components/app/result-form.tsx`,
  `web/src/components/app/student-picker.tsx`, `result-form.test.tsx`.
- DATA & INTEGRATION: students, assignments, catalogue.
- RULES: BR-010 to BR-015, BR-040.
- UI/UX: SCR-006; guidance; no students and no types states; sticky mobile footer.
- ERRORS: no students, no type, upload, duplicate, validation, server.
- SECURITY: staff or admin; no student access in Phase 1.
- ACCEPTANCE CRITERIA:
  - AC-024-01: Selecting a student limits categories correctly.
  - AC-024-02: The subject list matches the category.
  - AC-024-03: The suggested attempt is correct and editable.
  - AC-024-04: Submit is disabled until a slip is ready.
  - AC-024-05: A duplicate is mapped to the identity fields.
- TEST CASES:
  - TEST-024-01 — Pre: a student with CPL(A) and IR(A). Data: select CPL(A). Steps:
    inspect subjects. Expected: the 13 CPL subjects.
  - TEST-024-02 — Pre: attempts 1 and 2 for a subject. Data: select it. Steps: inspect.
    Expected: suggestion 3.
  - TEST-024-03 — Pre: a complete form without a slip. Data: none. Steps: inspect the
    submit control. Expected: disabled with an explanation.
  - TEST-024-04 — Pre: a duplicate identity. Data: submit. Steps: observe. Expected: a
    field-level conflict and preserved input.
- TEST TYPE: Component and Playwright.
- VERIFICATION:
  1. Run the component tests.
  2. Run the submit Playwright happy path and duplicate path.
  3. Verify the mobile layout.
- DEFINITION OF DONE:
  - [ ] Dependent selects and suggestion work.
  - [ ] Upload and submit integrate.
  - [ ] Errors are mapped and accessible.
  - [ ] Walkthrough entry appended.

### TASK-025 — Records explorer

- STATUS: Done | PRIORITY: Medium | MODULE: reporting
- OBJECTIVE: Build the filterable attempt register across students.
- BUSINESS VALUE: Staff can find a record without knowing the student first.
- RELATED: REQ-031, REQ-021; FEAT-025; SCR-009; FLOW-012; BR-041, BR-042, BR-043;
  ENT-002, ENT-007; no API.
- DEPENDENCIES: TASK-016, TASK-023.
- PRECONDITIONS: Attempts exist.
- SCOPE: Build the page, repository and service with combined filters, whitelisted sort,
  pagination and the detail dialog.
- STEPS:
  1. Implement the query with student join, category, subject, status, result and date
     range.
  2. Validate the filters; reject an invalid date range with a message.
  3. Build the table and the mobile card list.
  4. Reuse CMP-063 for detail and add the review link for awaiting records.
  5. Add loading, empty and error states.
  6. Add integration tests for combined filters and sorting.
- FILES: Proposed: `web/src/app/(app)/records/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/modules/reporting/records.service.ts`,
  `records.repository.ts`, `records.test.ts`.
- DATA & INTEGRATION: attempts, students, subjects, slips.
- RULES: BR-041, BR-042, BR-043.
- UI/UX: SCR-009; inclusive date range; cards on mobile.
- ERRORS: invalid range, unknown filter fallback, query failure.
- SECURITY: staff or admin; no student access.
- ACCEPTANCE CRITERIA:
  - AC-025-01: Filters combine and persist in the URL.
  - AC-025-02: Sorting is limited to the whitelist.
  - AC-025-03: Pagination is 50 rows with a correct total.
  - AC-025-04: The detail dialog is authorized and shows the slip link.
  - AC-025-05: An invalid date range is rejected.
- TEST CASES:
  - TEST-025-01 — Pre: seeded attempts. Data: category and status. Steps: filter.
    Expected: matching rows only.
  - TEST-025-02 — Pre: attempts on several dates. Data: a from/to range. Steps: filter.
    Expected: inclusive results.
  - TEST-025-03 — Pre: more than 50 rows. Data: none. Steps: open page 2. Expected: the
    next 50 and the correct total.
  - TEST-025-04 — Pre: an awaiting record. Data: none. Steps: open detail. Expected:
    metadata plus a Review link.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the records integration tests.
  2. Run the records Playwright spec.
  3. Verify mobile cards.
- DEFINITION OF DONE:
  - [ ] Filters, sort and pagination work.
  - [ ] Detail is authorized.
  - [ ] Mobile parity works.
  - [ ] Walkthrough entry appended.

### TASK-026 — Verification queue

- STATUS: Done | PRIORITY: Critical | MODULE: attempts
- OBJECTIVE: Build the queue of submissions with tabs, counts, filters and oldest-first
  ordering.
- BUSINESS VALUE: Staff need one ordered place to clear review work.
- RELATED: REQ-012, REQ-023; FEAT-011; SCR-007; FLOW-007, FLOW-014; BR-042, BR-046;
  ENT-007; no API.
- DEPENDENCIES: TASK-009, TASK-010, TASK-016, TASK-023.
- PRECONDITIONS: Attempts can be created.
- SCOPE: Build `/verification` with CMP-008, CMP-009, the toolbar and the table or cards.
- STEPS:
  1. Implement status counts and the paginated query per tab.
  2. Order awaiting and returned by their timestamps ascending; verified descending.
  3. Compute age in whole days from `submitted_at`.
  4. Build the tabs with `role="tablist"` and arrow keys.
  5. Add the slip indicator and the Review action.
  6. Add empty states per tab and the mobile card list.
  7. Add integration tests for tab counts and ordering.
- FILES: Proposed: `web/src/app/(app)/verification/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/modules/attempts/queue.service.ts`, `queue.repository.ts`, `queue.test.ts`.
- DATA & INTEGRATION: attempts, students, subjects, current slips.
- RULES: BR-042, BR-046.
- UI/UX: SCR-007; oldest first; age emphasis after three days; no bulk approve.
- ERRORS: invalid tab falls back to awaiting; query failure shows retry.
- SECURITY: staff or admin; no student access.
- ACCEPTANCE CRITERIA:
  - AC-026-01: Counts match the tab contents.
  - AC-026-02: The oldest awaiting record is first.
  - AC-026-03: Verified records never appear in the awaiting tab.
  - AC-026-04: Filters and tabs persist in the URL.
  - AC-026-05: Mobile cards expose the same fields.
- TEST CASES:
  - TEST-026-01 — Pre: three awaiting records with different timestamps. Data: none.
    Steps: open the queue. Expected: oldest first.
  - TEST-026-02 — Pre: one verified record. Data: none. Steps: open awaiting. Expected:
    the verified record is absent.
  - TEST-026-03 — Pre: several categories. Data: a category filter. Steps: apply.
    Expected: only that category.
  - TEST-026-04 — Pre: an old submission. Data: none. Steps: inspect. Expected: an age
    over three days and the emphasis state.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the queue integration tests.
  2. Run the queue Playwright spec.
  3. Verify tab counts after a decision.
- DEFINITION OF DONE:
  - [ ] Counts and order are correct.
  - [ ] Tabs and filters work.
  - [ ] Mobile parity works.
  - [ ] Walkthrough entry appended.

### TASK-027 — Verification detail and slip viewer

- STATUS: Done | PRIORITY: Critical | MODULE: attempts
- OBJECTIVE: Build the review screen with metadata, the private slip viewer, revision
  history and record activity.
- BUSINESS VALUE: Reviewers must see the evidence before deciding.
- RELATED: REQ-004, REQ-005, REQ-027; FEAT-012, FEAT-015; SCR-008; FLOW-007, FLOW-009;
  BR-016, BR-017, BR-022, BR-024; ENT-007, ENT-008, ENT-009, ENT-010; API-019.
- DEPENDENCIES: TASK-014, TASK-026.
- PRECONDITIONS: The queue exists and slips are stored privately.
- SCOPE: Build `/verification/[attemptId]` with CMP-060, CMP-026, CMP-062 and CMP-070.
- STEPS:
  1. Load the attempt, student, slip metadata and recent audit events with authorization.
  2. Sign the current slip URL server-side and pass only the URL to the viewer.
  3. Build the viewer for images and PDFs with loading, error and expired states.
  4. Render the submission metadata and revision history including previous slip links.
  5. Render the last ten audit events for the record.
  6. Handle missing slip, not found and forbidden states.
  7. Add integration tests for access control and the signed URL TTL.
- FILES: Proposed:
  `web/src/app/(app)/verification/[attemptId]/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/components/app/slip-viewer.tsx`, `revision-list.tsx`,
  `web/src/modules/attempts/review.service.ts`, `review.test.ts`.
- DATA & INTEGRATION: attempts, slips, audit, storage.
- RULES: BR-016, BR-017, BR-022, BR-024.
- UI/UX: SCR-008; two-column desktop; viewer first; no path shown.
- ERRORS: missing slip, load error, expired URL, not found, forbidden.
- SECURITY: signed URL 60 seconds; authorization before signing; no URL in logs.
- ACCEPTANCE CRITERIA:
  - AC-027-01: The reviewer sees metadata and the slip.
  - AC-027-02: The slip URL expires and is never shown as text.
  - AC-027-03: Revision history lists previous values and slips.
  - AC-027-04: Out-of-scope access returns 404.
  - AC-027-05: A missing slip blocks decisions and explains the next step.
- TEST CASES:
  - TEST-027-01 — Pre: an awaiting record with a PDF. Data: none. Steps: open the detail.
    Expected: metadata and a PDF viewer.
  - TEST-027-02 — Pre: a signed URL. Data: wait 61 seconds. Steps: reload the document.
    Expected: a fresh URL is requested or an explicit expired state appears.
  - TEST-027-03 — Pre: a record with one revision. Data: none. Steps: open history.
    Expected: the previous values and slip link.
  - TEST-027-04 — Pre: staff session. Data: another student's record id from a student
    fixture. Steps: request it. Expected: 404.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the review integration tests.
  2. Run the detail Playwright spec.
  3. Confirm no storage path appears in the HTML.
- DEFINITION OF DONE:
  - [ ] Metadata and slip render.
  - [ ] Signed URL rules hold.
  - [ ] History renders.
  - [ ] Walkthrough entry appended.

### TASK-028 — Document checks and approval

- STATUS: Done | PRIORITY: Critical | MODULE: attempts
- OBJECTIVE: Implement the three checks and the approve action with optimistic
  concurrency and audit.
- BUSINESS VALUE: No verified pass without a recorded check.
- RELATED: REQ-004, REQ-025; FEAT-012; SCR-008; FLOW-007; FORM-005; BR-016, BR-017,
  BR-018, BR-038, BR-039; ENT-007; API-009.
- DEPENDENCIES: TASK-012, TASK-026, TASK-027.
- PRECONDITIONS: The review screen loads a slip.
- SCOPE: Build CMP-064 and CMP-061, `approveAttemptAction`, conditional update and audit.
- STEPS:
  1. Implement the checklist with native checkboxes and a fieldset.
  2. Enable approve only when all checks are true and a slip exists.
  3. Submit the expected version with the checks and optional note.
  4. Perform the conditional update; on zero rows, re-read the record and return
     `STALE_VERSION` or `INVALID_TRANSITION`.
  5. Write the reviewer, time, check snapshot and audit in the transaction.
  6. Refresh the detail and announce the new status.
  7. Add integration and Playwright tests, including a concurrent decision.
- FILES: Proposed: `web/src/modules/attempts/review.actions.ts`,
  `review.service.ts`, `web/src/components/app/review-decision-panel.tsx`,
  `checklist.tsx`, `review.actions.test.ts`.
- DATA & INTEGRATION: attempts, audit.
- RULES: BR-016, BR-017, BR-018, BR-038, BR-039.
- UI/UX: disabled state with a reason; no silent failure; controls hidden after approval.
- ERRORS: missing checks, missing slip, stale version, invalid transition, forbidden.
- SECURITY: staff or admin; no student; audit snapshot sanitised.
- ACCEPTANCE CRITERIA:
  - AC-028-01: Approve is impossible without all checks and a slip.
  - AC-028-02: A successful approval sets reviewer, time and checks.
  - AC-028-03: A stale version produces a conflict and no data change.
  - AC-028-04: A verified record cannot be approved again.
  - AC-028-05: The audit row identifies the reviewer.
- TEST CASES:
  - TEST-028-01 — Pre: awaiting with a slip. Data: two checks. Steps: inspect approve.
    Expected: disabled.
  - TEST-028-02 — Pre: all checks. Data: a valid version. Steps: approve. Expected:
    verified with the reviewer and time.
  - TEST-028-03 — Pre: two sessions. Data: both approve the same version. Steps: submit
    both. Expected: one success and one `STALE_VERSION`.
  - TEST-028-04 — Pre: a verified record. Data: an approve call. Steps: call. Expected:
    `INVALID_TRANSITION`.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the approval integration tests.
  2. Run the concurrent-decision test.
  3. Inspect the audit row.
- DEFINITION OF DONE:
  - [ ] Checks and approval work.
  - [ ] Concurrency is proven.
  - [ ] Audit is complete.
  - [ ] Walkthrough entry appended.

### TASK-029 — Return for correction and notification

- STATUS: Done | PRIORITY: High | MODULE: attempts
- OBJECTIVE: Implement the mandatory-reason return and the in-app notification.
- BUSINESS VALUE: Corrections must reach the responsible person with a reason.
- RELATED: REQ-004, REQ-016; FEAT-013, FEAT-023; SCR-008, SCR-013; FLOW-008, FLOW-020;
  FORM-005; BR-016, BR-017, BR-050; ENT-007, ENT-011; API-010.
- DEPENDENCIES: TASK-012, TASK-027, TASK-028.
- PRECONDITIONS: The review screen and audit service exist.
- SCOPE: Implement the return action, reason validation, notification creation and the
  returned state.
- STEPS:
  1. Add the reason textarea and the return confirmation in CMP-064.
  2. Implement the action with the expected version and a non-empty trimmed reason.
  3. Update to `returned`, store the reason and increment the version in a transaction.
  4. Insert exactly one notification with `channel='in_app'` and
     `delivery_status='not_configured'` for email.
  5. Write the audit row.
  6. Render the returned state with the reason and the staff correction action.
  7. Add integration tests for the reason, the notification and the stale version.
- FILES: Proposed: `web/src/modules/attempts/review.actions.ts`,
  `web/src/modules/notifications/notifications.service.ts`,
  `web/src/components/app/review-decision-panel.tsx`,
  `review-return.test.ts`.
- DATA & INTEGRATION: attempts, notifications, audit.
- RULES: BR-016, BR-017, BR-050.
- UI/UX: reason required; returned state prominent; no email claim.
- ERRORS: missing reason, stale version, invalid transition, forbidden.
- SECURITY: staff or admin; no signed URL in the notification; audit.
- ACCEPTANCE CRITERIA:
  - AC-029-01: An empty reason is rejected on the client and server.
  - AC-029-02: A return sets the status and stores the reason.
  - AC-029-03: Exactly one notification is created.
  - AC-029-04: A repeated submit does not create a second notification.
  - AC-029-05: The audit row records the actor and reason.
- TEST CASES:
  - TEST-029-01 — Pre: awaiting. Data: an empty reason. Steps: return. Expected: a
    validation error and no change.
  - TEST-029-02 — Pre: awaiting. Data: a reason. Steps: return. Expected: returned, one
    notification, one audit row.
  - TEST-029-03 — Pre: returned. Data: the same version again. Steps: call return.
    Expected: `INVALID_TRANSITION` or `STALE_VERSION` and no second notice.
  - TEST-029-04 — Pre: returned record. Data: none. Steps: open detail. Expected: the
    reason and the correction action.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the return integration tests.
  2. Run the return Playwright path.
  3. Inspect the notification and audit rows.
- DEFINITION OF DONE:
  - [ ] Return and notification work.
  - [ ] Duplicate protection holds.
  - [ ] Audit is written.
  - [ ] Walkthrough entry appended.

### TASK-030 — Administrator reopen of a verified result

- STATUS: Done | PRIORITY: Medium | MODULE: attempts
- OBJECTIVE: Implement the admin-only reopen with revision archival and audit.
- BUSINESS VALUE: Mistakes found after approval can be corrected safely.
- RELATED: REQ-032; FEAT-028; SCR-008; FLOW-021; FORM-005; BR-018, BR-019, BR-020,
  BR-038; ENT-007, ENT-009; API-011.
- DEPENDENCIES: TASK-012, TASK-015, TASK-027, TASK-028.
- PRECONDITIONS: A verified record exists.
- SCOPE: Implement the reopen action, admin gate, reason, revision and UI state.
- STEPS:
  1. Add the Reopen action to the verified state, visible only to administrators.
  2. Require a reason and the expected version.
  3. Archive the verified snapshot as a revision.
  4. Clear reviewer and document verification fields; set status awaiting; increment the
     version.
  5. Write the audit row.
  6. Refresh the detail and the queue.
  7. Add integration tests for the role, reason, stale version and revision.
- FILES: Proposed: `web/src/modules/attempts/review.actions.ts`,
  `web/src/components/app/reopen-dialog.tsx`, `review-reopen.test.ts`.
- DATA & INTEGRATION: attempts, revisions, audit.
- RULES: BR-018, BR-019, BR-020, BR-038.
- UI/UX: destructive confirmation with a clear consequence; no data loss.
- ERRORS: forbidden for staff, missing reason, stale, invalid transition.
- SECURITY: admin only; audit; no silent state change.
- ACCEPTANCE CRITERIA:
  - AC-030-01: Staff cannot see or call reopen.
  - AC-030-02: A reason is required.
  - AC-030-03: The previous verified state is in the revision.
  - AC-030-04: The record returns to the queue.
  - AC-030-05: The audit records the administrator and reason.
- TEST CASES:
  - TEST-030-01 — Pre: staff session and a verified record. Data: none. Steps: inspect
    and call. Expected: no action and `FORBIDDEN`.
  - TEST-030-02 — Pre: admin and a verified record. Data: a reason. Steps: reopen.
    Expected: awaiting with a revision.
  - TEST-030-03 — Pre: admin. Data: an empty reason. Steps: reopen. Expected: a
    validation error.
  - TEST-030-04 — Pre: reopened. Data: none. Steps: inspect revisions. Expected: the
    verified snapshot with reviewer and checks.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the reopen integration tests.
  2. Run the admin Playwright path.
  3. Inspect the revision row.
- DEFINITION OF DONE:
  - [ ] Role, reason and revision work.
  - [ ] Queue reflects the change.
  - [ ] Audit is written.
  - [ ] Walkthrough entry appended.

### TASK-031 — Staff correction and resubmission

- STATUS: Done | PRIORITY: High | MODULE: attempts
- OBJECTIVE: Implement the correction dialog that archives the previous state, replaces
  the slip when needed and returns the record to the queue.
- BUSINESS VALUE: Phase 1 has no student sign-in, so staff must be able to repair records.
- RELATED: REQ-006, REQ-037; FEAT-014, FEAT-015; SCR-008; FLOW-009; FORM-006; BR-020,
  BR-021, BR-022, BR-048; ENT-007, ENT-008, ENT-009; API-012.
- DEPENDENCIES: TASK-012, TASK-014, TASK-027, TASK-028.
- PRECONDITIONS: A returned record exists with a current slip.
- SCOPE: Build FORM-006 in a dialog, `resubmitAttemptAction` and the revision service.
- STEPS:
  1. Build the dialog with current values, slip status and correction note.
  2. Validate uniqueness excluding the current attempt.
  3. Require a slip after the change (retain or replace).
  4. Inspect and move a replacement object when provided.
  5. In one transaction archive the revision, swap the current slip, update the attempt,
     reset status, clear reviewer fields and increment the version.
  6. Write the audit row and mark the related notification handled where applicable.
  7. Refresh the detail and the queue.
- FILES: Proposed: `web/src/modules/attempts/correction.service.ts`,
  `correction.actions.ts`, `web/src/components/app/correction-dialog.tsx`,
  `correction.test.ts`.
- DATA & INTEGRATION: attempts, slips, revisions, audit, notifications.
- RULES: BR-020, BR-021, BR-022, BR-048.
- UI/UX: staff correction is explicit; previous slip remains available; no silent loss.
- ERRORS: duplicate, missing slip, stale version, invalid transition, upload error.
- SECURITY: staff or admin; audit; no path exposure.
- ACCEPTANCE CRITERIA:
  - AC-031-01: A returned record can be corrected and resubmitted.
  - AC-031-02: A revision stores the old values and slip reference.
  - AC-031-03: The previous slip stays downloadable by staff.
  - AC-031-04: The record returns to awaiting with reviewer fields cleared.
  - AC-031-05: A duplicate identity is rejected.
- TEST CASES:
  - TEST-031-01 — Pre: a returned record. Data: a corrected date. Steps: resubmit.
    Expected: awaiting with one revision.
  - TEST-031-02 — Pre: a returned record with a slip. Data: a replacement PDF. Steps:
    resubmit. Expected: two slip rows, one current, one archived.
  - TEST-031-03 — Pre: a returned record. Data: a category that collides with another
    attempt. Steps: resubmit. Expected: a conflict.
  - TEST-031-04 — Pre: a verified record. Data: a resubmit call. Steps: call. Expected:
    `INVALID_TRANSITION`.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the correction integration tests.
  2. Run the correction Playwright path.
  3. Inspect the revision and slip rows.
- DEFINITION OF DONE:
  - [ ] Correction and revision work.
  - [ ] Slip history is preserved.
  - [ ] Queue and audit update.
  - [ ] Walkthrough entry appended.

### TASK-032 — Student portal and correction

- STATUS: Done | PRIORITY: High | MODULE: students
- Phase 2B is approved under DC-018. Existing student sign-in and the student portal toggle gate
  correction independently of the new-submission switch. Ownership and replacement were verified.
- DELIVERED (Phase 2A): administrator switch, linked student accounts with forced password
  change, sign-in and session gating, read-only own progress page, staff-route guards.
- OBJECTIVE: Implement SCR-017 and SCR-018 behind a server-side flag: read-only own
  progress and correction of an own returned record.
- BUSINESS VALUE: Removes routine progress questions and lets students correct their data.
- RELATED: REQ-042, REQ-006, REQ-037; FEAT-027; SCR-017, SCR-018; FLOW-010;
  FORM-007; BR-049; ENT-002, ENT-007, ENT-008; API-012.
- DEPENDENCIES: TASK-008, TASK-027, TASK-031.
- PRECONDITIONS: Written approval, a security review of ownership checks, an MFA decision,
  and a communication plan.
- SCOPE: Implement the student layout, own progress, own attempt detail, own correction
  form and the feature flag. No staff controls, no self-verification, no self-submission
  of new attempts.
- STEPS:
  1. Add the `STUDENT_PORTAL_ENABLED` flag to env and settings, read server-side.
  2. Implement the `(student)` layout with a student-only gate and a linked-record check.
  3. Implement SCR-017 using the same progress components with an own-record query.
  4. Implement SCR-018 with FORM-007 and ownership checks in the service.
  5. Ensure every query is scoped by the linked student id, not by a URL parameter.
  6. Return 404 for the flag off and for out-of-scope records.
  7. Add integration tests for cross-student access and E2E tests after enablement.
- FILES: Proposed: `web/src/app/(student)/layout.tsx`, `my/progress/page.tsx`,
  `my/results/[attemptId]/correct/page.tsx`,
  `web/src/modules/students/student-portal.service.ts`, `student-portal.test.ts`.
- DATA & INTEGRATION: students, attempts, slips, notifications.
- RULES: BR-049, BR-032, BR-053, BR-054.
- UI/UX: SCR-017 and SCR-018; read-only except returned corrections; no analytics.
- ERRORS: portal off or disabled account blocks student session access; not owned is 404;
  not returned shows a conflict state and resubmission returns `INVALID_TRANSITION`.
- SECURITY: ownership in the service; no self-verification; no other student data in any
  response or cache.
- ACCEPTANCE CRITERIA (for enablement):
  - AC-032-01: A student reads only their own progress. Pass (Phase 2A).
  - AC-032-02: A student corrects only their own returned record. Pass (Phase 2B).
  - AC-032-03: A student cannot verify, export or read another student. Pass (Phase 2A).
  - AC-032-04: The portal switch off blocks student access and the correction service hides the record. Pass.
  - AC-032-05: Staff access is unchanged. Pass, including the staff replacement flow.
- TEST CASES:
  - TEST-032-01 — Pre: student A and B. Data: B's attempt id. Steps: request as A.
    Expected: 404.
  - TEST-032-02 — Pre: student A with a returned record. Data: corrected values. Steps:
    resubmit. Expected: awaiting and audited as A.
  - TEST-032-03 — Pre: portal off. Steps: request a student's correction. Expected: student session access is blocked and the service returns `not_found`.
  - TEST-032-04 — Pre: student session. Data: a verify action call. Steps: call.
    Expected: `FORBIDDEN`.
- TEST TYPE: Integration and Playwright after enablement.
- VERIFICATION:
  1. Verify the approval and security review are recorded.
  2. Run the ownership integration tests.
  3. Run the student portal E2E.
- DEFINITION OF DONE:
  - [x] Approval and security review recorded.
  - [x] Ownership tests pass.
  - [x] Portal off blocks student access.
  - [x] Walkthrough entry appended.

### TASK-033 — Notifications inbox and outbox

- STATUS: Done | PRIORITY: Medium | MODULE: notifications
- OBJECTIVE: Build the notification list with own notices, the staff outbox and read
  marking.
- BUSINESS VALUE: Return notices need a durable destination while email is unavailable.
- RELATED: REQ-016, REQ-033; FEAT-023; SCR-013; FLOW-020; BR-050; ENT-011; API-018.
- DEPENDENCIES: TASK-012, TASK-016, TASK-029.
- PRECONDITIONS: A return creates notifications.
- SCOPE: Build `/notifications` with tabs, unread filter, list items, mark-read and links.
- STEPS:
  1. Implement the own-notification query by `recipient_user_id`.
  2. Implement the outbox query for staff and admins.
  3. Build the tabs and filter; show the unread count in the heading.
  4. Implement mark-read for the recipient only.
  5. Link to the attempt only when the viewer is authorized; otherwise show no link.
  6. Show the delivery state as in-app only and never claim an email.
  7. Add integration tests for ownership and idempotent read.
- FILES: Proposed: `web/src/app/(app)/notifications/page.tsx`,
  `web/src/modules/notifications/notifications.service.ts`,
  `notifications.repository.ts`, `notification-list.tsx`, `notifications.test.ts`.
- DATA & INTEGRATION: notifications, attempts, students.
- RULES: BR-050.
- UI/UX: SCR-013; unread count; empty states; no false delivery claims.
- ERRORS: another user's notice is 404; already read is a no-op.
- SECURITY: recipient-only read; staff outbox is read-only.
- ACCEPTANCE CRITERIA:
  - AC-033-01: The unread count matches the own list.
  - AC-033-02: Marking read persists.
  - AC-033-03: A user cannot read another user's notice.
  - AC-033-04: The outbox is read-only for staff.
  - AC-033-05: No email-sent claim appears.
- TEST CASES:
  - TEST-033-01 — Pre: two users with notices. Data: user A signed in. Steps: open the
    inbox. Expected: only A's notices.
  - TEST-033-02 — Pre: an unread notice. Data: none. Steps: mark read. Expected: the count
    drops and the state persists.
  - TEST-033-03 — Pre: a student notice. Data: staff session. Steps: open the outbox.
    Expected: the notice appears read-only.
  - TEST-033-04 — Pre: another user's id. Data: none. Steps: call mark-read. Expected:
    404.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the notification integration tests.
  2. Run the inbox Playwright spec.
  3. Inspect the read timestamp.
- DEFINITION OF DONE:
  - [ ] Inbox and outbox work.
  - [ ] Read state is owner-only.
  - [ ] No email claim.
  - [ ] Walkthrough entry appended.

### TASK-034 — Dashboard

- STATUS: Done | PRIORITY: High | MODULE: reporting
- OBJECTIVE: Build the daily dashboard with KPIs, month filter, queue preview, deadline
  watchlist and recent attempts.
- BUSINESS VALUE: Staff start their day in one place.
- RELATED: REQ-010, REQ-023, REQ-036; FEAT-019, FEAT-021; SCR-002; FLOW-011, FLOW-013;
  BR-044, BR-045, BR-046; ENT-007; no API.
- DEPENDENCIES: TASK-015, TASK-019, TASK-023, TASK-026.
- PRECONDITIONS: Attempts exist; progress components exist.
- SCOPE: Build `/dashboard` with four KPI cards, the month filter, bounded previews and
  links.
- STEPS:
  1. Implement four aggregate queries that respect the month filter.
  2. Implement the queue preview (five oldest) and the watchlist (five nearest deadlines).
  3. Implement the recent attempts query (ten, exam date descending).
  4. Build the layout and the empty states for no students and no attempts.
  5. Wire the month filter and the export shortcut.
  6. Add a partial-failure state so one panel failing does not blank the page.
  7. Add integration tests for KPI values with and without a month.
- FILES: Proposed: `web/src/app/(app)/dashboard/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/modules/reporting/dashboard.service.ts`, `dashboard.repository.ts`,
  `dashboard.test.ts`.
- DATA & INTEGRATION: students, attempts, slips, catalogue.
- RULES: BR-044, BR-045, BR-046.
- UI/UX: SCR-002; 4/2/1 KPI columns; no dead actions; empty states actionable.
- ERRORS: partial failure, query failure, forbidden.
- SECURITY: staff or admin; no cross-user cache.
- ACCEPTANCE CRITERIA:
  - AC-034-01: KPIs match the filtered queries.
  - AC-034-02: The month filter updates every panel.
  - AC-034-03: The watchlist is ordered by nearest deadline.
  - AC-034-04: The recent list is capped at ten.
  - AC-034-05: A panel failure leaves the rest usable.
- TEST CASES:
  - TEST-034-01 — Pre: seeded attempts across months. Data: a month. Steps: apply.
    Expected: matching KPI values.
  - TEST-034-02 — Pre: students with deadlines. Data: none. Steps: open the dashboard.
    Expected: nearest deadline first.
  - TEST-034-03 — Pre: no students. Data: admin session. Steps: open. Expected: a create
    action in the empty state.
  - TEST-034-04 — Pre: forced query failure for one panel. Data: none. Steps: open.
    Expected: the other panels render and the failed one has retry.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the dashboard integration tests.
  2. Run the dashboard Playwright spec.
  3. Verify responsive columns.
- DEFINITION OF DONE:
  - [ ] KPIs and filter work.
  - [ ] Watchlist and previews are bounded.
  - [ ] Partial failure is handled.
  - [ ] Walkthrough entry appended.

### TASK-035 — Monthly CSV export

- STATUS: Done | PRIORITY: High | MODULE: reporting
- OBJECTIVE: Implement the hardened monthly CSV service and route handler with audit.
- BUSINESS VALUE: Monthly reporting must be repeatable and safe to open in Excel.
- RELATED: REQ-011, REQ-026; FEAT-020; SCR-002, SCR-010; FLOW-013; BR-025, BR-026,
  BR-055; ENT-002, ENT-007, ENT-008; API-020.
- DEPENDENCIES: TASK-012, TASK-015, TASK-016, TASK-023.
- PRECONDITIONS: Attempts exist and slips have filenames.
- SCOPE: Implement the CSV builder, streaming route, fixed columns, sort and audit.
- STEPS:
  1. Implement `csvCell` and the row builder per 6.14.6.
  2. Add the BOM, CRLF and all-cell quoting.
  3. Implement the month filter and the deterministic sort.
  4. Stream rows with a cursor; set the response headers.
  5. Authorize, rate-limit, write the export audit with row count and return the stream.
  6. Handle an empty month with a header-only file.
  7. Add unit tests for injection, quotes, Unicode and line endings; an integration test
     for the route and audit.
- FILES: Proposed: `web/src/modules/reporting/csv.ts`, `csv.test.ts`,
  `monthly-report.service.ts`, `web/src/app/api/reports/[report]/route.ts`.
- DATA & INTEGRATION: attempts, students, subjects, slips, settings.
- RULES: BR-025, BR-026, BR-055.
- UI/UX: the browser downloads the file; the UI shows progress and success.
- ERRORS: invalid month 400, unauthorized 401/403, stream failure 500 before start.
- SECURITY: no-store, no path, audit, formula neutralisation.
- ACCEPTANCE CRITERIA:
  - AC-035-01: The file has a BOM, CRLF and quoted cells.
  - AC-035-02: A note beginning with `=` is prefixed with an apostrophe.
  - AC-035-03: Rows sort by exam date, student number, subject and attempt.
  - AC-035-04: The filename matches the month or all months.
  - AC-035-05: The export is audited with the row count.
- TEST CASES:
  - TEST-035-01 — Pre: a month with two rows. Data: none. Steps: export. Expected: two
    data rows plus the header with the correct BOM and CRLF.
  - TEST-035-02 — Pre: a note `=SUM(1,1)`. Data: none. Steps: export. Expected: the cell
    begins with an apostrophe.
  - TEST-035-03 — Pre: quotes and Thai text. Data: none. Steps: export. Expected: valid
    quoting and intact text.
  - TEST-035-04 — Pre: an empty month. Data: none. Steps: export. Expected: a header-only
    file.
  - TEST-035-05 — Pre: a valid export. Data: none. Steps: inspect audit. Expected: a
    `report.exported` row with the count.
- TEST TYPE: Unit and integration.
- VERIFICATION:
  1. Run the CSV unit tests.
  2. Run the route integration test.
  3. Open the file in a spreadsheet application.
- DEFINITION OF DONE:
  - [ ] CSV hardening is tested.
  - [ ] Route headers and audit are correct.
  - [ ] Empty month works.
  - [ ] Walkthrough entry appended.

### TASK-036 — Reports page and deadline compliance

- STATUS: Done | PRIORITY: High | MODULE: reporting
- OBJECTIVE: Build the two-tab reports screen and the compliance classification and export.
- BUSINESS VALUE: The standards owner needs a repeatable monthly view and an at-risk list.
- RELATED: REQ-011, REQ-022, REQ-036; FEAT-020, FEAT-021; SCR-010; FLOW-013, FLOW-014;
  BR-004, BR-005, BR-006, BR-047; ENT-002, ENT-007; API-021.
- DEPENDENCIES: TASK-015, TASK-035.
- PRECONDITIONS: The monthly export works.
- SCOPE: Build `/reports` with CMP-067, the monthly preview and the compliance table and
  export.
- STEPS:
  1. Build the tabs with URL state.
  2. Monthly tab: month input, clear, four counts, paginated preview, download.
  3. Compliance tab: category and state filters, as-of note, paginated table, download.
  4. Implement the state classification with the precedence in BR-006.
  5. Exclude MER from deadline classification and show the separate note.
  6. Implement API-021 with the same filters and audit.
  7. Add integration tests for boundary states and the export filter parity.
- FILES: Proposed: `web/src/app/(app)/reports/page.tsx`, `loading.tsx`, `error.tsx`,
  `web/src/modules/reporting/compliance.service.ts`,
  `compliance.repository.ts`, `compliance.test.ts`.
- DATA & INTEGRATION: students, attempts, catalogue, settings.
- RULES: BR-004, BR-005, BR-006, BR-047, BR-025, BR-026.
- UI/UX: SCR-010; boundary labels; MER note; export progress.
- ERRORS: invalid filter 400 or a field message; export failure announced.
- SECURITY: staff or admin; export audit; no-store.
- ACCEPTANCE CRITERIA:
  - AC-036-01: The monthly preview matches the CSV for the same filter.
  - AC-036-02: Overdue, due 30, due 90, in progress, not started and completed classify
    correctly.
  - AC-036-03: MER is never assigned a deadline.
  - AC-036-04: The compliance export reflects the on-screen filters.
  - AC-036-05: Exports are audited.
- TEST CASES:
  - TEST-036-01 — Pre: students with -1, 0, 30, 90 and 91 days. Data: none. Steps:
    classify. Expected: overdue, due 30, due 30, due 90, in progress.
  - TEST-036-02 — Pre: a completed category. Data: all subjects verified in window.
    Steps: classify. Expected: completed.
  - TEST-036-03 — Pre: a MER student. Data: none. Steps: open compliance. Expected: no
    deadline and the MER note.
  - TEST-036-04 — Pre: filtered compliance. Data: none. Steps: export. Expected: the same
    rows as the table.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the compliance integration tests.
  2. Run the reports Playwright spec.
  3. Compare the preview and CSV row counts.
- DEFINITION OF DONE:
  - [ ] Both tabs work.
  - [ ] Classification is exact.
  - [ ] MER is handled.
  - [ ] Walkthrough entry appended.

### TASK-037 — Account actions and invariants

- STATUS: Done | PRIORITY: Critical | MODULE: accounts
- OBJECTIVE: Implement account creation, role change, activation and password reset with
  the last-admin and self-protection invariants.
- BUSINESS VALUE: Access is provisioned without a committed seed password.
- RELATED: REQ-024, REQ-034, REQ-039; FEAT-003; SCR-014; FLOW-015, FLOW-016; FORM-008,
  FORM-010; BR-033, BR-034, BR-037, BR-053; ENT-001; API-013 to API-016.
- DEPENDENCIES: TASK-007, TASK-012, TASK-016.
- PRECONDITIONS: Authentication and audit exist.
- SCOPE: Implement the four actions and the account service with row locking and
  notifications.
- STEPS:
  1. Implement `createAccountAction` with domain and password policy checks and hashing.
  2. Implement `updateAccountRoleAction` with row locking and active-admin counting.
  3. Implement `setAccountActiveAction` with self and last-admin protection.
  4. Implement `resetPasswordAction` with forced change and no password echo.
  5. Create account notices without secrets.
  6. Write audit before/after for every action.
  7. Add integration tests for each invariant and the password policy.
- FILES: Proposed: `web/src/modules/accounts/accounts.actions.ts`,
  `accounts.service.ts`, `accounts.repository.ts`, `accounts.test.ts`.
- DATA & INTEGRATION: users, audit, notifications.
- RULES: BR-033, BR-034, BR-037, BR-053.
- UI/UX: none directly; consumed by TASK-038.
- ERRORS: duplicate email, wrong domain, weak password, self, last admin, forbidden.
- SECURITY: admin only; Argon2id; no plaintext; audit; notifications without secrets.
- ACCEPTANCE CRITERIA:
  - AC-037-01: A valid account is created with a forced change.
  - AC-037-02: A non-institutional staff email is rejected.
  - AC-037-03: Self-deactivation and last-admin removal are rejected.
  - AC-037-04: A reset forces a change and never returns the password after submit.
  - AC-037-05: Every action is audited.
- TEST CASES:
  - TEST-037-01 — Pre: admin. Data: a valid staff account. Steps: create. Expected:
    active with `must_change_password`.
  - TEST-037-02 — Pre: admin. Data: `staff@example.com`. Steps: create. Expected: a
    domain error.
  - TEST-037-03 — Pre: one admin. Data: self-deactivate. Steps: call. Expected: an
    invariant error.
  - TEST-037-04 — Pre: two admins. Data: demote one. Steps: call. Expected: success with
    one admin remaining.
  - TEST-037-05 — Pre: a target account. Data: a reset. Steps: inspect the response and
    audit. Expected: no password in either.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Run the account integration tests.
  2. Verify the audit rows contain no secrets.
  3. Record the result.
- DEFINITION OF DONE:
  - [ ] All actions and invariants work.
  - [ ] Passwords are never leaked.
  - [ ] Audit is complete.
  - [ ] Walkthrough entry appended.

### TASK-038 — Account management page

- STATUS: Done | PRIORITY: High | MODULE: accounts
- OBJECTIVE: Build the administrator account list and dialogs.
- BUSINESS VALUE: Administrators need a usable interface for access control.
- RELATED: REQ-024, REQ-034, REQ-039; FEAT-003; SCR-014; FLOW-015, FLOW-016; FORM-008,
  FORM-010; BR-033, BR-034; ENT-001; API-013 to API-016.
- DEPENDENCIES: TASK-009, TASK-010, TASK-037.
- PRECONDITIONS: The account actions work.
- SCOPE: Build `/settings/accounts` with the summary, filters, table, create dialog,
  role dialog, reset dialog and deactivate confirmation.
- STEPS:
  1. Build the page and the three summary counts.
  2. Implement search, role and status filters with pagination.
  3. Build CMP-066 for creation and CMP-050 for reset.
  4. Build the role and activation confirmations with consequence text.
  5. Disable self and last-admin actions with an explanation.
  6. Refresh the list after each action and announce the result.
  7. Add browser verification for create, reset and invariant rejection.
- FILES: Proposed: `web/src/app/(app)/settings/accounts/page.tsx`,
  `web/src/components/app/account-form-dialog.tsx`, `account-row.tsx`,
  `web/src/modules/accounts/accounts.test.tsx`.
- DATA & INTEGRATION: users, students (link display), audit.
- RULES: BR-033, BR-034.
- UI/UX: SCR-014; no dead actions; clear invariant messages; password show/hide.
- ERRORS: duplicate, weak, invariant, forbidden, server.
- SECURITY: admin only; no password after dialog close.
- ACCEPTANCE CRITERIA:
  - AC-038-01: The list shows role, status and last login.
  - AC-038-02: Create, reset and deactivate work end to end.
  - AC-038-03: Self and last-admin actions are disabled with an explanation.
  - AC-038-04: Staff receive 403.
  - AC-038-05: The dialog restores focus and never re-displays the password.
- TEST CASES:
  - TEST-038-01 — Pre: admin. Data: none. Steps: open the page. Expected: accounts and
    counts.
  - TEST-038-02 — Pre: admin. Data: a valid new account. Steps: create. Expected: the row
    appears with "must change".
  - TEST-038-03 — Pre: the current admin row. Data: none. Steps: inspect deactivate.
    Expected: disabled with a reason.
  - TEST-038-04 — Pre: staff. Data: direct URL. Steps: open. Expected: 403.
- TEST TYPE: Integration and browser verification.
- VERIFICATION:
  1. Run the accounts Playwright spec.
  2. Verify the invariant UI states.
  3. Record the results.
- DEFINITION OF DONE:
  - [ ] Page and dialogs work.
  - [ ] Invariants are visible and enforced.
  - [ ] Staff are denied.
  - [ ] Walkthrough entry appended.

### TASK-039 — Audit log page

- STATUS: Done | PRIORITY: Medium | MODULE: audit
- OBJECTIVE: Build the administrator audit viewer with filters and a before/after detail.
- BUSINESS VALUE: Administrators can investigate any change.
- RELATED: REQ-020; FEAT-022; SCR-015; BR-039, BR-055, BR-056; ENT-010; no API.
- DEPENDENCIES: TASK-009, TASK-012.
- PRECONDITIONS: Audit rows are written.
- SCOPE: Build `/audit` with filters, the table, pagination and CMP-075.
- STEPS:
  1. Implement the paginated query by time descending with filters.
  2. Build the table columns and the mobile card list.
  3. Build the detail sheet with humanised before/after keys.
  4. Exclude secrets and show "No previous value" where appropriate.
  5. Add the admin gate and the empty and error states.
  6. Add integration tests for filters and the admin gate.
  7. Verify no signed URL or hash can appear.
- FILES: Proposed: `web/src/app/(app)/audit/page.tsx`,
  `web/src/components/app/audit-detail-sheet.tsx`,
  `web/src/modules/audit/audit.repository.ts`, `audit-page.test.ts`.
- DATA & INTEGRATION: audit_log.
- RULES: BR-039, BR-055, BR-056.
- UI/UX: SCR-015; readable diff; timezone caption; admin-only.
- ERRORS: query failure, forbidden, empty.
- SECURITY: administrator only; no secrets; no link to inaccessible entities.
- ACCEPTANCE CRITERIA:
  - AC-039-01: Events are newest first.
  - AC-039-02: Filters combine and persist.
  - AC-039-03: The detail shows before and after.
  - AC-039-04: No password, token or signed URL is shown.
  - AC-039-05: Staff receive 403.
- TEST CASES:
  - TEST-039-01 — Pre: ten events. Data: none. Steps: open. Expected: newest first.
  - TEST-039-02 — Pre: events from several actors. Data: an actor filter. Steps: apply.
    Expected: only that actor.
  - TEST-039-03 — Pre: an update event. Data: none. Steps: open detail. Expected: before
    and after values.
  - TEST-039-04 — Pre: staff. Data: direct URL. Steps: open. Expected: 403.
- TEST TYPE: Integration and Playwright.
- VERIFICATION:
  1. Run the audit page integration tests.
  2. Run the audit Playwright spec.
  3. Inspect the rendered detail for secrets.
- DEFINITION OF DONE:
  - [ ] List, filters and detail work.
  - [ ] Admin gate is enforced.
  - [ ] No secrets appear.
  - [ ] Walkthrough entry appended.

### TASK-040 — Catalogue, links, profile and password change

- STATUS: Done | PRIORITY: Medium | MODULE: shared
- OBJECTIVE: Build the read-only catalogue, exam links and the own-profile password
  change, completing the forced-change gate.
- BUSINESS VALUE: Staff and students can find the catalogue and portals; users can manage
  their own password.
- RELATED: REQ-002, REQ-013, REQ-018, REQ-034, REQ-035; FEAT-007, FEAT-024, FEAT-026;
  SCR-011, SCR-012, SCR-016; FLOW-017, FLOW-019; FORM-009; BR-034, BR-037, BR-051,
  BR-052; ENT-001, ENT-004, ENT-005, ENT-012; API-017.
- DEPENDENCIES: TASK-007, TASK-009, TASK-010, TASK-012, TASK-016.
- PRECONDITIONS: Authentication and design primitives exist.
- SCOPE: Build the three pages and `changeOwnPasswordAction`, with the forced-change
  banner and redirect.
- STEPS:
  1. Build `/catalogue` with tabs, subject tables, MER caveat and version.
  2. Build `/links` with two external cards and the no-password notice.
  3. Build `/settings/profile` with account details and FORM-009.
  4. Implement `changeOwnPasswordAction` with current-password verification and policy.
  5. Complete the forced-change redirect and success behaviour from TASK-008.
  6. Add unit and integration tests for the policy and the gate.
  7. Add Playwright coverage for the forced change and the links.
- FILES: Proposed: `web/src/app/(app)/catalogue/page.tsx`,
  `web/src/app/(app)/links/page.tsx`,
  `web/src/app/(app)/settings/profile/page.tsx`,
  `web/src/modules/auth/password.actions.ts`,
  `web/src/components/app/change-password-form.tsx`, `profile.test.tsx`.
- DATA & INTEGRATION: catalogue, settings, users.
- RULES: BR-034, BR-037, BR-051, BR-052.
- UI/UX: SCR-011, SCR-012, SCR-016; no dead buttons; external links safe.
- ERRORS: wrong current password, weak, mismatch, forbidden.
- SECURITY: own account only; password never echoed; links use noopener.
- ACCEPTANCE CRITERIA:
  - AC-040-01: The catalogue shows the exact subjects and version.
  - AC-040-02: Both links are correct and safe.
  - AC-040-03: A password change with the correct current password succeeds.
  - AC-040-04: The forced gate is cleared only after success.
  - AC-040-05: A wrong current password or weak new password is rejected.
- TEST CASES:
  - TEST-040-01 — Pre: seeded catalogue. Data: none. Steps: open. Expected: five
    categories and correct counts.
  - TEST-040-02 — Pre: any session. Data: none. Steps: open links. Expected: two portals
    with `noopener noreferrer`.
  - TEST-040-03 — Pre: forced account. Data: a valid new password. Steps: change.
    Expected: the gate clears and the default page opens.
  - TEST-040-04 — Pre: any account. Data: a wrong current password. Steps: change.
    Expected: a field error.
  - TEST-040-05 — Pre: any account. Data: an 8-character password. Steps: change.
    Expected: a policy error.
- TEST TYPE: Unit, integration and Playwright.
- VERIFICATION:
  1. Run the password unit and integration tests.
  2. Run the profile and catalogue Playwright specs.
  3. Verify the forced gate end to end.
- DEFINITION OF DONE:
  - [ ] All three pages work.
  - [ ] Password change and forced gate work.
  - [ ] Catalogue and links match the spec.
  - [ ] Walkthrough entry appended.

### TASK-041 — Error boundaries, forbidden and not-found screens

- STATUS: Done | PRIORITY: Medium | MODULE: shared
- OBJECTIVE: Complete the global error, 403 and 404 experiences for every route segment.
- BUSINESS VALUE: Failures remain understandable and safe.
- RELATED: REQ-019, REQ-030; FEAT-002, FEAT-029; SCR-019, SCR-020; FLOW-018; BR-054,
  BR-056; no entity; no API.
- DEPENDENCIES: TASK-009, TASK-011.
- PRECONDITIONS: The shell and result contract exist.
- SCOPE: Build `not-found.tsx`, `forbidden/page.tsx`, segment `error.tsx` and
  `global-error.tsx` with request IDs and safe actions.
- STEPS:
  1. Implement SCR-019 and SCR-020 with the correct HTTP status.
  2. Add `error.tsx` for each major segment with retry and request ID.
  3. Add `global-error.tsx` without the shell but with safe styling.
  4. Ensure no stack trace or database message is rendered.
  5. Log boundary errors with the request ID.
  6. Add browser checks for 403, 404 and a forced error.
- FILES: Proposed: `web/src/app/not-found.tsx`, `web/app/forbidden/page.tsx`,
  `web/src/app/error.tsx`, `web/src/app/global-error.tsx`,
  `web/src/app/(app)/error.tsx`.
- DATA & INTEGRATION: none.
- RULES: BR-054, BR-056.
- UI/UX: SCR-019 and SCR-020; one clear action; no data.
- ERRORS: unexpected render or data failure.
- SECURITY: no internals; no record existence confirmation.
- ACCEPTANCE CRITERIA:
  - AC-041-01: A 403 route returns status 403 and no data.
  - AC-041-02: An unknown route returns 404.
  - AC-041-03: A boundary error shows a request ID and retry.
  - AC-041-04: No stack trace is visible.
  - AC-041-05: The user always has a safe next action.
- TEST CASES:
  - TEST-041-01 — Pre: staff session. Data: `/settings/accounts`. Steps: open. Expected:
    403 with no account data.
  - TEST-041-02 — Pre: any. Data: `/does-not-exist`. Steps: open. Expected: 404.
  - TEST-041-03 — Pre: a forced render error in test mode. Data: none. Steps: open.
    Expected: an error boundary with a request ID.
- TEST TYPE: Browser and Playwright.
- VERIFICATION:
  1. Run the error-state Playwright checks.
  2. Inspect the rendered HTML for internals.
  3. Record the status codes.
- DEFINITION OF DONE:
  - [ ] Statuses and screens are correct.
  - [ ] No internals leak.
  - [ ] Safe actions exist.
  - [ ] Walkthrough entry appended.

### TASK-042 — Playwright harness, fixtures and authentication state

- STATUS: Done | PRIORITY: High | MODULE: testing
- OBJECTIVE: Provide a deterministic E2E environment with real auth, database and
  storage, seeded per run.
- BUSINESS VALUE: E2E results must be trustworthy and repeatable.
- RELATED: REQ-030; all features; BR-056; all entities; all APIs.
- DEPENDENCIES: TASK-009, TASK-041.
- PRECONDITIONS: The application runs locally against a test database and bucket.
- SCOPE: Configure Playwright projects, a setup project for role storage states, database
  seed and truncate scripts, storage cleanup and CI wiring.
- STEPS:
  1. Configure `testDir: e2e`, `baseURL`, `webServer`, Chromium desktop and mobile
     projects, retries 1 in CI, traces on first retry and screenshots on failure.
  2. Add a setup project that signs in as admin and staff through the UI and saves
     `storageState` files.
  3. Add `globalSetup` to truncate, seed the catalogue and create synthetic fixtures with
     unique student numbers per run.
  4. Clean the test storage bucket prefix before each run.
  5. Add a helper to create a student, attempt and slip through the UI or service.
  6. Ensure no test uses a mocked server response.
  7. Document the commands and environment variables.
- FILES: Proposed: `web/playwright.config.ts`, `web/e2e/fixtures/auth.setup.ts`,
  `web/e2e/fixtures/seed.ts`, `web/e2e/fixtures/data.ts`, `web/e2e/README.md`.
- DATA & INTEGRATION: test PostgreSQL, test storage bucket, real Auth.js.
- RULES: AGENTS.md testing rules.
- UI/UX: none.
- ERRORS: a failed seed aborts the run with a clear message.
- SECURITY: synthetic data only; the test environment is isolated; `E2E_SEED_ENABLED` is
  never set in production.
- ACCEPTANCE CRITERIA:
  - AC-042-01: A run starts from a clean, seeded state.
  - AC-042-02: Admin and staff storage states are reused without re-authenticating every
    test.
  - AC-042-03: Test data is unique per run.
  - AC-042-04: No test mocks a server response.
  - AC-042-05: Artefacts are retained on failure.
- TEST CASES:
  - TEST-042-01 — Pre: test environment. Data: none. Steps: run the setup project.
    Expected: both storage states exist.
  - TEST-042-02 — Pre: seeded twice. Data: none. Steps: run the suite twice. Expected: no
    unique conflicts.
  - TEST-042-03 — Pre: a deliberately failing test. Data: none. Steps: run. Expected: a
    trace and screenshot are saved.
- TEST TYPE: Playwright harness.
- VERIFICATION:
  1. Run the setup project.
  2. Run one smoke spec twice.
  3. Inspect the artefacts.
- DEFINITION OF DONE:
  - [ ] Seeding and cleanup are reliable.
  - [ ] Role states work.
  - [ ] No mocks.
  - [ ] Walkthrough entry appended.

### TASK-043 — E2E authentication and authorization suite

- STATUS: Done | PRIORITY: High | MODULE: testing
- OBJECTIVE: Prove sign-in, sign-out, throttling and role boundaries in a real browser.
- BUSINESS VALUE: Access control is the highest-risk area.
- RELATED: REQ-014, REQ-018, REQ-019; FEAT-001, FEAT-002; SCR-001, SCR-019; FLOW-001,
  FLOW-002, FLOW-018; BR-032, BR-035, BR-054; ENT-001; API-001, API-002.
- DEPENDENCIES: TASK-042.
- PRECONDITIONS: The harness and accounts exist.
- SCOPE: Write `e2e/auth.spec.ts` and `e2e/authorization.spec.ts`.
- STEPS:
  1. Test admin and staff sign-in to the correct landing page.
  2. Test an invalid password and an unknown email with the same message.
  3. Test six failures and the throttle state.
  4. Test a deactivated account.
  5. Test sign-out and the back-button behaviour.
  6. Test staff 403 on accounts and audit, and anonymous redirects.
  7. Test the forced password change.
- FILES: Proposed: `web/e2e/auth.spec.ts`, `web/e2e/authorization.spec.ts`.
- DATA & INTEGRATION: real Auth.js, database, browser.
- RULES: BR-032, BR-035, BR-054.
- UI/UX: SCR-001 and SCR-019.
- ERRORS: each negative case asserts the correct message and no data.
- SECURITY: no credential printed in reports.
- ACCEPTANCE CRITERIA:
  - AC-043-01: All auth scenarios pass in Chromium desktop.
  - AC-043-02: Staff boundaries pass.
  - AC-043-03: No test relies on a stale storage state.
  - AC-043-04: Failures produce a trace.
- TEST CASES:
  - TEST-PW-001: Admin signs in and lands on `/dashboard`.
  - TEST-PW-002: Invalid password shows the generic error and keeps the email.
  - TEST-PW-003: The sixth failure shows the throttle message.
  - TEST-PW-004: Staff opening `/settings/accounts` sees 403.
  - TEST-PW-005: Anonymous opening `/dashboard` redirects to sign-in.
  - TEST-PW-006: A deactivated account is refused at sign-in.
  - TEST-PW-007: Sign-out removes access and the back button does not restore data.
  - TEST-PW-008: A forced account is routed to the password form and cannot open another
    page first.
- TEST TYPE: Playwright E2E.
- VERIFICATION:
  1. Run `npm run test:e2e -- auth.spec.ts authorization.spec.ts`.
  2. Confirm eight passing tests and no skipped tests.
  3. Record the output.
- DEFINITION OF DONE:
  - [ ] All eight tests pass.
  - [ ] No test is skipped.
  - [ ] Artefacts exist on failure.
  - [ ] Walkthrough entry appended.

### TASK-044 — E2E student and result submission suite

- STATUS: Done | PRIORITY: High | MODULE: testing
- OBJECTIVE: Prove student creation, editing, archiving and result submission with a real
  slip.
- BUSINESS VALUE: The core daily workflow must work end to end.
- RELATED: REQ-001, REQ-003, REQ-005, REQ-006; FEAT-004, FEAT-008, FEAT-009; SCR-003,
  SCR-004, SCR-005, SCR-006; FLOW-003, FLOW-004, FLOW-005, FLOW-006; FORM-002, FORM-003,
  FORM-004; BR-009 to BR-015, BR-023, BR-027 to BR-031; ENT-002, ENT-007, ENT-008;
  API-003, API-004, API-005, API-006, API-007, API-024.
- DEPENDENCIES: TASK-020, TASK-024, TASK-042.
- PRECONDITIONS: The harness seeds a clean catalogue and admin/staff states.
- SCOPE: Write `e2e/students.spec.ts` and `e2e/results.spec.ts` with a real uploaded
  fixture slip.
- STEPS:
  1. Create a student with two exam types and verify the profile.
  2. Attempt a duplicate and verify field errors.
  3. Edit the name and archive/restore the student.
  4. Submit a result with a valid PDF and verify the queue.
  5. Attempt a duplicate identity and a future date.
  6. Attempt an invalid file and an oversize file.
  7. Verify progress and the attempt grid after approval is covered in TASK-045.
- FILES: Proposed: `web/e2e/students.spec.ts`, `web/e2e/results.spec.ts`,
  `web/e2e/fixtures/slip.pdf`.
- DATA & INTEGRATION: real browser, database, storage.
- RULES: BR-009 to BR-015, BR-023, BR-027 to BR-031.
- UI/UX: SCR-003 to SCR-006.
- ERRORS: every negative path asserts a visible, specific message.
- SECURITY: the slip fixture is synthetic and contains no real data.
- ACCEPTANCE CRITERIA:
  - AC-044-01: Create, edit and archive work.
  - AC-044-02: Submission with a real file reaches the queue.
  - AC-044-03: Duplicate and invalid cases are blocked visibly.
  - AC-044-04: The upload does not pass through a Server Action.
  - AC-044-05: No test mocks a response.
- TEST CASES:
  - TEST-PW-010: Admin creates a student and sees the profile.
  - TEST-PW-011: A duplicate student number shows a field error.
  - TEST-PW-012: Admin edits, archives and restores a student.
  - TEST-PW-013: Staff submits a result with a PDF and it appears in the queue.
  - TEST-PW-014: A duplicate attempt is rejected with a conflict message.
  - TEST-PW-015: An SVG or oversize file is rejected before submission.
  - TEST-PW-016: The profile shows the attempt and the grid cell.
  - TEST-PW-017: Records filters find the new attempt.
  - TEST-PW-018: A student with no assigned type is blocked with an explanation.
- TEST TYPE: Playwright E2E.
- VERIFICATION:
  1. Run `npm run test:e2e -- students.spec.ts results.spec.ts`.
  2. Confirm nine passing tests.
  3. Inspect the uploaded object in the test bucket.
- DEFINITION OF DONE:
  - [ ] All nine tests pass.
  - [ ] Storage contains the synthetic slip.
  - [ ] No test is skipped.
  - [ ] Walkthrough entry appended.

### TASK-045 — E2E verification and correction suite

- STATUS: Done | PRIORITY: High | MODULE: testing
- OBJECTIVE: Prove approve, return, correction, previous-slip access and admin reopen.
- BUSINESS VALUE: Verified progress depends on this workflow being correct.
- RELATED: REQ-004, REQ-006, REQ-025, REQ-032; FEAT-012, FEAT-013, FEAT-014, FEAT-015,
  FEAT-028; SCR-008; FLOW-007, FLOW-008, FLOW-009, FLOW-021; FORM-005, FORM-006;
  BR-016 to BR-022, BR-038; ENT-007, ENT-008, ENT-009; API-009 to API-012.
- DEPENDENCIES: TASK-028, TASK-029, TASK-031, TASK-042.
- PRECONDITIONS: The submission suite can create an awaiting record.
- SCOPE: Write `e2e/verification.spec.ts` and `e2e/correction.spec.ts`, including a
  two-context concurrency check.
- STEPS:
  1. Approve with all checks and verify the status and reviewer.
  2. Attempt approve without checks and verify the disabled state.
  3. Return with a reason and verify the notification.
  4. Try return without a reason and verify the error.
  5. Correct and resubmit with a replacement slip, then verify the revision and previous
     slip.
  6. Reopen as admin and verify the queue.
  7. Use two browser contexts to submit decisions on the same version and verify one
     conflict.
- FILES: Proposed: `web/e2e/verification.spec.ts`,
  `web/e2e/correction.spec.ts`, `web/e2e/fixtures/slip-v2.pdf`.
- DATA & INTEGRATION: real browser, database, storage.
- RULES: BR-016 to BR-022, BR-038.
- UI/UX: SCR-008.
- ERRORS: negative cases assert the specific message and no state change.
- SECURITY: signed URLs are short-lived; no URL is printed in the report.
- ACCEPTANCE CRITERIA:
  - AC-045-01: All six decision and correction paths pass.
  - AC-045-02: The revision and previous slip are visible.
  - AC-045-03: The concurrency test produces one success and one conflict.
  - AC-045-04: Reopen is admin-only.
  - AC-045-05: No test is skipped.
- TEST CASES:
  - TEST-PW-030: Approve with all checks sets Verified and the reviewer.
  - TEST-PW-031: Approve is disabled without all checks.
  - TEST-PW-032: Return with a reason creates a notice and leaves the queue.
  - TEST-PW-033: Return without a reason is rejected.
  - TEST-PW-034: Staff corrects and resubmits; the revision and previous slip are
    available.
  - TEST-PW-035: Admin reopens a verified record and it returns to the queue.
  - TEST-PW-036: Two contexts submit on one version; one sees a stale-version message.
  - TEST-PW-037: Staff cannot see or call reopen.
- TEST TYPE: Playwright E2E.
- VERIFICATION:
  1. Run `npm run test:e2e -- verification.spec.ts correction.spec.ts`.
  2. Confirm eight passing tests.
  3. Inspect the revision and slip rows.
- DEFINITION OF DONE:
  - [ ] All eight tests pass.
  - [ ] Concurrency is proven.
  - [ ] Revisions and slips are correct.
  - [ ] Walkthrough entry appended.

### TASK-046 — E2E reporting, responsive and negative suite

- STATUS: Done | PRIORITY: High | MODULE: testing
- OBJECTIVE: Prove dashboard filtering, CSV export, compliance, responsive behaviour and
  error states in real browsers.
- BUSINESS VALUE: Reporting and mobile use are part of the daily workflow.
- RELATED: REQ-010, REQ-011, REQ-022; FEAT-019, FEAT-020, FEAT-021; SCR-002, SCR-010,
  SCR-019, SCR-020; FLOW-013, FLOW-014, FLOW-018; BR-025, BR-026, BR-044, BR-045;
  ENT-002, ENT-007; API-020, API-021.
- DEPENDENCIES: TASK-034, TASK-035, TASK-036, TASK-042.
- PRECONDITIONS: Seeded data across at least two months.
- SCOPE: Write `e2e/reporting.spec.ts`, `e2e/responsive.spec.ts` and
  `e2e/negative.spec.ts`, with desktop and mobile projects.
- STEPS:
  1. Apply a month filter and verify all KPI changes.
  2. Download the monthly CSV and verify the filename and header row.
  3. Filter compliance and verify boundary rows and MER exclusion.
  4. Check mobile navigation, tables and the attempt grid at 390 px.
  5. Check no horizontal overflow outside labelled scroll regions at 320 px.
  6. Check 403, 404 and an invalid login.
  7. Verify the export button state and error announcement.
- FILES: Proposed: `web/e2e/reporting.spec.ts`, `web/e2e/responsive.spec.ts`,
  `web/e2e/negative.spec.ts`.
- DATA & INTEGRATION: seeded attempts in two months; real download events.
- RULES: BR-025, BR-026, BR-044, BR-045.
- UI/UX: SCR-002, SCR-010, SCR-019, SCR-020.
- ERRORS: negative cases assert status and visible message.
- SECURITY: downloaded CSV stays in the test artefact directory; no real data.
- ACCEPTANCE CRITERIA:
  - AC-046-01: The month filter changes every KPI.
  - AC-046-02: The CSV download has the correct filename and content.
  - AC-046-03: Compliance boundaries and MER are correct.
  - AC-046-04: Mobile navigation and grids are usable at 390 px.
  - AC-046-05: No unlabelled horizontal overflow at 320 px.
- TEST CASES:
  - TEST-PW-050: Month filter updates four KPIs and the tables.
  - TEST-PW-051: Monthly CSV downloads with the expected filename and header.
  - TEST-PW-052: Compliance shows overdue, due 30, due 90 and excludes MER from deadlines.
  - TEST-PW-053: Mobile sidebar opens, navigates and returns focus.
  - TEST-PW-054: Attempt grid scrolls with a sticky subject column on mobile.
  - TEST-PW-055: No unlabelled horizontal overflow at 320 px.
  - TEST-PW-056: Invalid login, 403 and 404 render correctly.
  - TEST-PW-057: Export button disables while preparing and reports completion.
  - TEST-PW-058: Reduced-motion preference removes transitions without breaking layout.
- TEST TYPE: Playwright E2E (desktop and mobile projects).
- VERIFICATION:
  1. Run `npm run test:e2e -- reporting.spec.ts responsive.spec.ts negative.spec.ts`.
  3. Confirm nine tests passing in the desktop project and five in the mobile project.
  4. Record the results.
- DEFINITION OF DONE:
  - [ ] All nine desktop tests and the five mobile tests pass.
  - [ ] CSV content is verified.
  - [ ] No overflow at 320 px.
  - [ ] Walkthrough entry appended.

### TASK-047 — Performance, index and query plan review

- STATUS: Done | PRIORITY: Medium | MODULE: performance
- OBJECTIVE: Verify the query plans and page budgets at the target volume.
- BUSINESS VALUE: The system must stay responsive as records grow.
- RELATED: REQ-021, REQ-030; FEAT-005, FEAT-011, FEAT-019, FEAT-021, FEAT-025; SCR-002,
  SCR-003, SCR-007, SCR-009, SCR-010; BR-042; ENT-007; no API.
- DEPENDENCIES: TASK-017, TASK-025, TASK-034, TASK-036.
- PRECONDITIONS: A seeded test dataset with 1,000 students and 8,000 attempts.
- SCOPE: Measure and record plans, fix missing indexes, tighten queries and confirm
  budgets.
- STEPS:
  1. Seed the volume dataset.
  2. Run `EXPLAIN (ANALYZE, BUFFERS)` for the six documented queries.
  3. Add or adjust indexes; avoid redundant indexes.
  4. Measure page timings with the Playwright trace and Vercel logs.
  5. Confirm the JavaScript budget and font loading.
  6. Run a ten-user load smoke for ten minutes.
  7. Record the plan summaries and timings in the walkthrough.
- FILES: Proposed: `web/e2e/performance.spec.ts` (optional smoke),
  `web/docs/query-plans.md`, migration for any added index.
- DATA & INTEGRATION: test database at target volume.
- RULES: BR-042.
- UI/UX: no layout shift; no slow spinner on the queue.
- ERRORS: a sequential scan on a target query blocks completion.
- SECURITY: no production data in the performance dataset.
- ACCEPTANCE CRITERIA:
  - AC-047-01: The target queries use the intended indexes.
  - AC-047-02: Page p95 is under the budget on the test deployment.
  - AC-047-03: The JavaScript budget is met.
  - AC-047-04: No target query performs a full sequential scan.
  - AC-047-05: The load smoke has no errors and stays within latency.
- TEST CASES:
  - TEST-047-01 — Pre: volume dataset. Data: student search. Steps: EXPLAIN. Expected:
    a trigram index scan.
  - TEST-047-02 — Pre: volume dataset. Data: queue query. Steps: EXPLAIN. Expected: the
    status/submitted index.
  - TEST-047-03 — Pre: volume dataset. Data: compliance query. Steps: EXPLAIN. Expected:
    the composite attempt index and an aggregate.
  - TEST-047-04 — Pre: deployed test build. Data: ten virtual users. Steps: run for ten
    minutes. Expected: p95 within budget and zero 5xx.
- TEST TYPE: Performance and static analysis.
- VERIFICATION:
  1. Record the six plans.
  2. Report the load results.
  3. Confirm the bundle budget.
- DEFINITION OF DONE:
  - [ ] Plans are documented.
  - [ ] No sequential scan on target queries.
  - [ ] Budgets are met.
  - [ ] Walkthrough entry appended.

### TASK-048 — Observability, health check and cleanup cron

- STATUS: Done | PRIORITY: Medium | MODULE: operations
- OBJECTIVE: Implement structured logs, the health endpoint and the daily cleanup job.
- BUSINESS VALUE: Failures must be diagnosable and temporary files must not accumulate.
- RELATED: REQ-030; FEAT-029; no screen; BR-056, BR-057; ENT-013; API-022, API-025.
- DEPENDENCIES: TASK-011, TASK-013, TASK-014.
- PRECONDITIONS: The database, storage and rate-limit service exist.
- SCOPE: Implement the logger, `/api/health`, `/api/cron/cleanup`, the Vercel cron
  configuration and alert documentation.
- STEPS:
  1. Implement the JSON logger with the fields in 6.20.1 and PII scrubbing.
  2. Implement the health route with bounded database and storage probes.
  3. Implement the cleanup route with constant-time secret comparison, rate-limit pruning
     and quarantine deletion.
  4. Add `vercel.json` with the daily cron.
  5. Document alerts and runbooks.
  6. Add tests for the health states and cleanup idempotency.
- FILES: Proposed: `web/src/lib/logger.ts`, `web/src/app/api/health/route.ts`,
  `web/src/app/api/cron/cleanup/route.ts`, `web/vercel.json`,
  `web/docs/operations.md`, `health.test.ts`, `cleanup.test.ts`.
- DATA & INTEGRATION: database, storage, rate-limit table.
- RULES: BR-056, BR-057.
- UI/UX: none.
- ERRORS: health 503 on failure; cron 401 on a bad secret; cleanup failures logged.
- SECURITY: constant-time secret compare; no PII; no path in logs.
- ACCEPTANCE CRITERIA:
  - AC-048-01: Health returns 200 when both dependencies respond.
  - AC-048-02: Health returns 503 when the database fails.
  - AC-048-03: Cleanup removes only old rate-limit rows and unreferenced quarantine
    objects.
  - AC-048-04: The cron secret is required.
  - AC-048-05: Logs contain no PII or signed URLs.
- TEST CASES:
  - TEST-048-01 — Pre: healthy test environment. Data: none. Steps: call health. Expected:
    200 with `db: ok`.
  - TEST-048-02 — Pre: stop the database. Data: none. Steps: call health. Expected: 503.
  - TEST-048-03 — Pre: old and new rows and objects. Data: none. Steps: run cleanup twice.
    Expected: only old, unreferenced items removed and the second run is safe.
  - TEST-048-04 — Pre: no secret. Data: none. Steps: call cron. Expected: 401.
- TEST TYPE: Integration.
- VERIFICATION:
  1. Run the health and cleanup tests.
  2. Trigger a log and inspect the JSON shape.
  3. Record the results.
- DEFINITION OF DONE:
  - [ ] Health, cron and logging work.
  - [ ] No PII.
  - [ ] Runbooks exist.
  - [ ] Walkthrough entry appended.

### TASK-049 — CI, deployment and migration operations

- STATUS: In Progress | PRIORITY: High | MODULE: operations
- OBJECTIVE: Make every deployment reproducible: CI gates, migration job, Vercel
  configuration, preview isolation and rollback.
- BUSINESS VALUE: Releases must be safe and reversible.
- RELATED: REQ-030; FEAT-029; no screen; BR-039; all entities; API-022.
- DEPENDENCIES: TASK-003, TASK-046, TASK-048.
- PRECONDITIONS: CI and the test environment work.
- SCOPE: Complete the CI workflow, migration job, Vercel project settings, environment
  separation, smoke test and rollback runbook.
- STEPS:
  1. Complete CI: lint, typecheck, unit, integration, build, E2E, migration check and
     audit.
  2. Add a migration job that runs `drizzle-kit migrate` with `DIRECT_URL` before
     promotion.
  3. Configure the Vercel project with root directory `web` and the approved environment
     variables.
  4. Ensure preview deployments use an isolated Supabase project and synthetic data.
  5. Add a post-deploy health and smoke check.
  6. Document rollback and the migration recovery procedure.
  7. Verify the repository contains no secret or real fixture.
- FILES: Proposed: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`,
  `web/vercel.json`, `web/docs/deployment.md`, `web/.env.example`.
- DATA & INTEGRATION: GitHub Actions, Vercel, Supabase staging and production.
- RULES: AGENTS.md database and security rules.
- UI/UX: none.
- ERRORS: a failed migration stops promotion; the previous deployment stays live.
- SECURITY: separate credentials per environment; no production data in preview.
- ACCEPTANCE CRITERIA:
  - AC-049-01: A pull request runs all required checks.
  - AC-049-02: Migrations run before the app is promoted.
  - AC-049-03: Preview uses an isolated project.
  - AC-049-04: A post-deploy health check passes.
  - AC-049-05: No secret is committed.
- TEST CASES:
  - TEST-049-01 — Pre: a pull request. Data: a code change. Steps: run CI. Expected: all
    jobs pass.
  - TEST-049-02 — Pre: a pending migration. Data: none. Steps: run the deploy job.
    Expected: the migration applies before promotion.
  - TEST-049-03 — Pre: a preview deployment. Data: none. Steps: inspect config. Expected:
    the preview database, not production.
  - TEST-049-04 — Pre: a deployed build. Data: none. Steps: call health. Expected: 200.
- TEST TYPE: CI and static validation.
- VERIFICATION:
  1. Run the workflow on a branch.
  2. Inspect the deploy logs and environment separation.
  3. Record the results.
- DEFINITION OF DONE:
  - [ ] CI gates are complete.
  - [ ] Migration-before-deploy works.
  - [ ] Preview isolation is proven.
  - [ ] Walkthrough entry appended.

### TASK-050 — Final regression and documentation synchronisation

- STATUS: In Progress | PRIORITY: Critical | MODULE: quality
- OBJECTIVE: Re-verify every task against its acceptance criteria and the full regression
  plan, then synchronise the documents.
- BUSINESS VALUE: The project is not done until the whole system is verified together.
- RELATED: all requirements, features, screens, flows, rules, entities and APIs.
- DEPENDENCIES: every Phase 1 task is `Done`. TASK-032 was outside the Phase 1 release and
  has its own Phase 2 verification.
- PRECONDITIONS: All Phase 1 tasks are complete and the test environment is stable.
- SCOPE: Run the final regression in section 10, re-check every acceptance criterion,
  confirm traceability, update task statuses and append the final walkthrough entry.
- STEPS:
  1. Run lint, typecheck, unit, integration, E2E and build from a clean checkout.
  2. Re-check every task's acceptance criteria and record the evidence.
  3. Re-run the critical flows for admin, staff and the blocked student flag.
  4. Confirm no regression in adjacent suites.
  5. Verify the roadmap and task statuses in this document.
  6. Update the change log for any deviation discovered during implementation.
  7. Append the final walkthrough entry with real command output.
- FILES: Existing: `AGENTS.md`, this document, `walkthrough.md`; Proposed: none unless a
  defect requires a code or test change.
- DATA & INTEGRATION: full test environment.
- RULES: all.
- UI/UX: verify every screen state at desktop and mobile.
- ERRORS: any failing criterion keeps the task `In Progress` and is recorded.
- SECURITY: re-run authorization and upload tests; confirm headers and CSP.
- ACCEPTANCE CRITERIA:
  - AC-050-01: All six mandatory commands pass.
  - AC-050-02: Every Phase 1 acceptance criterion has recorded evidence.
  - AC-050-03: No test is skipped or deleted.
  - AC-050-04: Traceability has no gap for Phase 1.
  - AC-050-05: The walkthrough is complete and truthful.
- TEST CASES:
  - TEST-050-01 — Pre: clean checkout. Data: none. Steps: install and run all commands.
    Expected: all pass.
  - TEST-050-02 — Pre: full suite. Data: none. Steps: run E2E three times. Expected:
    deterministic results.
  - TEST-050-03 — Pre: completed tasks. Data: none. Steps: audit the traceability matrix.
    Expected: every Phase 1 requirement maps to a Done task and passing tests.
  - TEST-050-04 — Pre: final build. Data: none. Steps: verify headers and health. Expected:
    the documented values.
- TEST TYPE: Full regression.
- VERIFICATION:
  1. Run `npm run lint`, `typecheck`, `test:unit`, `test:integration`, `test:e2e`,
     `build`.
  2. Record actual counts and timings.
  3. Update the task statuses and append the walkthrough.
- DEFINITION OF DONE:
  - [ ] All mandatory commands pass.
  - [ ] All Phase 1 acceptance criteria are verified.
  - [ ] Documentation matches the implementation.
  - [ ] Final walkthrough entry appended.

### TASK-051 — Student self-submission (Phase 2B)

- STATUS: Done (approved 2026-11-10; verified locally) | PRIORITY: High | MODULE: student
  portal, attempts, slips, settings
- APPROVAL: Approved by the product owner on 2026-11-10 (DC-012). BLK-01 continues to
  apply to correction only and does not block this task.
- OBJECTIVE: Let a student submit one own exam attempt with an official Result Slip,
  gated by a server-side feature flag, recorded as Awaiting verification and approved by
  staff or an administrator at the existing queue.
- BUSINESS VALUE: Removes manual transcription while keeping the official evidence and the
  verification decision with the training office.
- RELATED: REQ-046, REQ-003, REQ-004, REQ-005, REQ-015; FEAT-030; SCR-021; FORM-011;
  FLOW-022; WF-016; BR-009 to BR-015, BR-049, BR-059, BR-060; API-006, API-007, API-027.
- DEPENDENCIES: TASK-003 to TASK-029 (attempts, slips, verification, audit), TASK-032
  Phase 2A.
- PRECONDITIONS: A student account linked to an active student record; student sign-in
  enabled; `feature.student_submission` enabled by an administrator.
- SCOPE: student submission page and form; own-context load; student action; ownership in
  the service; upload-route gate; two admin switches (sign-in and self-submission); student
  navigation and progress entry point; tests and documentation. Correction/resubmission
  remains out of scope.
- STEPS:
  1. Add `feature.student_submission` with an env default and an audited admin switch.
  2. Add the own-submission service that derives the student from the session and reuses
     the create-attempt transaction and slip validation.
  3. Add the student action, schema and upload-route gate.
  4. Add SCR-021 and the student variant of the result form.
  5. Add the nav item, progress button and success banner.
  6. Verify ownership, flag-off, duplicate, audit and verification behaviour; record it.
- ACCEPTANCE CRITERIA:
  - AC-051-01: A student submits only their own attempt; a forged student number has no effect.
  - AC-051-02: The record is Awaiting verification and progress is unchanged until approval.
  - AC-051-03: The flag off renders the not-found screen and blocks the action and upload
      URL.
  - AC-051-04: A duplicate attempt number, future date or missing slip is rejected inline.
  - AC-051-05: The audit row records the student actor and the attempt.
  - AC-051-06: Staff and administrators verify the record at the existing queue with no
    change to their workflow.
- TEST CASES:
  - TEST-051-01 — Pre: flag on, linked active student. Steps: submit a valid attempt with a
    PNG slip. Expected: awaiting record, audit, progress unchanged.
  - TEST-051-02 — Pre: flag off. Steps: open the page, call the action, request an upload
    URL. Expected: 404/403 and no row or object.
  - TEST-051-03 — Pre: student B linked elsewhere. Steps: tamper the form with student A's
    number. Expected: the attempt is still owned by student B.
  - TEST-051-04 — Pre: existing attempt number. Steps: submit the same combination.
    Expected: field conflict and no duplicate row.
- TEST TYPE: Unit, integration, E2E, static.
- VERIFICATION: Run lint, typecheck, unit, integration, E2E and build; record real output in
  `walkthrough.md`.
- DEFINITION OF DONE:
  - [x] Ownership is enforced in the service and tested.
  - [x] Flag off blocks the page, action and upload.
  - [x] Audit and verification-queue integration verified.
  - [x] All mandatory commands pass.
  - [x] Blueprint, change log and walkthrough updated.

---

### TASK-052 — Soft-delete and restore submissions

- STATUS: Done | PRIORITY: High | MODULE: attempts
- DEPENDENCIES: TASK-008, TASK-014, TASK-027, TASK-031, TASK-032.
- RELATED: REQ-047, BR-031, BR-062, SCR-008, SCR-023, ACT-041, ACT-042, API-028, API-029.
- SCOPE: Admin-only delete confirmation and reason, deleted submissions listing and restoration, audit and exclusion from operational reads and calculations.
- ACCEPTANCE: AC-052-01 Admin-only delete and restore with validation, optimistic concurrency and transactional audit; AC-052-02 deleted submissions are excluded from normal lists, calculations, and exports; AC-052-03 private slips and revisions are retained and visible to admins; AC-052-04 restoration returns the original state or reports an identity conflict without mutating data.
- TESTS: TEST-052-01 role, validation, version and audit; TEST-052-02 active query/statistics/report exclusion; TEST-052-03 retained evidence and restore, including an occupied attempt number; TEST-052-04 browser confirmation and restore.
- VERIFICATION: AC-052-01 through AC-052-04 passed in integration and Playwright, recorded in `walkthrough.md`. Migration applied only to the dedicated test database.

## 8. TESTING STRATEGY

### 8.1 Levels and scope

| Level | Tool | Scope | Must not do |
| --- | --- | --- | --- |
| Unit | Vitest | Dates, window, progress, status, CSV, schemas, policy, upload keys | Touch the network, database or filesystem |
| Integration | Vitest + PostgreSQL | Actions, transactions, constraints, audit, storage adapter, ownership | Mock the database or storage |
| E2E | Playwright | Real browser, real server, real database, real storage | Mock server responses |
| Static | `tsc --noEmit`, ESLint, Next build | Types, lint, production build | Skip or disable checks |

### 8.2 Task-level testing workflow

After implementing a task, the agent must:

1. Re-read the task's acceptance criteria and test cases.
2. Run the narrowest relevant tests first, then the wider suite.
3. Check error and edge cases listed in the task.
4. Check for regressions in adjacent suites.
5. Fix defects caused by the change.
6. Re-run until green.
7. Record the actual command output in `walkthrough.md`.
8. Update the task status only when every criterion passes.
9. Never mark a task `Done` with an unrun or skipped required test.

### 8.3 Test type selection

| Change | Required tests |
| --- | --- |
| Pure calculation | Unit, including boundaries and worked examples |
| Schema or constraint | Integration against a real database |
| Server action | Integration for success, validation, authorization and conflict |
| Screen with interaction | Playwright for the happy path and the primary failure |
| Reporting or CSV | Unit for formatting plus integration for the route and audit |
| Security control | Integration and Playwright for denial paths |
| Configuration | Static validation and a smoke check |

### 8.4 Unit test inventory

| Area | Cases |
| --- | --- |
| Dates | Bangkok today, date-only parsing, formatting, month ends, leap years |
| Window | Five worked examples, 0/1/90/91-day boundaries, provisional, MER |
| Progress | Verified-only counting, distinct subjects, removed categories, rounding |
| CSV | BOM, CRLF, quoting, embedded quotes, formula prefixes, Unicode |
| Schemas | Every field boundary, FormData arrays, sort fallback, page caps |
| Policy | Role x resource x operation matrix, ownership, last-admin invariant |
| Upload key | Signature, actor binding, expiry, tamper detection |

Targets (proposed): 100% branch coverage for window and progress; at least 95% for CSV,
policy and upload key; at least 85% overall for `modules/` and `lib/`.

### 8.5 Integration test inventory

- Student create/update/archive/restore, uniqueness and audit atomicity.
- Attempt create with slip, identity conflict, transaction compensation.
- Approve, return, reopen and resubmit, including stale versions and invalid transitions.
- Audit trigger rejects update and delete.
- Notification creation and owner-only read.
- Account creation, role change, deactivation, reset and last-admin invariants.
- Storage inspection, magic bytes, size limits and signed download authorization.
- CSV route headers, filtering, row parity and export audit.
- Health and cleanup endpoints, including idempotency.

Integration tests run against a dedicated test database and bucket. Each test is wrapped
in a transaction that rolls back, or the harness truncates between tests. Storage objects
are namespaced per run and removed in teardown.

### 8.6 E2E test inventory

The E2E suite covers the critical flows in section 9.3. It does not duplicate every unit
or integration case; it proves the real browser, session, database and storage integrate.

### 8.7 Determinism and isolation

- No test depends on the wall clock; `today` is injected in unit tests and the E2E seed
  uses relative dates computed from the Bangkok today.
- Student numbers include a run-unique suffix.
- Tests never assume ordering unless the contract specifies it.
- E2E runs serially per project when sharing a database, or uses isolated data per test.
- Failed tests must not leave a lock or a partial record; the harness cleans up.
- A flaky test is investigated and fixed; it is never retried indefinitely or skipped.

### 8.8 Manual verification

Some qualities are verified manually and recorded in the walkthrough:

- Keyboard-only operation of every dialog and table.
- Screen reader announcements for form errors and status changes.
- Contrast of the token pairs in 6.9.2.
- 200% zoom and 320 px reflow.
- Reduced motion.
- PDF and image slip rendering in Chromium.
- Spreadsheet opening of the exported CSV.

### 8.9 Bug fixes

Every bug fix adds a regression test that fails before the fix and passes after it. The
test ID is recorded in the walkthrough. If a test itself is wrong, it is corrected with a
recorded reason, never deleted to make the suite green.

---

## 9. PLAYWRIGHT TEST PLAN

### 9.1 Environment

- Application: local `next start` on port 3000, or a Vercel preview with an isolated
  project.
- Database: dedicated test PostgreSQL, migrated and seeded by the harness.
- Storage: dedicated test bucket with a per-run prefix.
- Auth: real Auth.js credentials; no session mocking.
- Browser: Chromium desktop and a mobile emulation project. Firefox and WebKit are added
  only if a supported-browser requirement is approved.
- Test data: synthetic only, generated per run; no real student data and no production
  secrets.

### 9.2 Configuration sketch

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30_000,
  expect: { timeout: 7_500 },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    locale: "en-GB",
    timezoneId: "Asia/Bangkok",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium-desktop",
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/staff.json" },
      dependencies: ["setup"],
    },
    {
      name: "mobile-chrome",
      testMatch: /(responsive|negative)\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    command: "npm run start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

Admin-only specs call `test.use({ storageState: "e2e/.auth/admin.json" })`. The setup
project signs in through the UI once per role.

### 9.3 Suites and coverage

| Spec | Tests | Coverage |
| --- | --- | --- |
| `auth.spec.ts` | TEST-PW-001, 002, 003, 006, 007, 008 | Sign-in, throttle, disabled, sign-out, forced change |
| `authorization.spec.ts` | TEST-PW-004, 005 | Staff 403 and anonymous redirect |
| `students.spec.ts` | TEST-PW-010, 011, 012 | Create, duplicate, edit/archive/restore |
| `results.spec.ts` | TEST-PW-013 to 018 | Submit with slip, duplicate, invalid file, grid, records, no type |
| `verification.spec.ts` | TEST-PW-030 to 033, 035 to 037 | Checks, approve, return, reopen, concurrency, staff denial |
| `correction.spec.ts` | TEST-PW-034 | Correction, revision, previous slip |
| `reporting.spec.ts` | TEST-PW-050, 051, 052, 057 | Month filter, CSV, compliance, export state |
| `responsive.spec.ts` | TEST-PW-053, 054, 055, 058 | Mobile nav, grid, overflow, reduced motion |
| `negative.spec.ts` | TEST-PW-056 | Invalid login, 403, 404 |

Total planned browser tests: 34. The desktop project runs every spec; the mobile project runs only `responsive.spec.ts` and `negative.spec.ts`.

### 9.4 Critical user flows

1. Administrator signs in, creates a student and sees the profile.
2. Staff signs in, submits a result with a PDF and sees it in the queue.
3. Staff reviews the slip, ticks all checks and approves.
4. Staff returns a result with a reason and the student notice is created.
5. Staff corrects the returned record, and the revision keeps the old slip.
6. Administrator reopens a verified record.
7. Staff finds a student and reads progress, the timeline and the grid.
8. Staff filters records and opens an attempt.
9. Staff applies a month filter and downloads the CSV.
10. Staff reviews compliance and downloads the filtered list.
11. Administrator creates an account and the new user is forced to change the password.
12. A deactivated user loses access on the next request.
13. Mobile: navigation, queue, student card, attempt grid and dialog.
14. Negative: invalid login, staff on an admin route, unknown URL.

### 9.5 Negative testing

- Required fields empty on every form.
- Invalid email, future exam date, score outside range, attempt zero.
- Duplicate student number, email and attempt identity.
- Invalid file type, oversize file, expired upload key.
- Approve without checks, return without a reason.
- Concurrent decisions on one version.
- Staff calling an admin action directly.
- Deactivated account with a valid cookie.
- Unknown route and out-of-scope id.
- Export with an invalid month.

### 9.6 Responsive matrix

| Screen | Desktop 1440 x 900 | Tablet 834 x 1112 | Mobile 390 x 844 |
| --- | --- | --- | --- |
| Sign in | Required | Required | Required |
| Dashboard | Required | Required | Required |
| Students | Required | Required | Required |
| Student profile | Required | Required | Required |
| Submit result | Required | Required | Required |
| Verification queue | Required | Required | Required |
| Verification detail | Required | Required | Required |
| Records | Required | Required | Required |
| Reports | Required | Required | Required |
| Account management | Required | Required | Required |

At minimum, every test in `responsive.spec.ts` runs at 390 px; a tablet project is added
if the layout regresses at that width.

### 9.7 Accessibility checks

- Every E2E flow is executed with keyboard navigation for the primary action.
- Focus visibility is asserted after opening a dialog and after a validation failure.
- Error messages are associated with fields and announced.
- The mobile navigation returns focus to the trigger.
- An optional `@axe-core/playwright` scan is proposed but not required for Phase 1; any
  added scan must not fail on known Radix internals without a documented review.

### 9.8 Artefacts and reporting

- HTML report per run; retained 14 days in CI.
- Trace, screenshot and video on the first retry or failure.
- The report never contains credentials, tokens or signed URLs.
- The CI job publishes the report as an artefact and fails on any failed test.

### 9.9 Playwright rules

- No `waitForTimeout` for synchronisation; use web-first assertions.
- No CSS selector tied to a generated class; use roles, labels and test ids for unstable
  elements.
- No test depends on another test's state.
- A test that cannot run is reported as blocked, not skipped silently.
- A failing test is never deleted to make the suite pass.

---

## 10. FINAL REGRESSION TEST PLAN

### 10.1 Preconditions

- Every Phase 1 task is `Done`; TASK-032 is verified separately for Phase 2.
- The test database and storage are isolated from production.
- A clean checkout installs with a frozen lockfile.
- The test data set includes at least two months, multiple categories, overdue and
  completed students, returned and verified records, and an archived student.

### 10.2 Mandatory commands

Run from `web/` in this order:

```sh
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

A failure in any command blocks the release. Old results are never reused.

### 10.3 Task verification checklist

| Phase | Tasks | Verification |
| --- | --- | --- |
| Foundation | TASK-001 to TASK-016 | Each task's acceptance criteria re-checked; unit and integration suites green |
| Students | TASK-017 to TASK-021 | List, profile, grid, create, edit, archive and restore re-tested |
| Results | TASK-022 to TASK-025 | Upload, create, page and records re-tested |
| Verification | TASK-026 to TASK-030 | Queue, detail, approve, return and reopen re-tested |
| Corrections | TASK-031, TASK-032 | Staff and student correction must pass their respective regression tests |
| Reporting | TASK-033 to TASK-036 | Inbox, dashboard, CSV and compliance re-tested |
| Administration | TASK-037 to TASK-040 | Accounts, audit, catalogue, links and profile re-tested |
| Quality and operations | TASK-041 to TASK-049 | Error states, E2E suites, performance, health and deployment re-tested |
| Closure | TASK-050 | This plan executed and recorded |

### 10.4 Critical flow re-run

1. Sign in as administrator; create a student with two exam types.
2. Submit an ATPL(A) attempt with a PDF slip.
3. Verify the slip and approve; confirm progress increases by one subject.
4. Submit a second attempt that will be returned; confirm the notice.
5. Correct and resubmit; confirm the revision and the previous slip.
6. Reopen the verified record as administrator; confirm the queue.
7. Export the month; open the CSV and confirm rows, BOM, quoting and no formula execution.
8. Review compliance; confirm overdue and due-30 classification.
9. Deactivate a staff account; confirm the next request is denied.
10. Repeat the critical path at 390 px.

### 10.5 Authorization regression

- Anonymous access to every protected route redirects.
- Staff receives 403 on accounts, audit, create student, archive, restore and reopen.
- A deactivated account loses access on the next request.
- A student (fixture, flag off) cannot reach `/my/*` or any staff route.
- A direct action call without the role returns a typed denial.
- Feature flags are read server-side only.

### 10.6 Data integrity regression

- The attempt identity unique constraint holds under a concurrent duplicate submit.
- The current-slip partial unique index holds after a replacement.
- The audit trigger rejects update and delete.
- A failed transaction leaves no orphan attempt or slip row.
- Archived students remain readable and excluded from active counts.
- No hard-delete path exists in the UI or the repository.

### 10.7 Security regression

- CSP, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` and
  `X-Robots-Tag` are present on responses.
- No secret appears in the client bundle.
- A slip is reachable only through an authorized signed URL with a 60-second TTL.
- A signed URL is absent from logs and HTML text.
- CSV formula neutralisation is present.
- Login throttling is active.
- No PII in logs.
- Error pages do not reveal internals.

### 10.8 Accessibility regression

- Keyboard-only completion of sign-in, create student, submit result, verify, return and
  export.
- Visible focus in all dialogs and forms.
- Error summary and inline errors announced.
- Table captions and sort state.
- Mobile navigation focus return.
- 200% zoom and 320 px reflow.
- Reduced motion.

### 10.9 Exit criteria

- All mandatory commands pass from a clean checkout.
- All Phase 1 acceptance criteria have recorded evidence.
- The E2E suite passes in desktop and mobile projects with no skipped tests.
- No unresolved blocker affects Phase 1.
- `walkthrough.md` contains a truthful final entry.
- Task statuses are updated and the change log records any deviation.
- TASK-032 is verified separately for Phase 2.

---

## 11. REQUIREMENT TRACEABILITY MATRIX

Every requirement maps to features, flows, screens, entities, APIs and tasks. Tests are
the task-level `TEST-` cases plus the E2E `TEST-PW-` cases where a browser flow exists.
Blocked requirements are marked and have no Phase 1 implementation task.

| Requirement | Features | Flows | Screens | Entities | APIs | Tasks | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | FEAT-004, 005, 006 | FLOW-003, 004, 005, 011 | SCR-003, 004, 005 | ENT-002, 006 | API-003, 004, 005, 024 | TASK-017, 018, 020, 021 | TEST-020-01, TEST-PW-010 |
| REQ-002 | FEAT-007 | FLOW-019 | SCR-011 | ENT-004, 005 | none | TASK-006, 040 | TEST-006-01 |
| REQ-003 | FEAT-008, 009, 010 | FLOW-006 | SCR-006 | ENT-007, 008 | API-006, 007 | TASK-022, 023, 024 | TEST-023-01, TEST-PW-013 |
| REQ-004 | FEAT-011, 012, 013 | FLOW-007, 008 | SCR-007, 008 | ENT-007 | API-009, 010 | TASK-026, 027, 028, 029 | TEST-028-02, TEST-PW-030 |
| REQ-005 | FEAT-009, 015 | FLOW-006, 009 | SCR-006, 008 | ENT-008 | API-007, 019 | TASK-014, 022, 027, 031 | TEST-014-01, TEST-PW-034 |
| REQ-006 | FEAT-014, 015 | FLOW-009, 010 | SCR-008, 018 | ENT-007, 008, 009 | API-012 | TASK-031, 032 | TEST-031-01 |
| REQ-007 | FEAT-016 | FLOW-011 | SCR-005 | ENT-005, 007 | none | TASK-015, 019 | TEST-015-04 |
| REQ-008 | FEAT-017 | FLOW-011, 014 | SCR-005, 010 | ENT-007 | none | TASK-015, 019, 036 | TEST-015-01 |
| REQ-009 | FEAT-018 | FLOW-011 | SCR-005 | ENT-007 | none | TASK-019 | TEST-019-01 |
| REQ-010 | FEAT-019 | FLOW-011, 013 | SCR-002 | ENT-007 | API-020 | TASK-034 | TEST-034-01 |
| REQ-011 | FEAT-020 | FLOW-013 | SCR-002, 010 | ENT-002, 007 | API-020 | TASK-035 | TEST-035-01, TEST-PW-051 |
| REQ-012 | FEAT-011, 022 | FLOW-007 | SCR-007 | ENT-007, 010 | none | TASK-026, 012, 039 | TEST-026-01 |
| REQ-013 | FEAT-024 | FLOW-019 | SCR-012 | none | none | TASK-040 | TEST-040-02 |
| REQ-014 | FEAT-001, 002 | FLOW-001, 018 | SCR-001, 019 | ENT-001 | API-001 | TASK-007, 008, 043 | TEST-008-02, TEST-PW-004 |
| REQ-015 | FEAT-010 | FLOW-006 | SCR-006 | ENT-007 | API-006 | TASK-023 | TEST-023-02, TEST-PW-014 |
| REQ-016 | FEAT-023 | FLOW-008, 020 | SCR-013 | ENT-011 | API-010, 018 | TASK-029, 033 | TEST-029-02, TEST-033-01 |
| REQ-017 | FEAT-006 | FLOW-011 | SCR-005 | ENT-002 | API-004 | TASK-018, 021 | TEST-018-01 |
| REQ-018 | FEAT-001, 026 | FLOW-001, 017 | SCR-001, 016 | ENT-001 | API-001, 017 | TASK-007, 040 | TEST-007-01, TEST-PW-001 |
| REQ-019 | FEAT-002 | FLOW-018 | SCR-019 | ENT-001 | API-001 | TASK-008 | TEST-008-01, TEST-PW-005 |
| REQ-020 | FEAT-022 | all mutations | SCR-015 | ENT-010 | none | TASK-012, 039 | TEST-012-01 |
| REQ-021 | FEAT-005, 025 | FLOW-011, 012 | SCR-003, 009 | ENT-002, 007 | none | TASK-017, 025 | TEST-017-01, TEST-025-01 |
| REQ-022 | FEAT-021 | FLOW-014 | SCR-010 | ENT-002, 007 | API-021 | TASK-036 | TEST-036-01, TEST-PW-052 |
| REQ-023 | FEAT-011 | FLOW-007, 014 | SCR-007 | ENT-007 | none | TASK-026, 034 | TEST-026-04 |
| REQ-024 | FEAT-003 | FLOW-015, 016 | SCR-014 | ENT-001 | API-013 to 016 | TASK-037, 038 | TEST-037-03, TEST-038-02 |
| REQ-025 | FEAT-012 | FLOW-007 | SCR-008 | ENT-007 | API-009, 010 | TASK-028, 029 | TEST-028-03, TEST-PW-036 |
| REQ-026 | FEAT-020, 021, 022 | FLOW-013, 014 | SCR-010, 015 | ENT-010 | API-020, 021 | TASK-035, 036, 039 | TEST-035-05 |
| REQ-027 | FEAT-009 | FLOW-006, 007 | SCR-006, 008 | ENT-008 | API-019 | TASK-014, 027 | TEST-014-03 |
| REQ-028 | FEAT-016, 017 | FLOW-011 | SCR-005 | ENT-007 | none | TASK-015 | TEST-015-01 |
| REQ-029 | FEAT-004 | FLOW-005 | SCR-005 | ENT-002 | API-005, 024 | TASK-021 | TEST-021-03, TEST-PW-012 |
| REQ-030 | FEAT-029 | none | SCR-019, 020 | ENT-010 | API-022, 025 | TASK-048 | TEST-048-01 |
| REQ-031 | FEAT-025 | FLOW-012 | SCR-009 | ENT-007 | none | TASK-025 | TEST-025-01 |
| REQ-032 | FEAT-028 | FLOW-021 | SCR-008 | ENT-007, 009 | API-011 | TASK-030 | TEST-030-02, TEST-PW-035 |
| REQ-033 | FEAT-023 | FLOW-020 | SCR-013 | ENT-011 | API-018 | TASK-033 | TEST-033-01 |
| REQ-034 | FEAT-026 | FLOW-017 | SCR-016 | ENT-001 | API-017 | TASK-040 | TEST-040-03, TEST-PW-008 |
| REQ-035 | FEAT-007 | FLOW-019 | SCR-011 | ENT-012 | none | TASK-006, 040 | TEST-006-03 |
| REQ-036 | FEAT-019, 021 | FLOW-014 | SCR-002, 010 | ENT-007 | API-021 | TASK-034, 036 | TEST-034-02 |
| REQ-037 | FEAT-014 | FLOW-009 | SCR-008 | ENT-007 | API-012 | TASK-031 | TEST-031-01 |
| REQ-038 | FEAT-001 | all | all | none | none | TASK-010 | Manual copy review |
| REQ-039 | FEAT-003 | FLOW-015 | SCR-014 | ENT-001 | API-013 | TASK-037 | TEST-037-02 |
| REQ-040 | FEAT-008 | FLOW-006 | SCR-006 | ENT-007 | API-006 | TASK-024 | TEST-024-02 |
| REQ-041 | none (single tenant) | none | none | none | none | TASK-003, 049 | Deployment review |
| REQ-042 | FEAT-027 | FLOW-010, FLOW-022 | SCR-017, 018, 021 | ENT-002, 007 | API-006, 007, 012, 019, 026, 027 | TASK-032, TASK-051 | DC-006, DC-012, DC-018 |
| REQ-043 | FEAT-023 | FLOW-020 | SCR-013 | ENT-011 | none | none (Blocked) | BLK-02 |
| REQ-044 | none | none | SCR-005, 010 notes | none | none | none (Blocked) | BLK-03 |
| REQ-045 | none | none | none | none | none | none (Blocked) | BLK-04 |
| REQ-046 | FEAT-030 | FLOW-022 | SCR-021 | ENT-007, 008 | API-006, 007, 027 | TASK-051 | TEST-051-01 to 04, TEST-PW-059 to 062 |

Coverage statement: every Confirmed, Derived, Proposed and Assumed requirement has at
least one task and at least one verification method. The three blocked requirements have
no Phase 1 task by design and remain explicitly blocked.

---

## 12. DESIGN CHANGE LOG

Every behavioural change is recorded here before implementation. The log is append-only.
The document version increases with each accepted change.

### DC-001 — Initial production baseline

| Field | Value |
| --- | --- |
| Date and time | 2026-11-07 00:00 (Asia/Bangkok) |
| Change ID | DC-001 |
| Changed section | Whole document |
| Previous design | Static trial at the repository root: browser `localStorage` records, IndexedDB slips, a role selector and optional Supabase sync |
| New design | Production Next.js application in `web/`, PostgreSQL and Drizzle, Auth.js credentials, private Supabase Storage, server-side authorization, audit trail, verification and correction workflows, reporting |
| Reason | The trial is not a production system: it has no real authorization, no shared data, no central evidence storage and no audit trail |
| Affected requirements | All, REQ-001 to REQ-045 |
| Affected screens | All, SCR-001 to SCR-020 |
| Affected APIs | All, API-001 to API-025 |
| Affected tasks | All, TASK-001 to TASK-050 |
| Approval status | Pending owner sign-off. This is a planning baseline, not an approved build order |

### DC-003 — Phase 1 implementation deviations recorded

| Field | Value |
| --- | --- |
| Date and time | 2026-11-09 13:50 (Asia/Bangkok) |
| Change ID | DC-003 |
| Changed section | 6.1, 6.14.4 (BR-035), 6.16.23, 6.16.26, 14.3 |
| Previous design | Planning baseline |
| New design | (1) Sign-in throttling checks the window before verification and records only failures, so successful sign-ins do not consume the IP budget. (2) Create-student and create-attempt forms return a typed result and perform an explicit client navigation; this avoids React revalidation remounts swallowing the success state. (3) Verification decisions reload the detail page with a server-rendered confirmation. (4) The Result Slip viewer is an authorised short-lived link action; an embedded PDF viewer is not used. (5) Development and integration tests use a local PostgreSQL 17 instance because the supplied Supabase secret is an API key, not a database password; Supabase Storage is verified against the real project. |
| Reason | Browser and production verification exposed the rate-limit accounting defect and a hydration/revalidation race; the storage credential limitation is operational. |
| Affected requirements | REQ-003, REQ-004, REQ-005, REQ-014, REQ-018, REQ-030 |
| Affected screens | SCR-001, SCR-004, SCR-006, SCR-008 |
| Affected APIs | API-001, API-002, API-018, API-022, API-025 |
| Affected tasks | TASK-007, TASK-013, TASK-020, TASK-023, TASK-028, TASK-048 |
| Approval status | Approved by the product owner instruction on 2026-11-09 to complete Phase 1 |

### DC-004 — Supabase runtime connection uses the session pooler

| Field | Value |
| --- | --- |
| Date and time | 2026-11-09 15:30 (Asia/Bangkok) |
| Change ID | DC-004 |
| Changed section | 6.15, 6.19.5, 6.20.5; AGENTS.md sections 7 and 8 |
| Previous design | Runtime uses the Supavisor transaction pooler on port 6543 with `prepare: false`; the pool is created per server instance. |
| New design | Runtime uses the Supavisor session pooler on port 5432 with `prepare: false` and a `globalThis` pool shared by every route bundle (`max` 5). Migrations use the same session pooler. The transaction pooler is no longer used. |
| Reason | After the Supabase database was provisioned, repeated dashboard navigation on port 6543 left pooled backends in `active/ClientRead`, and later queries failed with `57014 canceling statement due to statement timeout`; `/api/health` returned 503 and pages hung. The same workload on port 5432 completed 12/12 navigations in 164-350 ms with a stable health check. Separately, `src/lib/db` cached the pool only outside production, so each route chunk opened its own pool and the project connection limit was reached. |
| Affected requirements | REQ-001, REQ-045 |
| Affected screens | All authenticated screens (SCR-002 to SCR-020) |
| Affected APIs | API-001, API-022, API-025 and every Server Action |
| Affected tasks | TASK-003, TASK-049, TASK-050 |
| Approval status | Approved by the product owner instruction on 2026-11-09 to run the system against Supabase |

### DC-005 — Sign-in screen uses the approved photographic split layout

| Field | Value |
| --- | --- |
| Date and time | 2026-11-09 15:43 (Asia/Bangkok) |
| Change ID | DC-005 |
| Changed section | 6.9.1, 6.11 SCR-001; AGENTS.md section 6 |
| Previous design | Solid navy brand panel, white form surface, 400px form column, no photography and no gradients. |
| New design | SCR-001 uses a 46/54 split: an aircraft-wing sunset photograph under a navy vignette with a white curved ribbon and a 1px gold curve, the wordmark, the division line and three feature tiles on the left; a pale-blue surface with a 540px white card, logo, h1, notice banner, icon-bearing fields and a navy full-width button on the right. The card h1 is "Sign in to TIF Exam Tracker". The approved exceptions to the design restrictions are limited to SCR-001: photographic hero, vignette gradient, pale-blue panel gradient and a soft card shadow. |
| Reason | Product owner supplied a reference image and asked for the sign-in screen to match it. |
| Affected requirements | REQ-014, REQ-018, REQ-034, REQ-038 |
| Affected screens | SCR-001 |
| Affected APIs | API-001 |
| Affected tasks | TASK-007, TASK-043 |
| Approval status | Approved by the product owner instruction on 2026-11-09 with the supplied reference image |

### DC-006 — Read-only student portal and administrator switch

| Field | Value |
| --- | --- |
| Date and time | 2026-11-09 16:45 (Asia/Bangkok) |
| Change ID | DC-006 |
| Changed section | 6.1, 6.3.6 (REQ-042), 6.8.1, 6.8.2, 6.11 SCR-017, 6.13.1 (ACT-036), 6.16 (API-026), 6.16.29, 6.19.5, 6.20.5, 14.3; AGENTS.md sections 1 and 8 |
| Previous design | Student access was blocked. There was no administrator switch, no way to create a student login, and the designed student screens were unreachable. |
| New design | Phase 2A: (1) an administrator switch on SCR-014 stored in `system_settings.feature.student_portal` and audited through `POST /api/settings/student-portal` (API-026, 303 redirect); (2) one portal account per student, created from the student profile by an administrator with a temporary password, forced change at first sign-in, reset and deactivate/reactivate controls; (3) sign-in rejects student accounts while the switch is off with the specific message "Student sign-in is currently disabled." and existing student sessions become anonymous at the next request; (4) `/my/progress` (SCR-017) shows only the linked student's exam types, verified progress, deadlines, returned reasons and attempt history; (5) student navigation is My progress, Catalogue, Exam links, Notifications, and `/dashboard` is guarded to staff and administrators; (6) archiving a student deactivates the linked account. Correction/resubmission (SCR-018) remains blocked as Phase 2B. |
| Reason | Product owner instruction on 2026-11-09: add an administrator switch for student sign-in and show students their own progress. |
| Security review | Ownership is derived from `users.student_id` in the session, never from a URL parameter. Every page and action re-reads the account from the database. A student has no verification, export, student-list or audit permission. The switch is admin-only, CSRF-protected by a same-origin check and SameSite cookies, and audited. A disabled student session cannot render any student or staff page. |
| Affected requirements | REQ-042, REQ-014, REQ-018 |
| Affected screens | SCR-001, SCR-014, SCR-017 |
| Affected APIs | API-001, API-026; API-012 remains blocked |
| Affected tasks | TASK-007, TASK-032 |
| Approval status | Approved by the product owner instruction on 2026-11-09; the read-only scope and security review are recorded here |

### DC-007 — Student sign-in entry point on the exam links page

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 09:15 (Asia/Bangkok) |
| Change ID | DC-007 |
| Changed section | 6.11 SCR-001, SCR-012, 6.13.1 (ACT-037), 6.13.8 |
| Previous design | SCR-012 listed only the external ASPEQ and CAAT EMPIC portals. `/sign-in` redirected every authenticated visitor, so a staff member could not open the student login page. |
| New design | SCR-012 adds a staff/administrator-only "Student portal sign-in" card with "Open student sign-in" (`/sign-in?student=1`) and "Copy link" (absolute URL, ARIA live confirmation). Students do not see the card. `/sign-in?student=1` renders the student variant (h1 "Student sign-in", student support copy); a signed-in staff or administrator is not redirected and sees a notice with a sign-out action; a signed-in student is redirected to `/my/progress`; when the portal is disabled the card shows the disabled warning. |
| Reason | Product owner instruction on 2026-11-10: add a button on `/links` that opens the student login page. |
| Affected requirements | REQ-013, REQ-042 |
| Affected screens | SCR-001, SCR-012 |
| Affected APIs | None |
| Affected tasks | TASK-007, TASK-032 |
| Approval status | Approved by the product owner instruction on 2026-11-10 |

### DC-008 — Sidebar brand block shows the complete logo

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 09:35 (Asia/Bangkok) |
| Change ID | DC-008 |
| Changed section | 6.9.4 (layout system), 6.9.5 (CMP-001) |
| Previous design | The sidebar used a 28px mark-only tile cropped from the central emblem, so the "THAI INTER FLYING" wordmark was not shown and the tile was not legible. |
| New design | CMP-001 renders the complete `/brand/tif-logo.png` (1000×479) in a white card at the top of the sidebar, 192px wide at `quality=100`, followed by "TIF Exam Tracker" and "Training Standards Division". Nothing is cropped. CMP-007 reuses the same block in the mobile navigation sheet. |
| Reason | Product owner instruction on 2026-11-10: the logo must be sharp and shown in full, never cropped. |
| Affected requirements | None (visual identity only) |
| Affected screens | All authenticated screens through CMP-001 and CMP-007 |
| Affected APIs | None |
| Affected tasks | TASK-008 |
| Approval status | Approved by the product owner instruction on 2026-11-10 |

### DC-009 — Show/hide control on every password field

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 09:50 (Asia/Bangkok) |
| Change ID | DC-009 |
| Changed section | 6.9.5 (CMP-041), 6.9.6, 6.11 SCR-001, SCR-005, SCR-014, SCR-016 |
| Previous design | Password fields were masked inputs. Only the SCR-001 sign-in password had a show/hide control; account creation, password reset, the portal account dialogs and My profile had none. |
| New design | CMP-041 adds a password variant with an `Eye`/`EyeOff` button inside the field. The button has `aria-label` "Show password"/"Hide password", `aria-pressed` and `aria-controls`, is `type="button"` and never submits the form. The variant is used on SCR-001, SCR-005 (portal account create and reset), SCR-014 (create account and reset password) and SCR-016 (current, new and confirm password). Fields start masked and keep their `name` and `id`, so validation, labels and FormData are unchanged. |
| Reason | Product owner instruction on 2026-11-10: every password field in the application must let the user view the value with an icon. |
| Affected requirements | None (usability of existing password fields) |
| Affected screens | SCR-001, SCR-005, SCR-014, SCR-016 |
| Affected APIs | None |
| Affected tasks | TASK-007, TASK-012, TASK-032 |
| Approval status | Approved by the product owner instruction on 2026-11-10 |

### DC-010 — Generate a temporary password from the password field

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 10:00 (Asia/Bangkok) |
| Change ID | DC-010 |
| Changed section | 6.9.5 (CMP-041), 6.9.6, 6.11 SCR-005, SCR-014, 6.13.1 (ACT-038), 6.13.8 |
| Previous design | Administrators had to invent a temporary password and type it into the field and its confirmation by hand. |
| New design | Administrator-issued temporary password fields show a `Wand2` "Generate" action (ACT-038) beside the label. It creates a 16-character password with `crypto.getRandomValues`, always containing lower case, upper case, a digit and a symbol, and avoiding `0/O` and `1/l/I`. It fills the temporary and confirmation fields in the portal dialogs and the single temporary field in the account dialogs, then reveals the values so they can be copied before submitting. No value is logged or sent anywhere by the generator. |
| Reason | Product owner instruction on 2026-11-10: add a generate password button so an administrator does not spend time inventing one. |
| Affected requirements | None (usability of existing password fields) |
| Affected screens | SCR-005, SCR-014 |
| Affected APIs | None |
| Affected tasks | TASK-012, TASK-032 |
| Approval status | Approved by the product owner instruction on 2026-11-10 |

### DC-011 — Copy the issued temporary password after create or reset

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 10:28 (Asia/Bangkok) |
| Change ID | DC-011 |
| Changed section | 6.9.5 (CMP-076), 6.9.6, 6.11 SCR-005, SCR-014, 6.13.1 (ACT-039), 6.13.8 |
| Previous design | A successful create or reset closed the dialog immediately and refreshed the page, so the temporary password disappeared and the administrator had to remember it. |
| New design | On success the dialog stays open and replaces the form with CMP-076: a success heading, the temporary password in a monospace block, a Copy button (ACT-039) and a Done button. Copy writes the value to the clipboard, shows "Copied" for two seconds and announces it on an ARIA live region; a rejected clipboard write shows a manual-copy instruction. The value is captured client-side when the form is submitted and is never returned by the server. Closing the dialog discards it, and reopening starts on the form again. Applies to the portal create and reset dialogs and the account create and reset dialogs. |
| Reason | Product owner instruction on 2026-11-10: after the administrator creates an account, they must be able to copy the temporary password and give it to the student. |
| Affected requirements | None (usability of the existing account-issuance flow) |
| Affected screens | SCR-005, SCR-014 |
| Affected APIs | None |
| Affected tasks | TASK-012, TASK-032 |
| Approval status | Approved by the product owner instruction on 2026-11-10 |

### DC-012 — Phase 2B student self-submission

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 10:45 (Asia/Bangkok) |
| Change ID | DC-012 |
| Changed section | 6.1, 6.3.2 (REQ-046), 6.3.6 (REQ-042), 6.4.10 (FEAT-030), 6.5.2, 6.6 (WF-016), 6.7 (FLOW-022), 6.8.1, 6.8.2, 6.10 (SCR-021), 6.11 (SCR-021), 6.12 (FORM-011), 6.13.3 (ACT-040), 6.13.8, 6.14.2 (BR-059, BR-060), 6.14.4 (BR-049), 6.16.7 (API-006), 6.16.8 (API-007), 6.16.30 (API-027), 7 (TASK-051), 14.3 |
| Previous design | Students were read-only. There was no student submission screen, no student create-attempt permission, and the upload route was closed to students. Phase 2B covered correction of returned records only and was blocked by BLK-01. |
| New design | Phase 2B adds student self-submission (REQ-046, FEAT-030): a new SCR-021 at `/my/results/new` lets a linked student submit one attempt with exam type, subject, exam date, attempt number, result, optional score, optional note and a mandatory Result Slip. The record is always created as `Awaiting verification`; staff and administrators verify or return it at the unchanged queue. Ownership is derived only from `users.student_id` in the session, never from the form. A server-side flag `feature.student_submission` (env default false) gates the page, action and upload URL and is controlled by an audited administrator switch (API-027). The student nav gains "Submit my result" only when the flag is on, and `/my/progress` gains a submit button and success banner. Correction of returned records (SCR-018) remains blocked. The route table now records the student pages under the actual `(app)` layout. |
| Reason | Product owner instruction on 2026-11-10 approving Phase 2B student self-submission and requiring an audit trail, duplicate rules, ownership enforcement and a feature flag. |
| Affected requirements | REQ-046, REQ-042, REQ-003, REQ-004, REQ-005, REQ-015 |
| Affected screens | SCR-014, SCR-017, SCR-018, SCR-021 |
| Affected APIs | API-006, API-007, API-018, API-027 |
| Affected tasks | TASK-032, TASK-051 |
| Approval status | Approved by the product owner on 2026-11-10 |

### DC-013 — Separate staff and student sign-in pages

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 11:50 (Asia/Bangkok) |
| Change ID | DC-013 |
| Changed section | 6.1, 6.7 (FLOW-001, FLOW-023), 6.8.1, 6.8.3, 6.10 (SCR-022), 6.11 (SCR-001, SCR-022), 6.12 (FORM-001), 6.13.1 (ACT-001, ACT-002, ACT-037), 6.13.8, 6.14.4 (BR-061), 6.16.2 (API-001), 6.16.3 (API-002) |
| Previous design | One `/sign-in` page served staff, administrators and students. `?student=1` changed the heading and copy, but the same form accepted any role, and an anonymous `/my/*` request redirected to `/sign-in`. |
| New design | `/sign-in` is the staff and administrator page. A separate SCR-022 at `/student/sign-in` is the student page: a pale-blue surface with a centred white card, the logo, a gold rule, h1 "Student sign-in", the student form, a staff-page link, and notices for a signed-out/expired session, a disabled portal, or a signed-in staff/administrator (with sign-out, no form). The form sends a hidden `audience` of `staff` or `student`; the Auth.js authorize callback verifies the password, then rejects a role/audience mismatch with `wrong_portal_staff` or `wrong_portal_student` and creates no session. Anonymous `/my/*` requests redirect to `/student/sign-in?callbackUrl=...`; `requireStudent` does the same for a missing session; sign-out returns students to the student page and staff to the staff page. The legacy `/sign-in?student=1` redirects to the new page, and `/links` plus the `/sign-in` link point to `/student/sign-in`. |
| Reason | Product owner instruction on 2026-11-10: administrator/staff sign-in stays on one page and the student sign-in must be a separate page. |
| Affected requirements | REQ-014, REQ-018, REQ-042 |
| Affected screens | SCR-001, SCR-022 |
| Affected APIs | API-001, API-002, API-023 |
| Affected tasks | TASK-007, TASK-008, TASK-032 |
| Approval status | Approved by the product owner on 2026-11-10 |

### DC-014 — Nonce CSP requires request-time rendering for utility pages

| Field | Value |
| --- | --- |
| Date and time | 2026-11-10 12:20 (Asia/Bangkok) |
| Change ID | DC-014 |
| Changed section | 6.18.9 (Security headers and CSP) |
| Previous design | The CSP nonce is generated in middleware on every request. `/forbidden` and `/design` had no dynamic data source, so Next.js prerendered them at build time. The generated document kept build-time script tags without the request nonce, and `script-src 'strict-dynamic'` blocked every chunk on direct load. The page rendered but never hydrated. |
| New design | Both pages declare `export const dynamic = "force-dynamic"`, so Next.js renders them per request and stamps the middleware nonce onto the script tags. Every route in the application is now server-rendered on demand. |
| Reason | A direct load of `/forbidden` (403 screen) or `/design` (internal design gallery) produced 30-54 CSP violations and no hydration, which also meant no client-side navigation from the page. |
| Affected requirements | None (section 6.18.9 security architecture) |
| Affected screens | SCR-019 |
| Affected APIs | None |
| Affected tasks | TASK-050 |
| Approval status | Approved by the implementation agent on 2026-11-10 under the security rules in `AGENTS.md` section 8 |

### DC-015 — Remove staff link from student sign-in

- Date and time: 2026-12-17 10:09 (Asia/Bangkok)
- Changed section: 6.11, SCR-022
- Previous design: The student sign-in card linked to staff sign-in.
- New design: Omit the staff sign-in link from the student card. `/sign-in` remains the shared staff and administrator entry point.
- Reason: Keep the student sign-in screen focused on student access.
- Affected requirements: REQ-014, REQ-042
- Affected screens: SCR-022
- Affected APIs: None
- Affected tasks: TASK-032 (student portal)
- Approval status: Approved by the product owner on 2026-12-17

### DC-016 — Keep student account roles fixed

- Date and time: 2026-12-17 10:20 (Asia/Bangkok)
- Changed sections: SCR-014, ACT-018, API-014
- Previous design: The Role control and action could change a student account to Staff or Administrator.
- New design: Hide the Role control for Student rows and reject student targets server-side. Staff and Administrator role changes retain their existing rules.
- Reason: A student portal account must keep its student role and linked record.
- Affected requirements: REQ-019, REQ-024
- Affected screens: SCR-014
- Affected APIs: API-014
- Affected tasks: TASK-037, TASK-038
- Approval status: Approved by the product owner on 2026-12-17

### DC-017 — Complete staff corrections and label verification breadcrumbs

- Date and time: 2026-12-18 09:33 (Asia/Bangkok)
- Changed sections: SCR-008, FORM-006, API-012
- Previous implementation: The returned form changed only date, result, score and note, and the breadcrumb displayed the attempt UUID.
- New design: Complete the approved staff/admin form with exam category, subject, attempt number and optional replacement slip. Preserve the existing attempt, its revision and previous slip; show student number and attempt number in the breadcrumb without changing the URL.
- Reason: Staff must be able to correct returned submissions with a wrong subject or attachment and identify the record from the breadcrumb.
- Affected requirements: REQ-004, REQ-005, REQ-006, REQ-037
- Affected screens: SCR-008
- Affected APIs: API-012
- Affected tasks: TASK-027, TASK-031
- Approval status: Approved by the product owner on 2026-12-18. Student correction and deletion are out of scope.

### DC-018 — Student correction scope

- Date and time: 2026-12-18 13:34 (Asia/Bangkok)
- Changed sections: REQ-042, TASK-032, BLK-01, OQ-20
- Previous design: Staff and administrators could correct returned results. Student correction remained a proposed workflow.
- Requested design: A signed-in student may correct their own returned result, including changing its assigned Exam Type, Subject and Attempt Number or replacing its attachment. Resubmission returns the same record to verification and preserves its revision history.
- Reason: Students should be able to address the reviewer's requested corrections themselves.
- Affected requirements: REQ-042, REQ-006, REQ-037
- Affected screens: SCR-017, SCR-018
- Affected APIs: API-007, API-012, API-019
- Affected tasks: TASK-032
- Approval status: The requester explicitly confirmed the correction scope and existing student sign-in on 2026-12-18. No additional MFA is required for this workflow.
- Security design review: The correction page and action derive the owner from the authenticated session and scope the attempt query to that ID before reading details or processing a replacement. Reject archived and unlinked students, and protect mutations with the returned status and optimistic version. The signed upload request for correction must reference an owned returned attempt and finalization must validate the actor's quarantine path. Reuse authorized private slip downloads with ownership checks for revision files. Scope checks apply regardless of submitted form values.
- Route behaviour: The portal toggle uses the existing sign-in and session gate. An owned attempt whose status has changed displays an explanation and a link to My progress; the resubmit action rejects the transition.
- Rollout communication plan: Before enabling student correction, training staff brief students that the correction link appears under My progress on returned results, explain how to read the review note and resubmit, and direct sign-in or upload issues to the training office. Use the in-app return notification for the correction link.

### DC-019 — Soft-delete and restore exam submissions

- Date and time: 2026-12-18 13:59 (Asia/Bangkok)
- Changed sections: DD-08, BR-031, SCR-008, ENT-007, and the contracts below.
- Previous design: Attempts and evidence were retained and there was no submission delete action. OQ-19 proposed discussing hard deletion.
- New design: **REQ-047 / BR-062** administrators can soft-delete a submission in any verification status, including verified, and restore it. The attempt, slips, revisions and earlier audit events are retained. A deleted attempt is invisible to operational lists, student progress, attempt numbering, verification, statistics, reports and non-admin slip reads. Only active attempts occupy their identity key; restoration fails without a write if another active attempt uses that identity. Restore reinstates the original status and increments the version. Verification actions cannot change a deleted attempt.
- Screen specification: **SCR-008 / ACT-041** shows Delete submission only to admins and opens a Radix confirmation with a required reason and cancel action. **SCR-023 / ACT-042** is the admin-only `/deleted-submissions` list with exam details, original status, deleted by, Bangkok timestamp, reason, private attachment access, audit context and a Restore confirmation. The list is paginated and uses the existing table, empty, loading and error patterns. No automatic purge.
- Data and actions: **ENT-007** gains nullable deletion timestamp, actor and reason. **API-028** accepts attempt ID, expected version and trimmed reason (1–1000 characters). **API-029** accepts attempt ID and expected version. Both require admin, perform a conditional update and write `attempt.deleted` or `attempt.restored` in the same transaction. The audit entry records the old and new deletion state, version, actor and reason; signed URLs and attachment bytes are excluded. Restore clears the active deletion fields while the audit trail retains prior deletion details.
- Reason: Allow incorrect submissions to be removed from operations with an audit trail and recovery path.
- Affected requirements: REQ-003, REQ-004, REQ-005, REQ-007, REQ-029, REQ-047
- Affected screens: SCR-008, SCR-023, operational lists, progress, dashboard, reports and audit.
- Affected APIs: API-019, API-028, API-029, operational queries and reports.
- Affected tasks: TASK-052. Rollout requires a database backup before replacing the identity constraint and applying the generated migration to a shared environment.
- Approval status: Approved by the requester on 2026-12-18. This replaces the hard-delete request.

### DC-020 — Run Vercel Functions in Singapore

- Date and time: 2026-12-18 15:59 (Asia/Bangkok)
- Changed sections: 6.17.1 System architecture and TASK-049 Vercel configuration.
- Previous design: The application inherited the Vercel project default region. Production requests were executing in Washington, D.C. (`iad1`).
- New design: Set the Vercel Functions region to Singapore (`sin1`) in `web/vercel.json`, alongside Supabase (`ap-southeast-1`). Verify the function region, health, and authenticated Dashboard response times after deployment.
- Reason: Reduce cross-region round trips for requests that read PostgreSQL or access Storage.
- Affected requirements and screens: REQ-021, REQ-030, SCR-001, SCR-002.
- Affected APIs and tasks: API-022, TASK-049. The API contract is unchanged.
- Approval status: The requester approved the production rollout on 2026-12-18.

### DC-021 — Neon PostgreSQL

- 2026-12-22 11:42 (Asia/Bangkok). Owner approved changing database provider.
- Sections 6.15, 6.17, operations and TASK-003, TASK-049, TASK-053. REQ-030, API-022. No screen or API changes.
- Replace Supavisor runtime and migration connections with Neon pooled runtime and direct migrations in Singapore. Keep private Supabase Storage for existing slips pending separate storage configuration.

### Change template

```md
### DC-XXX — <short title>
- Date and time: YYYY-MM-DD HH:mm (Asia/Bangkok)
- Changed section: <section number and name>
- Previous design: <what it was>
- New design: <what it becomes>
- Reason: <why>
- Affected requirements: <IDs>
- Affected screens: <IDs>
- Affected APIs: <IDs>
- Affected tasks: <IDs>
- Approval status: <Pending | Approved by ... on ... | Rejected>
```

A change is not implemented until its entry exists and the affected sections are updated.
Changing a confirmed rule requires owner approval before the code change.

---

## 13. DOCUMENTATION QUALITY GATE

The following checks were performed against the written file, not against an intention.

| # | Check | Result | Evidence and notes |
| --- | --- | --- | --- |
| 1 | All user-supplied requirements are covered | Pass | 45 requirements: 17 confirmed, 13 derived, 6 proposed, 5 assumed, 4 blocked |
| 2 | Required features are not missing | Pass | 29 features across identity, students, catalogue, capture, verification, corrections, progress, reporting, governance and Phase 2 |
| 3 | Every role has a workflow | Pass | Administrator, Staff, Student (Phase 2) and System each have flows and permissions |
| 4 | Every workflow has entry and exit conditions | Pass | 15 workflows with actors, triggers, steps, failure and final state |
| 5 | Every screen has a detailed specification | Pass | 20 screens, each with identity, layout, components, data, states, responsive, accessibility and acceptance criteria |
| 6 | Every component has a purpose | Pass | 60 component IDs with variants, states and usage |
| 7 | Every button maps to an action | Pass | 35 actions, plus an action-to-screen coverage table |
| 8 | Every form has fields and validation | Pass | 10 forms with field IDs, rules, messages, mapping and submission behaviour |
| 9 | Every displayed data field has a source | Pass | Per-screen data tables and the entity field tables |
| 10 | Every API has a consumer and use case | Pass | 25 contracts, each with caller, authorization, input, output and errors |
| 11 | Every business rule has clear conditions | Pass | 58 rules, with formulas, worked examples and transition tables |
| 12 | The data model supports all requirements | Pass | 13 entities with keys, constraints, indexes, delete policy and retention |
| 13 | Permissions are consistent across sections | Pass | The matrix in 6.5 is referenced by rules, features, screens, actions and tests |
| 14 | Every requirement maps to a task | Pass with blocked exceptions | 43 requirements map to tasks; REQ-043, REQ-044 and REQ-045 are blocked by design and have no Phase 1 task |
| 15 | Every task has detailed steps | Pass | 50 tasks with scope, ordered steps, files, data and integration |
| 16 | Every task has dependencies | Pass | Declared per task; the dependency graph is acyclic |
| 17 | Every task has acceptance criteria | Pass | 240 task acceptance criteria, at least three per task |
| 18 | Every task has test cases | Pass | 185 task-level test cases, at least three per task |
| 19 | Critical flows have Playwright tests | Pass | 34 browser tests across nine specs, mapped to flows |
| 20 | Task dependencies are ordered correctly | Pass | Foundation, schema, auth, students, results, verification, corrections, reporting, admin, quality |
| 21 | No circular dependencies | Pass | Checked through the dependency list |
| 22 | Field, role, status and screen names are consistent | Pass | Stable IDs and a single vocabulary are used throughout |
| 23 | No contradictions between sections | Pass with noted limits | Retention, dark theme, email and the student portal are explicitly proposed or blocked, not presented as approved |
| 24 | Important assumptions are recorded | Pass | A-01 to A-12 and OQ-01 to OQ-18 |
| 25 | Another engineer can implement from this document | Pass | The blueprint includes contracts, rules, formulas, states, actions, tasks and tests; blocked items are explicit |

Known limitations of this baseline:

- The retention policy is proposed and not approved (OQ-10).
- The dark theme is designed but disabled; no toggle is in scope.
- Email delivery and the student portal are blocked.
- No production credentials, database, bucket or deployment exist yet.
- The document is a planning baseline and has not been owner-approved.

---

## 14. OPEN QUESTIONS, ASSUMPTIONS AND BLOCKERS

### 14.1 Open questions

| ID | Question | Impact if unresolved | Default used in this document | Needed by |
| --- | --- | --- | --- | --- |
| OQ-01 | Resolved: DC-006 approved student portal access; DC-018 approved student correction. | Resolved | The student portal toggle controls access. | Before TASK-032 |
| OQ-02 | Which email provider and sender identity will be used? | Email notices stay disabled | In-app only; email status `not_configured` | Before enabling email |
| OQ-03 | What is the MER completion-window rule? | MER cannot be classified for compliance | No deadline; "rule pending" | Before compliance release |
| OQ-04 | What are the retake limits, result validity and credit rules? | No automated enforcement; manual only | No cap; attempts 1-99; no validity calculation | Before any enforcement |
| OQ-05 | Must staff and admin emails be `@tif.ac.th`? | Account creation rule changes | Enforced for staff and admin | Before TASK-037 |
| OQ-06 | Is MFA required for administrators or all staff? | Higher residual risk | Not implemented | Before wider rollout |
| OQ-07 | May staff edit student records or only administrators? | Permission matrix changes | Admin only, matching the trial | Before TASK-021 |
| OQ-08 | What is the exact student number format and source? | Validation and import mapping | 1-40 characters, unique, immutable | Before TASK-020 |
| OQ-09 | Is there an approved ASPEQ or CAAT import/API? | Manual entry remains | Manual entry only | Before import work |
| OQ-10 | What retention applies to slips, audit and notifications? | Cannot prune; storage grows | Audit 3 years, notifications 2 years, slips life of record (proposed) | Before production launch |
| OQ-11 | Is administrator reopen of a verified result approved? | Mistakes need a database change | Included as a proposed action, pending approval | Before TASK-030 |
| OQ-12 | Is English UI acceptable for v1? | Localisation scope changes | English only | Before release |
| OQ-13 | Is antivirus scanning required for slips? | Residual malware risk | Not scanned; type and magic bytes only | Before student uploads |
| OQ-14 | Should any trial data be migrated? | Manual re-entry or import | No migration; production starts empty | Before launch |
| OQ-15 | Must data live in SharePoint or Microsoft 365 instead of Supabase? | Architecture and storage may change | Supabase `ap-southeast-1` | Before launch |
| OQ-16 | Are absent or void attempts recorded? | Result enum may need more values | Pass and Fail only | Before TASK-023 |
| OQ-17 | Is bulk student import required for onboarding? | Manual entry workload | Deferred; not in Phase 1 | Before first intake |
| OQ-18 | How are initial passwords distributed to account holders? | Operational security | Administrator shares out of band; forced change | Before TASK-037 |
| OQ-19 | Resolved by DC-019: use admin-only soft delete and restore for submissions in all verification statuses. | Resolved | Retain submission, private attachments and append-only audit. | TASK-052 |
| OQ-20 | Resolved in DC-018 on 2026-12-18: use existing student sign-in for correction. | Resolved | Existing sign-in | Before TASK-032 Phase 2B implementation |

### 14.2 Assumptions

Assumptions A-01 to A-12 are defined in 6.2.11. The most consequential are:

- A-01: single tenant.
- A-02: institutional staff email domain.
- A-06: the window starts from the recorded first attempt, not enrolment.
- A-09: at most 1,000 students and 10 concurrent staff.
- A-10: no virus scanning in Phase 1.
- A-11: staff correct returned records while the student portal is disabled.
- A-12: no trial data migration.

Any change to an assumption requires a change-log entry and a review of dependent tasks.

### 14.3 Blockers

| Blocker | Description | Affected | What unblocks it |
| --- | --- | --- | --- |
| BLK-01 | Resolved for implementation by the sign-in decision and security design review in DC-018 | REQ-042, FEAT-027, SCR-018, TASK-032 | Verify the ownership controls in TASK-032 before marking Done |
| BLK-02 | Email delivery not selected | REQ-043, FEAT-023 email channel | Provider, sender identity, templates and consent |
| BLK-03 | MER window, retake limits and validity unconfirmed | REQ-044, BR-006, BR-047 | Written rules from the standards owner |
| BLK-04 | Data residency and SharePoint decision pending | REQ-045, DD-03, TASK-049 | Owner and IT decision with a migration plan |
| BLK-05 | MFA and sign-in policy undecided | REQ-039, OQ-06 | Security decision and an implementation task |
| BLK-06 | Vercel project access is not available | TASK-049, TASK-050 | Vercel project access and an approved deployment window (the Supabase database is provisioned) |

### 14.4 Approval record

On 2026-11-07 the product owner instructed implementation to begin. This is recorded as
approval to execute Phase 1 with the documented defaults for OQ-05, OQ-07, OQ-08, OQ-11
and OQ-18. The remaining open questions do not block Phase 1 code, but they still block
the related enablement (student portal, email, MER rules, data residency).

| Role | Name | Decision | Date |
| --- | --- | --- | --- |
| Product owner | sirirumppa.ara@tif.ac.th | Approved Phase 1 implementation start with documented defaults | 2026-11-07 |
| Product owner | sirirumppa.ara@tif.ac.th | Instructed completion of Phase 1 implementation and supplied Supabase Storage credentials | 2026-11-09 |
| Standards lead |  |  |  |
| Technical reviewer |  |  |  |

### DC-002 — Phase 1 implementation start approved

| Field | Value |
| --- | --- |
| Date and time | 2026-11-07 09:00 (Asia/Bangkok) |
| Change ID | DC-002 |
| Changed section | 14.4 Approval record; AGENTS.md section 9 |
| Previous design | Documentation-only engagement; implementation not started |
| New design | Phase 1 implementation approved to begin with the documented defaults |
| Reason | Product owner instruction to complete the plan |
| Affected requirements | All Phase 1 requirements |
| Affected screens | All Phase 1 screens |
| Affected APIs | All Phase 1 APIs |
| Affected tasks | TASK-001 to TASK-050, except TASK-032 which stays Blocked |
| Approval status | Approved by the product owner on 2026-11-07 |

---

End of document.
