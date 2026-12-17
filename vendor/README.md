# Vendored Supabase SDK

- Package: `@supabase/supabase-js`
- Version: see `package.json` / `package-lock.json`
- File: `supabase.js` copied from `node_modules/@supabase/supabase-js/dist/umd/supabase.js`
- License: MIT, see `supabase.LICENSE`

The browser app loads this file directly so the static trial still has no build step.
To update it:

```sh
npm install @supabase/supabase-js@latest
node -e "const fs=require('fs'),p=require('path');fs.copyFileSync(p.join(p.dirname(require.resolve('@supabase/supabase-js/package.json')),'dist/umd/supabase.js'),'vendor/supabase.js')"
```

Do not add a `service_role` key to this folder or to any browser file.
