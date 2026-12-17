// Browser Supabase client for the static trial.
// This replaces the Next.js `utils/supabase/server.ts` helper from the Supabase
// quickstart because this project has no Next.js server or middleware.
(function () {
  function createClient() {
    if (!window.TIF_SUPABASE_URL || !window.TIF_SUPABASE_KEY) return null;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      console.error('Supabase JS bundle missing. Load vendor/supabase.js before utils/supabase/client.js.');
      return null;
    }
    return window.supabase.createClient(window.TIF_SUPABASE_URL, window.TIF_SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  window.tifCreateSupabaseClient = createClient;
})();
