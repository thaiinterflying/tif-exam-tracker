# Application modules

Each feature module owns its service, repository, Zod schemas, server actions and
feature components. The dependency direction is `app -> modules -> lib`.

Rules:

- Nothing here imports from `src/app`.
- Only repositories import Drizzle from `src/lib/db`.
- No barrel files. Import from the specific file.
- Business rules live in services, not in components.
- Every server action authorizes, validates, calls the service, audits and revalidates.

Planned modules: `auth`, `accounts`, `students`, `catalogue`, `attempts`, `slips`,
`progress`, `reporting`, `notifications`, `audit`, `shared`.
