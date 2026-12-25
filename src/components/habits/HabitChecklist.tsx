import { format, subDays } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import { todayStr } from './MoodPicker'

function dateStr(d: Date) {
  return format(d, 'yyyy-MM-dd')
}

const last30Days = Array.from({ length: 30 }, (_, i) => subDays(new Date(), 29 - i))

export function HabitChecklist({ showHistory = false }: { showHistory?: boolean }) {
  const { habits, habitLogs, addHabit, deleteHabit, toggleHabitLog } = useAppStore()
  const [newHabit, setNewHabit] = useState('')
  const today = todayStr()

  function streakFor(habitId: string) {
    let streak = 0
    for (let i = 0; i < 365; i++) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      if (!habitLogs.some((l) => l.habitId === habitId && l.date === d)) break
      streak++
    }
    return streak
  }

  function addNewHabit() {
    if (!newHabit.trim()) return
    addHabit(newHabit.trim())
    setNewHabit('')
  }

  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Habits</p>
      <div className="space-y-1">
        {habits.map((h) => {
          const done = habitLogs.some((l) => l.habitId === h.id && l.date === today)
          const streak = streakFor(h.id)
          return (
            <div key={h.id} className="rounded-md border border-[var(--color-border)] px-2 py-1.5">
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={done} onChange={() => toggleHabitLog(h.id, today)} />
                <span className={cx('flex-1 truncate', done && 'text-[var(--color-text-muted)] line-through')}>{h.name}</span>
                {streak > 0 && <span className="text-[10px] text-[var(--color-text-faint)]">{streak}d streak</span>}
                <button onClick={() => deleteHabit(h.id)} className="text-[var(--color-text-faint)] hover:text-[var(--color-meeting)]">
                  <Trash2 size={12} />
                </button>
              </div>
              {showHistory && (
                <div className="mt-1.5 flex gap-[3px]">
                  {last30Days.map((d) => {
                    const dStr = dateStr(d)
                    const completed = habitLogs.some((l) => l.habitId === h.id && l.date === dStr)
                    return (
                      <span
                        key={dStr}
                        title={`${format(d, 'MMM d')} — ${completed ? 'done' : 'not done'}`}
                        className={cx('h-2.5 flex-1 rounded-[2px]', completed ? 'bg-[var(--color-completed)]' : 'bg-[var(--color-surface-sunken)]')}
                      />
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
        {habits.length === 0 && <p className="py-2 text-center text-xs text-[var(--color-text-faint)]">No habits yet.</p>}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        <input
          value={newHabit}
          onChange={(e) => setNewHabit(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addNewHabit()}
          placeholder="Add a habit…"
          className="flex-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs outline-none"
        />
        <button onClick={addNewHabit} className="rounded-md border border-[var(--color-border)] px-2 text-xs hover:bg-[var(--color-surface-sunken)]">
          <Plus size={13} />
        </button>
      </div>
    </div>
  )
}
