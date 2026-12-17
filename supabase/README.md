# Supabase setup for TIF Exam Tracker

This is the cloud option for the static trial. The app still runs without it in
local demo mode (localStorage + IndexedDB). Cloud mode is **staff/admin only** in
this phase; student sign-in is intentionally not enabled.

## 1. Run the schema

Open the Supabase project:

- URL: `https://jwhfrkonuzbjjuczpsqn.supabase.co`
- Dashboard: <https://supabase.com/dashboard/project/jwhfrkonuzbjjuczpsqn>

Go to **SQL Editor**, paste all of `supabase/schema.sql`, and run it. It creates:

- `profiles`, `students`, `exam_records`, `audit_log`, `notifications`
- Row Level Security policies
- The `result-slips` private Storage bucket and its policies
- A trigger that creates a profile for every new auth user

The publishable key cannot create tables by itself, so this step is required.

## 2. Create the first admin

1. Go to **Authentication → Users → Add user**.
2. Enter the admin email and password. Use **Auto Confirm User** if offered
   (this project currently has `mailer_autoconfirm = false`).
3. Open **SQL Editor** and promote the user:

```sql
insert into public.profiles (id, email, role, display_name)
select id, email, 'admin', 'TIF Admin'
from auth.users
where email = 'your-admin@example.com'
on conflict (id) do update
  set role = 'admin', display_name = 'TIF Admin';
```

For staff accounts, use the same upsert with `role = 'staff'`.
Student accounts created by the trigger get `role = 'student'` and cannot use
cloud mode yet.

If the `auth.users` trigger could not be created in your project, use the same
upsert for every new user after creating them in Authentication → Users.

Optional hardening: after creating the staff accounts, disable new signups in
the Authentication settings so only admin-created users can log in.

## 3. Open the app

Start the static server from the project root:

```sh
npm run serve
```

Open <http://127.0.0.1:4173/>, click **Cloud sign in**, and use the admin
credentials. The header status changes from `Local demo` to `Cloud: ...`.

The browser loads the publishable key from `supabase-config.js`. `.env.local` is
provided for a future Next.js/server layer, but the static app does not read env
files at runtime.

## 4. How sync works

- `students`, `exam_records`, `audit_log`, `notifications` live in Postgres.
- Result Slips are uploaded to the private `result-slips` bucket under:
  - `slips/<record id>/current`
  - `slips/<record id>/revision-<n>` for archived corrections
- The client uploads/downloads slips through the authenticated Supabase Storage
  client; URLs are not public.
- The app saves the local state after each action, then syncs changed rows in the
  background. The status badge shows `Cloud: saved ...` or an error.
- **Refresh cloud** re-reads all data. There is no realtime subscription yet, so
  another staff member's changes appear after refresh/reload.
- Local demo data is not automatically uploaded. Start with an empty cloud
  database or migrate intentionally.

## Security notes

- Use only the publishable key in the browser. Never put `service_role` in
  `supabase-config.js`, `.env.local`, or any client file.
- RLS in `schema.sql` restricts all tracker tables and the Storage bucket to
  authenticated `admin`/`staff` profiles.
- A staff user cannot create students or edit ASPEQ usernames because the UI and
  RLS restrict those actions to admin.
- This first phase intentionally has no student access. Adding student policies
  requires a separate security review (especially update policies for returned
  records and Storage object ownership).

## Why no `@supabase/ssr` / middleware here?

The Supabase quickstart files (`utils/supabase/server.ts`, `middleware.ts`,
`page.tsx`, `@supabase/ssr`) are for Next.js server-side rendering. This project
is plain HTML/JS, so the browser client in `utils/supabase/client.js` plus
`vendor/supabase.js` is the correct adapter. If the app is migrated to Next.js
later, add `@supabase/ssr` and a root middleware then.
