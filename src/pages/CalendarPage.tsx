import {
  addDays, addMonths, addWeeks, endOfWeek, format, isSameDay, startOfWeek, subMonths, subWeeks,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { MonthView } from '@/components/calendar/MonthView'
import { TimeGridView } from '@/components/calendar/TimeGridView'
import { EventDetailPanel } from '@/components/calendar/EventDetailPanel'
import { DayDetailPanel } from '@/components/calendar/DayDetailPanel'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import { cx, workspaceColorClasses } from '@/lib/utils'
import type { Meeting, Task } from '@/types'

type ViewMode = 'month' | 'week' | 'day'

interface CalendarNavState { date?: string; view?: ViewMode }

export function CalendarPage() {
  const { tasks, meetings, activeWorkspaceId, workspaces } = useAppStore()
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId)
  const wc = workspaceColorClasses(activeWorkspace?.type ?? 'professional')
  const location = useLocation()
  const navState = location.state as CalendarNavState | null
  const [view, setView] = useState<ViewMode>(navState?.view ?? 'month')
  const [cursor, setCursor] = useState(navState?.date ? new Date(navState.date) : new Date())
  const [selected, setSelected] = useState<{ task?: Task; meeting?: Meeting } | null>(null)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const { openTask, openMeeting } = useQuickCreate()

  const selectedDayTasks = selectedDay ? tasks.filter((t) => t.workspaceId === activeWorkspaceId
    && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), selectedDay)) || (!t.scheduledStart && t.deadline && isSameDay(new Date(t.deadline), selectedDay)))) : []
  const selectedDayMeetings = selectedDay ? meetings.filter((m) => m.workspaceId === activeWorkspaceId && isSameDay(new Date(m.start), selectedDay)) : []

  // Re-apply the target date/view whenever navigated here again with new state
  // (e.g. clicking a different day in the Weekly Overview widget while already on this page).
  const navKey = `${navState?.date ?? ''}|${navState?.view ?? ''}`
  const [appliedNavKey, setAppliedNavKey] = useState(navKey)
  if (navKey !== appliedNavKey && navState?.date) {
    setAppliedNavKey(navKey)
    setCursor(new Date(navState.date))
    if (navState.view) setView(navState.view)
  }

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
          <span
            className={view === 'month' ? cx('text-xl tracking-wide', wc.text) : 'text-sm text-[var(--color-text-muted)]'}
            style={view === 'month' ? { fontFamily: 'var(--font-retro)' } : undefined}
          >
            {label}
          </span>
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
            onSelectDay={setSelectedDay}
          />
        )}
        {view === 'week' && <TimeGridView days={weekDays} workspaceId={activeWorkspaceId} onSelectEvent={setSelected} />}
        {view === 'day' && <TimeGridView days={[cursor]} workspaceId={activeWorkspaceId} onSelectEvent={setSelected} />}
      </div>

      {selectedDay && !selected && (
        <DayDetailPanel
          date={selectedDay}
          tasks={selectedDayTasks}
          meetings={selectedDayMeetings}
          onSelectEvent={setSelected}
          onClose={() => setSelectedDay(null)}
        />
      )}
      {selected && <EventDetailPanel task={selected.task} meeting={selected.meeting} onClose={() => setSelected(null)} />}
    </div>
  )
}
