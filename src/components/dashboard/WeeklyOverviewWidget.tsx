import { addDays, format, isSameDay, isWithinInterval, startOfWeek } from 'date-fns'
import { CalendarDays, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatTime } from '@/lib/utils'
import { ProjectBadge } from '@/components/shared/ProjectBadge'

export function WeeklyOverviewWidget({ workspaceId }: { workspaceId: string }) {
  const { tasks, meetings, workingHours } = useAppStore()
  // Working hours are a professional-workspace concept — a personal to-do
  // list isn't bounded by 9-5, so skip the "overloaded day" capacity math.
  const isProfessional = useAppStore((s) => s.workspaces.find((w) => w.id === workspaceId)?.type === 'professional')
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Date | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const dailyMinutesAvailable = (() => {
    const [sh, sm] = workingHours.startTime.split(':').map(Number)
    const [eh, em] = workingHours.endTime.split(':').map(Number)
    let mins = (eh * 60 + em) - (sh * 60 + sm)
    for (const b of workingHours.breaks) {
      const [bsh, bsm] = b.start.split(':').map(Number)
      const [beh, bem] = b.end.split(':').map(Number)
      mins -= (beh * 60 + bem) - (bsh * 60 + bsm)
    }
    return mins
  })()

  const perDay = days.map((d) => {
    const isWorking = !isProfessional || workingHours.workingDays.includes(d.getDay())
    const dayTasks = tasks.filter((t) => t.workspaceId === workspaceId
      && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), d)) || (!t.scheduledStart && t.deadline && isSameDay(new Date(t.deadline), d))))
    const dayMeetings = meetings.filter((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), d))
    const taskMinutes = dayTasks.reduce((s, t) => s + (t.estimatedMinutes ?? 0), 0)
    const meetingMinutes = dayMeetings.reduce((s, m) => s + (new Date(m.end).getTime() - new Date(m.start).getTime()) / 60000, 0)
    const workload = taskMinutes + meetingMinutes
    const available = !isProfessional ? Infinity : isWorking ? dailyMinutesAvailable : 0
    return {
      date: d, tasks: dayTasks, meetings: dayMeetings,
      workload, available, overloaded: isProfessional && isWorking && workload > available,
      deadlines: dayTasks.filter((t) => t.deadline && isSameDay(new Date(t.deadline), d)).length,
    }
  })

  const weekInterval = { start: weekStart, end: addDays(weekStart, 7) }
  const weekTasks = tasks.filter((t) => t.workspaceId === workspaceId && t.scheduledStart && isWithinInterval(new Date(t.scheduledStart), weekInterval))
  const completed = weekTasks.filter((t) => t.status === 'done').length
  const completionPct = weekTasks.length ? Math.round((completed / weekTasks.length) * 100) : 0

  const selectedDay = selected ? perDay.find((d) => isSameDay(d.date, selected)) : undefined

  function openInCalendar(date: Date, view: 'day' | 'month' = 'day') {
    navigate('/calendar', { state: { date: date.toISOString(), view } })
  }

  useEffect(() => {
    if (!selected) return
    function handlePointerDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setSelected(null)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [selected])

  return (
    <div className="relative flex h-full flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">This week</span>
        <button onClick={() => openInCalendar(new Date(), 'month')} className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-task)]">
          <CalendarDays size={12} /> Open Calendar
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {perDay.map((d) => (
          <button
            key={d.date.toISOString()}
            onClick={() => setSelected(d.date)}
            className={cx(
              'flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-center hover:bg-[var(--color-surface-sunken)]',
              d.overloaded ? 'border-[var(--color-meeting)]/40 bg-[var(--color-meeting-bg)]' : 'border-[var(--color-border)]',
              isSameDay(d.date, new Date()) && 'ring-1 ring-[var(--color-accent)]',
            )}
          >
            <span className="text-[10px] text-[var(--color-text-faint)]">{format(d.date, 'EEE')}</span>
            <span className="text-xs font-semibold">{format(d.date, 'd')}</span>
            <div className="flex gap-0.5">
              {d.tasks.length > 0 && <span className="h-1 w-1 rounded-full bg-[var(--color-task)]" />}
              {d.meetings.length > 0 && <span className="h-1 w-1 rounded-full bg-[var(--color-meeting)]" />}
            </div>
            <span className="text-[9px] text-[var(--color-text-faint)]">{Math.round(d.workload)}m</span>
          </button>
        ))}
      </div>

      {selected && selectedDay && (
        <div ref={panelRef} className="flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-sunken)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{format(selected, 'EEEE, MMM d')}</p>
            <button onClick={() => setSelected(null)}><X size={14} /></button>
          </div>
          <div className="space-y-1">
            {selectedDay.meetings.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-md bg-[var(--color-meeting-bg)] px-2 py-1 text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-meeting)]" />
                <span className="flex-1 truncate">{m.title}</span>
                <span className="text-[var(--color-text-muted)]">{formatTime(m.start)}</span>
              </div>
            ))}
            {selectedDay.tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2 rounded-md bg-[var(--color-task-bg)] px-2 py-1 text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-task)]" />
                <span className="flex-1 truncate">{t.title}</span>
                <ProjectBadge projectId={t.projectId} />
              </div>
            ))}
            {selectedDay.meetings.length === 0 && selectedDay.tasks.length === 0 && (
              <p className="py-4 text-center text-xs text-[var(--color-text-faint)]">Nothing scheduled.</p>
            )}
          </div>
          <button
            onClick={() => openInCalendar(selected, 'day')}
            className="mt-2 flex items-center justify-center gap-1 rounded-md border border-[var(--color-border)] py-1.5 text-xs font-medium hover:bg-[var(--color-surface)]"
          >
            <CalendarDays size={13} /> Open in Calendar
          </button>
        </div>
      )}

      {!selected && (
        <>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between"><span className="text-[var(--color-text-muted)]">Upcoming deadlines</span><span className="font-medium">{perDay.reduce((s, d) => s + d.deadlines, 0)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-muted)]">Overloaded days</span><span className="font-medium">{perDay.filter((d) => d.overloaded).length}</span></div>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs text-[var(--color-text-muted)]">
              <span>Weekly completion</span><span className="font-medium text-[var(--color-text)]">{completionPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
              <div className="h-full rounded-full bg-[var(--color-completed)]" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
