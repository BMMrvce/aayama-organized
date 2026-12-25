import { addDays, addWeeks, format, startOfWeek, subWeeks } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { TimeGridView } from '@/components/calendar/TimeGridView'
import { EventDetailPanel } from '@/components/calendar/EventDetailPanel'
import type { Meeting, Task } from '@/types'

export function WeeklyPlannerPage() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [selected, setSelected] = useState<{ task?: Task; meeting?: Meeting } | null>(null)

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return (
    <div className="flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-tight">Weekly Planner</h1>
        <div className="flex items-center gap-1">
          <button onClick={() => setWeekStart(subWeeks(weekStart, 1))} className="rounded p-1 hover:bg-[var(--color-surface)]"><ChevronLeft size={16} /></button>
          <button onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface)]">Today</button>
          <button onClick={() => setWeekStart(addWeeks(weekStart, 1))} className="rounded p-1 hover:bg-[var(--color-surface)]"><ChevronRight size={16} /></button>
          <span className="ml-2 text-sm text-[var(--color-text-muted)]">{format(weekStart, 'MMM d')} – {format(addDays(weekStart, 6), 'MMM d, yyyy')}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
        <TimeGridView days={days} workspaceId={activeWorkspaceId} onSelectEvent={setSelected} />
      </div>

      {selected && <EventDetailPanel task={selected.task} meeting={selected.meeting} onClose={() => setSelected(null)} />}
    </div>
  )
}
