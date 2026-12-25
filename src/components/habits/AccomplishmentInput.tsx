import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { todayStr } from './MoodPicker'

export function AccomplishmentInput() {
  const accomplishments = useAppStore((s) => s.accomplishments)
  const setAccomplishment = useAppStore((s) => s.setAccomplishment)
  const today = todayStr()
  const savedAccomplishment = accomplishments.find((a) => a.date === today)?.text ?? ''
  const [draft, setDraft] = useState(savedAccomplishment)
  const [editing, setEditing] = useState(!savedAccomplishment)

  function save() {
    if (!draft.trim()) return
    setAccomplishment(today, draft.trim())
    setEditing(false)
  }

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">One accomplishment today</p>
      {editing ? (
        <div className="flex gap-1.5">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            placeholder="What's one thing you got done today?"
            className="flex-1 rounded-md border border-[var(--color-border)] px-2 py-1.5 text-xs outline-none"
          />
          <button onClick={save} className="rounded-md bg-[var(--color-accent)] px-2.5 text-xs font-medium text-[var(--color-surface)]">
            Save
          </button>
        </div>
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="w-full rounded-md border border-[var(--color-completed)]/40 bg-[var(--color-completed-bg)] px-2.5 py-1.5 text-left text-xs text-[var(--color-completed)]"
        >
          ✓ {savedAccomplishment}
        </button>
      )}
    </div>
  )
}
