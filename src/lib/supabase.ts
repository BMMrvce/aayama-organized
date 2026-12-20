import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True once real Supabase credentials are provided via env vars. */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * Supabase client. Until VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set
 * (see .env.example) the app runs in local "demo mode" — see src/data/store.ts —
 * so the UI is fully interactive and deployable before the backend is wired up.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null
