import {
  eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek,
} from 'date-fns'
import { useAppStore } from '@/data/store'
import { cx, formatTime, projectColorClasses } from '@/lib/utils'
import { ProjectDot } from '@/components/shared/ProjectBadge'
import type { Meeting, Task } from '@/types'

export function MonthView({
  month, workspaceId, onSelectEvent, onCreateAt, onSelectDay,
}: {
  month: Date
  workspaceId: string
  onSelectEvent: (e: { task?: Task; meeting?: Meeting }) => void
  onCreateAt: (date: Date) => void
  onSelectDay: (date: Date) => void
}) {
  const { tasks, meetings, projects } = useAppStore()
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  })

  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-7 border-b border-[var(--color-border)] text-xs font-medium text-[var(--color-text-faint)]">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 py-1.5">{d}</div>)}
      </div>
      <div className="grid flex-1 grid-cols-7 grid-rows-6">
        {days.map((d) => {
          const dayTasks = tasks.filter((t) => t.workspaceId === workspaceId
            && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), d)) || (!t.scheduledStart && t.deadline && isSameDay(new Date(t.deadline), d))))
          const dayMeetings = meetings.filter((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), d))
          return (
            <div
              key={d.toISOString()}
              onClick={() => onSelectDay(d)}
              onDoubleClick={() => onCreateAt(d)}
              className={cx('flex cursor-pointer flex-col gap-0.5 border-b border-r border-[var(--color-border)] p-1.5 hover:bg-[var(--color-surface-sunken)]', !isSameMonth(d, month) && 'bg-[var(--color-surface-muted)]')}
            >
              <span className={cx('text-xs', isSameDay(d, new Date()) ? 'flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-accent)] font-semibold text-[var(--color-surface)]' : 'text-[var(--color-text-muted)]')}>
                {format(d, 'd')}
              </span>
              <div className="flex-1 space-y-0.5 overflow-hidden">
                {dayMeetings.slice(0, 2).map((m) => (
                  <button key={m.id} onClick={(e) => { e.stopPropagation(); onSelectEvent({ meeting: m }) }} className="flex w-full items-center gap-1 truncate rounded bg-[var(--color-meeting-bg)] px-1 py-0.5 text-left text-[10px] text-[var(--color-meeting)]">
                    <span className="truncate">{formatTime(m.start)} {m.title}</span>
                  </button>
                ))}
                {dayTasks.slice(0, 2).map((t) => {
                  const project = projects.find((p) => p.id === t.projectId)
                  const pc = projectColorClasses(project?.color ?? 'project-1')
                  return (
                    <button key={t.id} onClick={(e) => { e.stopPropagation(); onSelectEvent({ task: t }) }} className={cx('flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[10px]', t.status === 'done' ? 'bg-[var(--color-completed-bg)] text-[var(--color-completed)] line-through opacity-70' : cx(pc.bg, pc.text))}>
                      <ProjectDot projectId={t.projectId} />
                      <span className="truncate">{t.title}</span>
                    </button>
                  )
                })}
                {(dayTasks.length + dayMeetings.length) > 4 && (
                  <p className="px-1 text-[10px] text-[var(--color-text-faint)]">+{dayTasks.length + dayMeetings.length - 4} more</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
