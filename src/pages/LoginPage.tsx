import { useState, type FormEvent } from 'react'
import { signInWithPassword, signUpWithPassword } from '@/lib/supabaseAuth'

export function LoginPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setCheckEmail(false)
    try {
      if (mode === 'sign-in') {
        await signInWithPassword(email, password)
      } else {
        const { session } = await signUpWithPassword(email, password)
        if (!session) setCheckEmail(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-[var(--color-surface-sunken)]">
      <div className="w-full max-w-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-surface)]">A</div>
          <span className="text-[15px] font-semibold tracking-tight">Aayama</span>
        </div>

        <h1 className="mb-1 text-base font-semibold">{mode === 'sign-in' ? 'Sign in' : 'Create your account'}</h1>
        <p className="mb-4 text-xs text-[var(--color-text-faint)]">
          {mode === 'sign-in' ? 'Welcome back.' : 'Your data is stored in your own Supabase project.'}
        </p>

        {checkEmail ? (
          <p className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-xs text-[var(--color-text-muted)]">
            Check your email to confirm your account, then sign in.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Email</label>
              <input
                type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none focus:border-[var(--color-border-strong)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Password</label>
              <input
                type="password" required minLength={6}
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none focus:border-[var(--color-border-strong)]"
              />
            </div>

            {error && <p className="text-xs text-[var(--color-meeting)]">{error}</p>}

            <button
              type="submit" disabled={busy}
              className="w-full rounded-md bg-[var(--color-accent)] py-1.5 text-sm font-medium text-[var(--color-surface)] disabled:opacity-50"
            >
              {busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Sign up'}
            </button>
          </form>
        )}

        <button
          onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(null); setCheckEmail(false) }}
          className="mt-4 w-full text-center text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          {mode === 'sign-in' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  )
}
