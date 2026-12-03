import { createClient } from "@supabase/supabase-js"

// These values are bundled into the client build and are public.
// Row Level Security (RLS) on the database is the real security boundary.
const supabaseUrl = (
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env.VITE_SUPABASE_URL
    : process.env?.VITE_SUPABASE_URL
) as string

const supabaseAnonKey = (
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env.VITE_SUPABASE_ANON_KEY
    : process.env?.VITE_SUPABASE_ANON_KEY
) as string

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[GlucoWise] Supabase environment variables are missing. " +
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in a .env file. " +
      "The app will run in offline/demo mode.",
  )
}

export const supabase = createClient(
  supabaseUrl ?? "https://placeholder.supabase.co",
  supabaseAnonKey ?? "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)

/**
 * Returns true when valid Supabase credentials are configured.
 * Use this to gate real API calls vs demo/offline mode.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl && supabaseAnonKey && !supabaseUrl.includes("placeholder"),
  )
}
