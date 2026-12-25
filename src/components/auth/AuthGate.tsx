import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useAppStore } from '@/data/store'
import { loadAllForUser } from '@/data/supabaseSync'
import { getCurrentSession, isSupabaseConfigured, sessionReady, subscribeToAuth } from '@/lib/supabaseAuth'
import { LoginPage } from '@/pages/LoginPage'
import { OnboardingWizard } from './OnboardingWizard'

function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-[var(--color-surface-sunken)] text-sm text-[var(--color-text-muted)]">
      {children}
    </div>
  )
}

/**
 * Gates the whole app behind Supabase auth + one-time data hydration when
 * Supabase is configured. When it's not (no env vars), this is a no-op
 * passthrough — today's local demo mode is completely unaffected.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(getCurrentSession())
  const [checkingSession, setCheckingSession] = useState(isSupabaseConfigured)
  const hydrateFromSupabase = useAppStore((s) => s.hydrateFromSupabase)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let unsubscribe: (() => void) | undefined
    sessionReady.then(() => {
      setSession(getCurrentSession())
      setCheckingSession(false)
      unsubscribe = subscribeToAuth(setSession)
    })
    return () => unsubscribe?.()
  }, [])

  const userId = session?.user.id
  const { data: result, isLoading: hydrating, isSuccess: hydrated, isError, error, refetch } = useQuery({
    queryKey: ['supabase-hydrate', userId],
    queryFn: async () => {
      const data = await loadAllForUser()
      if ('needsOnboarding' in data) return { onboarding: true as const }
      hydrateFromSupabase(data)
      return { onboarding: false as const }
    },
    enabled: isSupabaseConfigured && !!userId,
    staleTime: Infinity,
    retry: false,
  })

  if (!isSupabaseConfigured) return <>{children}</>
  if (checkingSession) return <FullScreenMessage>Loading…</FullScreenMessage>
  if (!session) return <LoginPage />
  if (isError) {
    return (
      <FullScreenMessage>
        <div className="max-w-sm text-center">
          <p className="mb-2 text-[var(--color-meeting)]">Could not load your workspace.</p>
          <p className="mb-3 text-xs">{error instanceof Error ? error.message : 'Unknown error.'}</p>
          <button onClick={() => refetch()} className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs hover:bg-[var(--color-surface-muted)]">Retry</button>
        </div>
      </FullScreenMessage>
    )
  }
  if (hydrating || !hydrated) return <FullScreenMessage>Loading your workspace…</FullScreenMessage>
  if (result.onboarding) return <OnboardingWizard userId={session.user.id} onComplete={() => refetch()} />
  return <>{children}</>
}
