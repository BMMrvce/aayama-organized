import {
  addDays, addWeeks, format, isSameDay, setHours, setMinutes, startOfWeek, subWeeks,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { getBusyIntervals, hasConflict } from '@/lib/scheduling'
import { cx, formatTime } from '@/lib/utils'
import { ProjectDot } from '@/components/shared/ProjectBadge'
import { EventDetailPanel } from '@/components/calendar/EventDetailPanel'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import type { Meeting, Task } from '@/types'

export function WeeklyPlannerPage() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const { tasks, meetings, updateTask, updateMeeting, addTask } = useAppStore()
  const { openMeeting } = useQuickCreate()
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [selected, setSelected] = useState<{ task?: Task; meeting?: Meeting } | null>(null)
  const [dragId, setDragId] = useState<{ kind: 'task' | 'meeting'; id: string } | null>(null)
  const [quickTitle, setQuickTitle] = useState<Record<string, string>>({})

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const defaultProject = useAppStore((s) => s.projects.find((p) => p.isDefault))

  function itemsForDay(day: Date) {
    const dayTasks = tasks.filter((t) => t.workspaceId === activeWorkspaceId
      && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), day)) || (!t.scheduledStart && t.deadline && isSameDay(new Date(t.deadline), day))))
    const dayMeetings = meetings.filter((m) => m.workspaceId === activeWorkspaceId && isSameDay(new Date(m.start), day))
    return [
      ...dayMeetings.map((m) => ({ kind: 'meeting' as const, time: m.start, item: m })),
      ...dayTasks.map((t) => ({ kind: 'task' as const, time: t.scheduledStart ?? t.deadline!, item: t })),
    ].sort((a, b) => a.time.localeCompare(b.time))
  }

  function handleDrop(day: Date) {
    if (!dragId) return
    const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === activeWorkspaceId), meetings.filter((m) => m.workspaceId === activeWorkspaceId), dragId.kind === 'task' ? dragId.id : undefined)

    if (dragId.kind === 'task') {
      const task = tasks.find((t) => t.id === dragId.id)
      if (!task?.scheduledStart) return
      const original = new Date(task.scheduledStart)
      const newStart = setMinutes(setHours(day, original.getHours()), original.getMinutes())
      const durationMs = task.scheduledEnd ? new Date(task.scheduledEnd).getTime() - original.getTime() : (task.estimatedMinutes ?? 30) * 60000
      const newEnd = new Date(newStart.getTime() + durationMs)
      if (hasConflict(newStart, newEnd, busy)) { alert('That day already has a conflicting task or meeting at this time.'); return }
      updateTask(task.id, { scheduledStart: newStart.toISOString(), scheduledEnd: newEnd.toISOString() })
    } else {
      const meeting = meetings.find((m) => m.id === dragId.id)
      if (!meeting) return
      const original = new Date(meeting.start)
      const newStart = setMinutes(setHours(day, original.getHours()), original.getMinutes())
      const durationMs = new Date(meeting.end).getTime() - original.getTime()
      const newEnd = new Date(newStart.getTime() + durationMs)
      const busyExclMeeting = getBusyIntervals(tasks.filter((t) => t.workspaceId === activeWorkspaceId), meetings.filter((m) => m.workspaceId === activeWorkspaceId && m.id !== meeting.id))
      if (hasConflict(newStart, newEnd, busyExclMeeting)) { alert('That day already has a conflicting task or meeting at this time.'); return }
      updateMeeting(meeting.id, { start: newStart.toISOString(), end: newEnd.toISOString() })
    }
    setDragId(null)
  }

  function quickAdd(day: Date) {
    const title = quickTitle[day.toISOString()]?.trim()
    if (!title || !defaultProject) return
    addTask({ title, projectId: defaultProject.id, scheduledStart: setHours(day, 9).toISOString(), estimatedMinutes: 30 })
    setQuickTitle((q) => ({ ...q, [day.toISOString()]: '' }))
  }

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

      <div className="grid min-h-0 flex-1 grid-cols-7 gap-px overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-border)]">
        {days.map((day) => {
          const isToday = isSameDay(day, new Date())
          return (
            <div
              key={day.toISOString()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(day)}
              className={cx('flex min-w-[9.5rem] flex-col bg-[var(--color-surface)] bg-[repeating-linear-gradient(to_bottom,transparent,transparent_27px,var(--color-border)_28px)] bg-[length:100%_28px] px-2 pt-2', isToday && 'bg-[var(--color-task-bg)]')}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <p className={cx('text-xs font-medium', isToday && 'text-[var(--color-accent)]')}>{format(day, 'EEE')} <span className="text-[var(--color-text-faint)]">{format(day, 'd')}</span></p>
                <button onClick={() => openMeeting({ start: setHours(day, 9).toISOString(), end: setMinutes(setHours(day, 9), 30).toISOString() })} className="text-[var(--color-text-faint)] hover:text-[var(--color-text)]"><Plus size={13} /></button>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto">
                {itemsForDay(day).map(({ kind, item }) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDragId({ kind, id: item.id })}
                    onClick={() => setSelected(kind === 'task' ? { task: item as Task } : { meeting: item as Meeting })}
                    className={cx(
                      'cursor-grab rounded px-1.5 py-1 text-[11px] leading-tight',
                      kind === 'meeting' ? 'bg-[var(--color-meeting-bg)] text-[var(--color-meeting)]' : (item as Task).status === 'done' ? 'bg-[var(--color-completed-bg)] text-[var(--color-completed)]' : 'bg-[var(--color-task-bg)] text-[var(--color-task)]',
                    )}
                  >
                    <div className="flex items-center gap-1">
                      {kind === 'task' && <ProjectDot projectId={(item as Task).projectId} />}
                      <span className="truncate font-medium">{item.title}</span>
                    </div>
                    <span className="text-[10px] opacity-80">{formatTime(kind === 'meeting' ? (item as Meeting).start : (item as Task).scheduledStart ?? (item as Task).deadline!)}</span>
                  </div>
                ))}
              </div>
              <input
                value={quickTitle[day.toISOString()] ?? ''}
                onChange={(e) => setQuickTitle((q) => ({ ...q, [day.toISOString()]: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && quickAdd(day)}
                placeholder="+ quick task"
                className="mb-2 mt-1 w-full bg-transparent text-[11px] text-[var(--color-text-faint)] outline-none placeholder:text-[var(--color-text-faint)]"
              />
            </div>
          )
        })}
      </div>

      {selected && <EventDetailPanel task={selected.task} meeting={selected.meeting} onClose={() => setSelected(null)} />}
    </div>
  )
}
