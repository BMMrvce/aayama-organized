import { format } from 'date-fns'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import type { Mood } from '@/types'

export const MOOD_OPTIONS: { value: Mood; emoji: string; label: string }[] = [
  { value: 1, emoji: '😞', label: 'Awful' },
  { value: 2, emoji: '🙁', label: 'Meh' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '🙂', label: 'Good' },
  { value: 5, emoji: '😄', label: 'Great' },
]

// Sequential ramp (one hue, light -> dark) for mood magnitude — opacity tiers
// against the existing --color-task token rather than inventing new hex values.
export const MOOD_OPACITY: Record<Mood, number> = { 1: 0.2, 2: 0.4, 3: 0.6, 4: 0.8, 5: 1 }

export function todayStr() {
  return format(new Date(), 'yyyy-MM-dd')
}

export function MoodPicker() {
  const moodEntries = useAppStore((s) => s.moodEntries)
  const setMood = useAppStore((s) => s.setMood)
  const today = todayStr()
  const todayMood = moodEntries.find((m) => m.date === today)?.mood

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Mood today</p>
      <div className="flex gap-1">
        {MOOD_OPTIONS.map((m) => (
          <button
            key={m.value}
            onClick={() => setMood(today, m.value)}
            title={m.label}
            className={cx(
              'flex-1 rounded-md border py-1.5 text-lg transition-colors',
              todayMood === m.value
                ? 'border-[var(--color-accent)] bg-[var(--color-surface-sunken)]'
                : 'border-[var(--color-border)] hover:bg-[var(--color-surface-sunken)]',
            )}
          >
            {m.emoji}
          </button>
        ))}
      </div>
    </div>
  )
}
