# Playwright end-to-end tests

The E2E suite runs against a real Next.js server, a real test database and a real test
storage bucket. Server responses are never mocked.

Planned layout:

- `fixtures/auth.setup.ts` — signs in once per role and saves `storageState`.
- `fixtures/seed.ts` — truncates and seeds the test database.
- `fixtures/data.ts` — synthetic students, attempts and file paths.
- `*.spec.ts` — auth, authorization, students, results, verification, correction,
  reporting, responsive and negative suites.

See `design+screen+task.md` section 9 for the full plan.
