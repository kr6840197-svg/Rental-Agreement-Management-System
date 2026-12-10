/**
 * Supabase connection (public anon key is safe in the browser with RLS).
 *
 * Setup:
 * 1. Create a project at https://supabase.com
 * 2. Run supabase/schema.sql in the SQL Editor
 * 3. Project Settings → API → copy Project URL and anon public key
 * 4. Paste them below and redeploy / refresh
 *
 * Leave blank to use localStorage only.
 */
window.RENTEASE_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
};
