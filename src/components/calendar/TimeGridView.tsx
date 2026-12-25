import { addMinutes, format, isSameDay, setHours, setMinutes, startOfDay } from 'date-fns'
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAppStore } from '@/data/store'
import { getBusyIntervals, hasConflict } from '@/lib/scheduling'
import { cx, projectColorClasses } from '@/lib/utils'
import { ProjectDot } from '@/components/shared/ProjectBadge'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import { useToast } from '@/components/toast/ToastProvider'
import type { Meeting, Task } from '@/types'

const HOUR_HEIGHT = 48 // px per hour
const START_HOUR = 6
const END_HOUR = 22

export function TimeGridView({
  days, workspaceId, onSelectEvent,
}: {
  days: Date[]
  workspaceId: string
  onSelectEvent: (e: { task?: Task; meeting?: Meeting }) => void
}) {
  const { tasks, meetings, projects, workingHours, updateTask, updateMeeting } = useAppStore()
  // Working hours are a professional-workspace concept — don't grey out "non-working" days elsewhere.
  const isProfessional = useAppStore((s) => s.workspaces.find((w) => w.id === workspaceId)?.type === 'professional')
  const { openTask } = useQuickCreate()
  const { showToast } = useToast()
  const gridRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ day: Date; startHour: number; endHour: number } | null>(null)
  const [conflictMsg, setConflictMsg] = useState<string | null>(null)
  const [dragItem, setDragItem] = useState<{ kind: 'task' | 'meeting'; id: string } | null>(null)

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i)

  function yToHour(y: number) {
    return START_HOUR + y / HOUR_HEIGHT
  }

  function handleMouseDown(day: Date, e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const hour = Math.round(yToHour(e.clientY - rect.top) * 4) / 4
    setDrag({ day, startHour: hour, endHour: hour + 0.25 })
  }
  function handleMouseMove(day: Date, e: React.MouseEvent<HTMLDivElement>) {
    if (!drag || !isSameDay(drag.day, day)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const hour = Math.round(yToHour(e.clientY - rect.top) * 4) / 4
    setDrag({ ...drag, endHour: Math.max(hour, drag.startHour + 0.25) })
  }
  function hourToDate(day: Date, hour: number) {
    const h = Math.floor(hour)
    const m = Math.round((hour - h) * 60)
    return setMinutes(setHours(startOfDay(day), h), m)
  }
  function handleMouseUp() {
    if (!drag) return
    const start = hourToDate(drag.day, drag.startHour)
    const end = hourToDate(drag.day, drag.endHour)
    const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === workspaceId), meetings.filter((m) => m.workspaceId === workspaceId))
    if (hasConflict(start, end, busy)) {
      setConflictMsg('That slot overlaps an existing task or meeting.')
      setDrag(null)
      return
    }
    // Defaults to Task per spec — the unified Schedule modal lets the user switch to Meeting.
    openTask({ scheduledStart: start.toISOString(), scheduledEnd: end.toISOString() })
    setDrag(null)
  }

  /** Drag an existing task/meeting onto a different day — keeps its time-of-day and duration. */
  function handleDropToDay(day: Date) {
    if (!dragItem) return
    if (dragItem.kind === 'task') {
      const task = tasks.find((t) => t.id === dragItem.id)
      if (!task?.scheduledStart) { setDragItem(null); return }
      const original = new Date(task.scheduledStart)
      const newStart = setMinutes(setHours(day, original.getHours()), original.getMinutes())
      const durationMs = task.scheduledEnd
        ? new Date(task.scheduledEnd).getTime() - original.getTime()
        : (task.estimatedMinutes ?? 30) * 60000
      const newEnd = new Date(newStart.getTime() + durationMs)
      const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === workspaceId), meetings.filter((m) => m.workspaceId === workspaceId), task.id)
      if (hasConflict(newStart, newEnd, busy)) { showToast('That day already has a conflicting task or meeting at this time.', 'warning'); setDragItem(null); return }
      updateTask(task.id, { scheduledStart: newStart.toISOString(), scheduledEnd: newEnd.toISOString() })
    } else {
      const meeting = meetings.find((m) => m.id === dragItem.id)
      if (!meeting) { setDragItem(null); return }
      const original = new Date(meeting.start)
      const newStart = setMinutes(setHours(day, original.getHours()), original.getMinutes())
      const durationMs = new Date(meeting.end).getTime() - original.getTime()
      const newEnd = new Date(newStart.getTime() + durationMs)
      const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === workspaceId), meetings.filter((m) => m.workspaceId === workspaceId && m.id !== meeting.id))
      if (hasConflict(newStart, newEnd, busy)) { showToast('That day already has a conflicting task or meeting at this time.', 'warning'); setDragItem(null); return }
      updateMeeting(meeting.id, { start: newStart.toISOString(), end: newEnd.toISOString() })
    }
    setDragItem(null)
  }

  function eventStyle(start: string, end: string) {
    const s = new Date(start)
    const e = new Date(end)
    const startHour = s.getHours() + s.getMinutes() / 60
    const durHours = Math.max(0.25, (e.getTime() - s.getTime()) / 3600000)
    return {
      top: `${(startHour - START_HOUR) * HOUR_HEIGHT}px`,
      height: `${durHours * HOUR_HEIGHT - 2}px`,
    }
  }

  return (
    <div className="flex h-full flex-col">
      {conflictMsg && (
        <div className="flex items-center justify-between bg-[var(--color-meeting-bg)] px-3 py-1.5 text-xs text-[var(--color-meeting)]">
          {conflictMsg}
          <button onClick={() => setConflictMsg(null)}>✕</button>
        </div>
      )}
      <div className="grid border-b border-[var(--color-border)] text-xs font-medium" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
        <div />
        {days.map((d) => (
          <div key={d.toISOString()} className={cx('flex items-center justify-center gap-1.5 px-2 py-1.5 text-center', isSameDay(d, new Date()) && 'text-[var(--color-accent)]')}>
            <div>
              <p className="text-[10px] text-[var(--color-text-faint)]">{format(d, 'EEE')}</p>
              <p className="font-semibold">{format(d, 'd')}</p>
            </div>
            <button
              onClick={() => openTask({ scheduledStart: setHours(d, 9).toISOString(), scheduledEnd: setMinutes(setHours(d, 9), 30).toISOString() })}
              title="Quick add at 9 AM"
              className="rounded p-0.5 text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text)]"
            >
              <Plus size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto" ref={gridRef}>
        <div className="grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
          <div>
            {hours.map((h) => (
              <div key={h} style={{ height: HOUR_HEIGHT }} className="relative -top-2 pr-1.5 text-right text-[10px] text-[var(--color-text-faint)]">
                {format(setHours(new Date(), h), 'h a')}
              </div>
            ))}
          </div>
          {days.map((day) => {
            const isWorking = !isProfessional || workingHours.workingDays.includes(day.getDay())
            const dayTasks = tasks.filter((t) => t.workspaceId === workspaceId && t.scheduledStart && isSameDay(new Date(t.scheduledStart), day))
            const dayMeetings = meetings.filter((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), day))
            return (
              <div
                key={day.toISOString()}
                className={cx('relative border-l border-[var(--color-border)]', !isWorking && 'bg-[var(--color-surface-muted)]')}
                style={{ height: hours.length * HOUR_HEIGHT }}
                onMouseDown={(e) => handleMouseDown(day, e)}
                onMouseMove={(e) => handleMouseMove(day, e)}
                onMouseUp={handleMouseUp}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleDropToDay(day) }}
              >
                {hours.map((h) => (
                  <div key={h} className="border-b border-[var(--color-border)]" style={{ height: HOUR_HEIGHT }} />
                ))}
                {drag && isSameDay(drag.day, day) && (
                  <div
                    className="pointer-events-none absolute left-0.5 right-0.5 rounded bg-[var(--color-accent)]/20"
                    style={{ top: `${(drag.startHour - START_HOUR) * HOUR_HEIGHT}px`, height: `${(drag.endHour - drag.startHour) * HOUR_HEIGHT}px` }}
                  />
                )}
                {dayMeetings.map((m) => (
                  <button
                    key={m.id}
                    draggable
                    onMouseDown={(e) => e.stopPropagation()}
                    onDragStart={(e) => { e.stopPropagation(); setDragItem({ kind: 'meeting', id: m.id }) }}
                    onClick={(e) => { e.stopPropagation(); onSelectEvent({ meeting: m }) }}
                    className="absolute left-0.5 right-0.5 cursor-grab overflow-hidden rounded border border-[var(--color-meeting)]/40 bg-[var(--color-meeting-bg)] px-1.5 py-0.5 text-left text-[11px] text-[var(--color-meeting)]"
                    style={eventStyle(m.start, m.end)}
                  >
                    {m.title}
                  </button>
                ))}
                {dayTasks.map((t) => {
                  const project = projects.find((p) => p.id === t.projectId)
                  const pc = projectColorClasses(project?.color ?? 'project-1')
                  return (
                    <button
                      key={t.id}
                      draggable
                      onMouseDown={(e) => e.stopPropagation()}
                      onDragStart={(e) => { e.stopPropagation(); setDragItem({ kind: 'task', id: t.id }) }}
                      onClick={(e) => { e.stopPropagation(); onSelectEvent({ task: t }) }}
                      className={cx('absolute left-0.5 right-0.5 flex cursor-grab items-center gap-1 overflow-hidden rounded border px-1.5 py-0.5 text-left text-[11px]',
                        t.status === 'done' ? 'border-[var(--color-completed)]/40 bg-[var(--color-completed-bg)] text-[var(--color-completed)] line-through opacity-70' : cx(pc.borderMuted, pc.bg, pc.text))}
                      style={eventStyle(t.scheduledStart!, t.scheduledEnd ?? addMinutes(new Date(t.scheduledStart!), t.estimatedMinutes ?? 30).toISOString())}
                    >
                      <ProjectDot projectId={t.projectId} /> {t.title}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <p className="border-t border-[var(--color-border)] px-3 py-1 text-center text-[10px] text-[var(--color-text-faint)]">
        Click and drag across a time column to schedule a task or meeting.
      </p>
    </div>
  )
}
