import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek, subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import type { Mood } from '@/types'
import { MOOD_OPACITY, MOOD_OPTIONS } from './MoodPicker'

function dateStr(d: Date) {
  return format(d, 'yyyy-MM-dd')
}

export function MoodMonthView() {
  const moodEntries = useAppStore((s) => s.moodEntries)
  const [monthCursor, setMonthCursor] = useState(new Date())

  const monthDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 1 }),
  })

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Mood — {format(monthCursor, 'MMMM yyyy')}</p>
        <div className="flex gap-0.5">
          <button onClick={() => setMonthCursor(subMonths(monthCursor, 1))} className="rounded p-0.5 text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]"><ChevronLeft size={13} /></button>
          <button onClick={() => setMonthCursor(addMonths(monthCursor, 1))} className="rounded p-0.5 text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]"><ChevronRight size={13} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthDays.map((d) => {
          const dStr = dateStr(d)
          const entry = moodEntries.find((m) => m.date === dStr)
          const option = entry ? MOOD_OPTIONS.find((o) => o.value === entry.mood) : undefined
          return (
            <div
              key={dStr}
              title={option ? `${format(d, 'MMM d')} — ${option.label}` : format(d, 'MMM d')}
              className={cx(
                'flex aspect-square items-center justify-center rounded text-[9px]',
                !isSameMonth(d, monthCursor) && 'opacity-30',
                !entry && 'border border-[var(--color-border)] text-[var(--color-text-faint)]',
              )}
              style={entry ? { backgroundColor: 'var(--color-task)', opacity: MOOD_OPACITY[entry.mood], color: entry.mood >= 4 ? 'white' : undefined } : undefined}
            >
              {format(d, 'd')}
            </div>
          )
        })}
      </div>
      <div className="mt-1.5 flex items-center justify-end gap-1 text-[9px] text-[var(--color-text-faint)]">
        <span>Low</span>
        {([1, 2, 3, 4, 5] as Mood[]).map((m) => (
          <span key={m} className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'var(--color-task)', opacity: MOOD_OPACITY[m] }} />
        ))}
        <span>Great</span>
      </div>
    </div>
  )
}
