TIF EXAM TRACKER — TRIAL WEBSITE
Prepared: 5 November 2026
Published source commit: 2dcf678b1940d89cad4acaf975cc7c718a5bd9ae
Website: https://tif-exam-progress-trial.sirirumppa-ara.chatgpt.site/

Included
Complete HTML, CSS, JavaScript and logo files for the currently published static trial.
Includes assigned exam catalogues, four attempt columns, coloured Pass/Fail results,
timelines, Result Slip handling, corrections and CSV exports.

How to preview
Extract the entire ZIP. Serve this directory through a local web server or an
access-controlled internal web server, then open index.html through that server.
No build or npm installation is required. Preserve the assets, vendor and utils
directories, plus supabase-config.js and supabase-cloud.js when using cloud mode.

IMPORTANT CURRENT LIMITATIONS
This is a browser-local prototype, not the completed production system.
- Records use localStorage; uploaded Result Slips use IndexedDB in that browser.
- Existing browser-entered records and uploaded files are NOT included in this ZIP.
- A different browser, computer or website address has separate browser storage.
- The Admin/Staff/Student selector is a demonstration, not account authorization.
- The current hosted website's access controls are supplied by Sites hosting.
  Downloading or hosting these files elsewhere does not transfer those controls.
- Microsoft 365 shared storage, production account roles and email delivery are
  not connected. Do not deploy for official records without completing these.
- ASPEQ passwords are not stored.

NOTES FOR SAFE / IT
The approved initial production scope is staff/admin only, with student access
and automated student emails disabled. The trial still includes student previews.
Admin rights have been requested for the owner and Safe, but are not implemented
as secure account-specific permissions in this static prototype.

A Tracker Data folder has been created in the owner's school OneDrive under:
Standards x Training / Student CAAT Exams / Tracker Data
The website has not been connected to this folder. Decide with TIF whether the
production data should use school-managed SharePoint instead. The connection
method and exact permissions must be finalized before Microsoft approval.

Passwords, access tokens, secret keys, real student roster imports, node_modules,
Git history and the unfinished server-framework migration are not included.

OPTIONAL SUPABASE CLOUD MODE
The static trial still runs locally without configuration. To share staff/admin
data through Supabase, run supabase/schema.sql and follow supabase/README.md.
- Browser configuration: supabase-config.js (publishable key only; RLS required).
- The Supabase JS SDK is vendored in vendor/supabase.js; no build step is needed.
- Cloud mode is staff/admin only in this phase; student sign-in is not enabled.
- The Next.js @supabase/ssr helpers and middleware are not used because this is
  a static app, not a Next.js server application.
- Never put a service_role key in browser files or .env.local.
