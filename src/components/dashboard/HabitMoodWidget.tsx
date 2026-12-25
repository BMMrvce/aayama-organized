import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MoodPicker } from '@/components/habits/MoodPicker'
import { HabitChecklist } from '@/components/habits/HabitChecklist'
import { AccomplishmentInput } from '@/components/habits/AccomplishmentInput'

/** Compact "today" controls only — the month heatmap and 30-day streak graphs live on the full /habits page. */
export function HabitMoodWidget() {
  return (
    <div className="flex h-full flex-col gap-3 text-sm">
      <MoodPicker />
      <HabitChecklist />
      <AccomplishmentInput />
      <Link to="/habits" className="mt-auto flex items-center justify-center gap-1 rounded-md border border-[var(--color-border)] py-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]">
        Open full Habit Tracker <ArrowRight size={13} />
      </Link>
    </div>
  )
}
