import { CalendarDays, X } from 'lucide-react'
import { format } from 'date-fns'
import { ProjectDot } from '@/components/shared/ProjectBadge'
import { formatTime } from '@/lib/utils'
import type { Meeting, Task } from '@/types'

export function DayDetailPanel({
  date, tasks, meetings, onSelectEvent, onClose,
}: {
  date: Date
  tasks: Task[]
  meetings: Meeting[]
  onSelectEvent: (e: { task?: Task; meeting?: Meeting }) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end bg-black/20" onClick={onClose}>
      <div className="h-full w-full max-w-sm overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays size={15} />
            <h3 className="text-sm font-semibold">{format(date, 'EEEE, MMM d')}</h3>
          </div>
          <button onClick={onClose}><X size={16} /></button>
        </div>

        <div className="space-y-1">
          {meetings.map((m) => (
            <button
              key={m.id}
              onClick={() => onSelectEvent({ meeting: m })}
              className="flex w-full items-center gap-2 rounded-md bg-[var(--color-meeting-bg)] px-2 py-1.5 text-left text-xs"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-meeting)]" />
              <span className="flex-1 truncate">{m.title}</span>
              <span className="text-[var(--color-text-muted)]">{formatTime(m.start)}</span>
            </button>
          ))}
          {tasks.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectEvent({ task: t })}
              className="flex w-full items-center gap-2 rounded-md bg-[var(--color-task-bg)] px-2 py-1.5 text-left text-xs"
            >
              <ProjectDot projectId={t.projectId} />
              <span className="flex-1 truncate">{t.title}</span>
            </button>
          ))}
          {meetings.length === 0 && tasks.length === 0 && (
            <p className="py-4 text-center text-xs text-[var(--color-text-faint)]">Nothing scheduled.</p>
          )}
        </div>
      </div>
    </div>
  )
}
