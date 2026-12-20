import {
  addDays, addMonths, addWeeks, endOfWeek, format, startOfWeek, subMonths, subWeeks,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { MonthView } from '@/components/calendar/MonthView'
import { TimeGridView } from '@/components/calendar/TimeGridView'
import { EventDetailPanel } from '@/components/calendar/EventDetailPanel'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import { cx } from '@/lib/utils'
import type { Meeting, Task } from '@/types'

type ViewMode = 'month' | 'week' | 'day'

export function CalendarPage() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const [view, setView] = useState<ViewMode>('month')
  const [cursor, setCursor] = useState(new Date())
  const [selected, setSelected] = useState<{ task?: Task; meeting?: Meeting } | null>(null)
  const { openTask, openMeeting } = useQuickCreate()

  function navigate(dir: -1 | 1) {
    if (view === 'month') setCursor((c) => (dir === 1 ? addMonths(c, 1) : subMonths(c, 1)))
    else if (view === 'week') setCursor((c) => (dir === 1 ? addWeeks(c, 1) : subWeeks(c, 1)))
    else setCursor((c) => addDays(c, dir))
  }

  const weekDays = Array.from(
    { length: 7 },
    (_, i) => addDays(startOfWeek(cursor, { weekStartsOn: 1 }), i),
  )

  const label = view === 'month'
    ? format(cursor, 'MMMM yyyy')
    : view === 'week'
      ? `${format(startOfWeek(cursor, { weekStartsOn: 1 }), 'MMM d')} – ${format(endOfWeek(cursor, { weekStartsOn: 1 }), 'MMM d, yyyy')}`
      : format(cursor, 'EEEE, MMMM d, yyyy')

  return (
    <div className="flex h-full flex-col p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight">Calendar</h1>
          <div className="flex items-center gap-1">
            <button onClick={() => navigate(-1)} className="rounded p-1 hover:bg-[var(--color-surface)]"><ChevronLeft size={16} /></button>
            <button onClick={() => setCursor(new Date())} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface)]">Today</button>
            <button onClick={() => navigate(1)} className="rounded p-1 hover:bg-[var(--color-surface)]"><ChevronRight size={16} /></button>
          </div>
          <span className="text-sm text-[var(--color-text-muted)]">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-[var(--color-border)] p-0.5">
            {(['month', 'week', 'day'] as ViewMode[]).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cx('rounded px-2.5 py-1 text-xs capitalize', view === v && 'bg-[var(--color-surface-sunken)] font-medium')}>{v}</button>
            ))}
          </div>
          <button onClick={() => openTask()} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]"><Plus size={13} /> Task</button>
          <button onClick={() => openMeeting()} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]"><Plus size={13} /> Meeting</button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
        {view === 'month' && (
          <MonthView
            month={cursor}
            workspaceId={activeWorkspaceId}
            onSelectEvent={setSelected}
            onCreateAt={(d) => openTask({ scheduledStart: d.toISOString() })}
          />
        )}
        {view === 'week' && <TimeGridView days={weekDays} workspaceId={activeWorkspaceId} onSelectEvent={setSelected} />}
        {view === 'day' && <TimeGridView days={[cursor]} workspaceId={activeWorkspaceId} onSelectEvent={setSelected} />}
      </div>

      {selected && <EventDetailPanel task={selected.task} meeting={selected.meeting} onClose={() => setSelected(null)} />}
    </div>
  )
}
