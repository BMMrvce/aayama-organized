import { MoodPicker } from '@/components/habits/MoodPicker'
import { MoodMonthView } from '@/components/habits/MoodMonthView'
import { HabitChecklist } from '@/components/habits/HabitChecklist'
import { AccomplishmentInput } from '@/components/habits/AccomplishmentInput'

export function HabitsPage() {
  return (
    <div className="h-full overflow-y-auto p-5">
      <h1 className="mb-4 text-lg font-semibold tracking-tight">Habit Tracker</h1>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <MoodPicker />
          <AccomplishmentInput />
          <HabitChecklist showHistory />
        </div>

        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <MoodMonthView />
        </div>
      </div>
    </div>
  )
}
