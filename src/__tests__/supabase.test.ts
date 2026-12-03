import { isSupabaseConfigured } from "../lib/supabase"

describe("Supabase client", () => {
  test("reports unconfigured when env vars are missing", () => {
    // In test environment, VITE_SUPABASE_URL is not set
    expect(isSupabaseConfigured()).toBe(false)
  })
})
