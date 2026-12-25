// Thin wrapper around supabase-js auth, same "isXConfigured + small helpers"
// idiom as src/lib/googleAuth.ts. Also the single place that tracks the
// current session synchronously (via onAuthStateChange) so non-component
// code like src/data/supabaseSync.ts can check "is anyone signed in?"
// without awaiting a network call on every store mutation.
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'

export { isSupabaseConfigured }

let currentSession: Session | null = null
const listeners = new Set<(session: Session | null) => void>()

let resolveReady: () => void
/** Resolves once the initial session check has completed. */
export const sessionReady: Promise<void> = new Promise((resolve) => { resolveReady = resolve })

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    currentSession = data.session
    resolveReady()
    listeners.forEach((l) => l(currentSession))
  })
  supabase.auth.onAuthStateChange((_event, session) => {
    currentSession = session
    listeners.forEach((l) => l(currentSession))
  })
} else {
  resolveReady!()
}

export function getCurrentSession(): Session | null {
  return currentSession
}

export function getCurrentUserId(): string | null {
  return currentSession?.user.id ?? null
}

/** Subscribes to session changes; returns an unsubscribe function. */
export function subscribeToAuth(cb: (session: Session | null) => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export async function signUpWithPassword(email: string, password: string) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  return data
}

export async function signInWithPassword(email: string, password: string) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signOutUser() {
  if (!supabase) return
  await supabase.auth.signOut()
}
