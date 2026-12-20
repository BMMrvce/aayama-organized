import { addDays, format, isSameDay, isWithinInterval, startOfWeek } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'

export function WeeklyOverviewWidget({ workspaceId }: { workspaceId: string }) {
  const { tasks, meetings, workingHours } = useAppStore()
  const navigate = useNavigate()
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
    const isWorking = workingHours.workingDays.includes(d.getDay())
    const dayTasks = tasks.filter((t) => t.workspaceId === workspaceId && t.scheduledStart && isSameDay(new Date(t.scheduledStart), d))
    const dayMeetings = meetings.filter((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), d))
    const taskMinutes = dayTasks.reduce((s, t) => s + (t.estimatedMinutes ?? 0), 0)
    const meetingMinutes = dayMeetings.reduce((s, m) => s + (new Date(m.end).getTime() - new Date(m.start).getTime()) / 60000, 0)
    const workload = taskMinutes + meetingMinutes
    const available = isWorking ? dailyMinutesAvailable : 0
    return {
      date: d, taskCount: dayTasks.length, meetingCount: dayMeetings.length,
      workload, available, overloaded: isWorking && workload > available,
      deadlines: dayTasks.filter((t) => t.deadline && isSameDay(new Date(t.deadline), d)).length,
    }
  })

  const weekInterval = { start: weekStart, end: addDays(weekStart, 7) }
  const weekTasks = tasks.filter((t) => t.workspaceId === workspaceId && t.scheduledStart && isWithinInterval(new Date(t.scheduledStart), weekInterval))
  const completed = weekTasks.filter((t) => t.status === 'done').length
  const completionPct = weekTasks.length ? Math.round((completed / weekTasks.length) * 100) : 0

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="grid grid-cols-7 gap-1.5">
        {perDay.map((d) => (
          <button
            key={d.date.toISOString()}
            onClick={() => navigate('/calendar')}
            className={cx(
              'flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-center hover:bg-[var(--color-surface-sunken)]',
              d.overloaded ? 'border-[var(--color-meeting)]/40 bg-[var(--color-meeting-bg)]' : 'border-[var(--color-border)]',
              isSameDay(d.date, new Date()) && 'ring-1 ring-[var(--color-accent)]',
            )}
          >
            <span className="text-[10px] text-[var(--color-text-faint)]">{format(d.date, 'EEE')}</span>
            <span className="text-xs font-semibold">{format(d.date, 'd')}</span>
            <div className="flex gap-0.5">
              {d.taskCount > 0 && <span className="h-1 w-1 rounded-full bg-[var(--color-task)]" />}
              {d.meetingCount > 0 && <span className="h-1 w-1 rounded-full bg-[var(--color-meeting)]" />}
            </div>
            <span className="text-[9px] text-[var(--color-text-faint)]">{Math.round(d.workload)}m</span>
          </button>
        ))}
      </div>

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
    </div>
  )
}
