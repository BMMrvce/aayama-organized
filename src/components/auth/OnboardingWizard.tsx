import { useState } from 'react'
import {
  BookOpen, Calendar, CalendarDays, Check, FolderKanban, Inbox, Smile, StickyNote, Wallet,
} from 'lucide-react'
import { completeOnboarding } from '@/data/supabaseSync'
import { DEFAULT_MODULE_VISIBILITY } from '@/data/seed'
import type { WorkspaceType } from '@/types'

const MODULES = [
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'planner', label: 'Weekly Planner', icon: CalendarDays },
  { key: 'projects', label: 'Projects', icon: FolderKanban },
  { key: 'mails', label: 'Mails', icon: Inbox },
  { key: 'notes', label: 'Notes', icon: StickyNote },
  { key: 'learning', label: 'Learning', icon: BookOpen },
  { key: 'money', label: 'Money', icon: Wallet },
  { key: 'habits', label: 'Habits', icon: Smile },
] as const

const WORKSPACES: { type: WorkspaceType; defaultName: string; blurb: string }[] = [
  { type: 'professional', defaultName: 'Professional', blurb: 'Work: projects, meetings, mail' },
  { type: 'personal', defaultName: 'Personal', blurb: 'Life: habits, mood, personal tasks' },
  { type: 'learning', defaultName: 'Learning', blurb: 'YouTube library, reading, notes' },
]

export function OnboardingWizard({ userId, onComplete }: { userId: string; onComplete: () => void }) {
  const [names, setNames] = useState<Record<WorkspaceType, string>>({
    professional: 'Professional', personal: 'Personal', learning: 'Learning',
  })
  const [modules, setModules] = useState<Record<string, boolean>>({ ...DEFAULT_MODULE_VISIBILITY })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function finish() {
    setBusy(true)
    setError(null)
    try {
      await completeOnboarding(userId, { names, moduleVisibility: modules })
      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not set up your workspace.')
      setBusy(false)
    }
  }

  return (
    <div className="flex h-screen w-full items-center justify-center overflow-y-auto bg-[var(--color-surface-sunken)] p-4">
      <div className="w-full max-w-lg rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-accent)] text-sm font-semibold text-white">A</div>
          <span className="text-[15px] font-semibold tracking-tight">Aayama</span>
        </div>
        <h1 className="mb-1 text-xl font-semibold">Set up your workspace</h1>
        <p className="mb-5 text-xs text-[var(--color-text-faint)]">
          Name your three workspaces and pick which modules you want to start with — you can rename or toggle any of this later in Settings.
        </p>

        <div className="mb-5 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Your workspaces</h2>
          {WORKSPACES.map((w) => (
            <div key={w.type} className="flex items-center gap-2.5 rounded-md border border-[var(--color-border)] p-2.5">
              <input
                value={names[w.type]}
                onChange={(e) => setNames((prev) => ({ ...prev, [w.type]: e.target.value }))}
                className="w-32 shrink-0 rounded-md border border-[var(--color-border)] px-2 py-1 text-sm outline-none focus:border-[var(--color-border-strong)]"
              />
              <p className="text-xs text-[var(--color-text-faint)]">{w.blurb}</p>
            </div>
          ))}
        </div>

        <div className="mb-5">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Modules to start with</h2>
          <div className="grid grid-cols-2 gap-2">
            {MODULES.map(({ key, label, icon: Icon }) => {
              const active = modules[key] !== false
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setModules((prev) => ({ ...prev, [key]: !active }))}
                  className={
                    active
                      ? 'flex items-center gap-2 rounded-md border border-[var(--color-accent)] bg-[var(--color-accent)]/10 px-2.5 py-1.5 text-left text-sm'
                      : 'flex items-center gap-2 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-left text-sm text-[var(--color-text-muted)]'
                  }
                >
                  <Icon size={15} strokeWidth={1.75} className={active ? 'text-[var(--color-accent)]' : undefined} />
                  <span className="flex-1">{label}</span>
                  {active && <Check size={14} className="text-[var(--color-accent)]" />}
                </button>
              )
            })}
          </div>
        </div>

        {error && <p className="mb-3 text-xs text-[var(--color-meeting)]">{error}</p>}

        <button
          onClick={finish}
          disabled={busy}
          className="w-full rounded-md bg-[var(--color-accent)] py-1.5 text-sm font-medium text-[var(--color-surface)] disabled:opacity-50"
        >
          {busy ? 'Setting up…' : 'Get started'}
        </button>
      </div>
    </div>
  )
}
