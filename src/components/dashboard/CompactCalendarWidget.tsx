import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay,
  isSameMonth, startOfMonth, startOfWeek, subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx, formatTime } from '@/lib/utils'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import { ProjectBadge } from '@/components/shared/ProjectBadge'

export function CompactCalendarWidget({ workspaceId }: { workspaceId: string }) {
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState<Date | null>(null)
  const { tasks, meetings } = useAppStore()
  const { openTask, openMeeting } = useQuickCreate()

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [month])

  const dayHasTask = (d: Date) => tasks.some((t) => t.workspaceId === workspaceId
    && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), d)) || (t.deadline && isSameDay(new Date(t.deadline), d))))
  const dayHasMeeting = (d: Date) => meetings.some((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), d))

  const selectedTasks = selected ? tasks.filter((t) => t.workspaceId === workspaceId
    && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), selected)) || (t.deadline && isSameDay(new Date(t.deadline), selected)))) : []
  const selectedMeetings = selected ? meetings.filter((m) => m.workspaceId === workspaceId && isSameDay(new Date(m.start), selected)) : []

  return (
    <div className="relative flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={() => setMonth(subMonths(month, 1))} className="rounded p-1 hover:bg-[var(--color-surface-sunken)]"><ChevronLeft size={14} /></button>
        <p className="text-xs font-medium">{format(month, 'MMMM yyyy')}</p>
        <button onClick={() => setMonth(addMonths(month, 1))} className="rounded p-1 hover:bg-[var(--color-surface-sunken)]"><ChevronRight size={14} /></button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-[var(--color-text-faint)]">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid flex-1 grid-cols-7 gap-0.5">
        {days.map((d) => (
          <button
            key={d.toISOString()}
            onClick={() => setSelected(d)}
            className={cx(
              'flex flex-col items-center justify-center rounded py-1 text-[11px] hover:bg-[var(--color-surface-sunken)]',
              !isSameMonth(d, month) && 'text-[var(--color-text-faint)]',
              isSameDay(d, new Date()) && 'bg-[var(--color-surface-sunken)] font-semibold',
            )}
          >
            {format(d, 'd')}
            <span className="flex h-1.5 gap-0.5">
              {dayHasTask(d) && <span className="h-1 w-1 rounded-full bg-[var(--color-task)]" />}
              {dayHasMeeting(d) && <span className="h-1 w-1 rounded-full bg-[var(--color-meeting)]" />}
            </span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="absolute inset-0 z-10 flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{format(selected, 'EEEE, MMM d')}</p>
            <button onClick={() => setSelected(null)}><X size={14} /></button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {selectedMeetings.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-md bg-[var(--color-meeting-bg)] px-2 py-1 text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-meeting)]" />
                <span className="flex-1 truncate">{m.title}</span>
                <span className="text-[var(--color-text-muted)]">{formatTime(m.start)}</span>
              </div>
            ))}
            {selectedTasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2 rounded-md bg-[var(--color-task-bg)] px-2 py-1 text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-task)]" />
                <span className="flex-1 truncate">{t.title}</span>
                <ProjectBadge projectId={t.projectId} />
              </div>
            ))}
            {selectedMeetings.length === 0 && selectedTasks.length === 0 && (
              <p className="py-4 text-center text-xs text-[var(--color-text-faint)]">Nothing scheduled.</p>
            )}
          </div>
          <div className="mt-2 flex gap-1.5">
            <button
              onClick={() => { openTask({ scheduledStart: selected.toISOString() }); setSelected(null) }}
              className="flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--color-border)] py-1 text-xs hover:bg-[var(--color-surface-sunken)]"
            >
              <Plus size={12} /> Task
            </button>
            <button
              onClick={() => { openMeeting({ start: selected.toISOString() }); setSelected(null) }}
              className="flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--color-border)] py-1 text-xs hover:bg-[var(--color-surface-sunken)]"
            >
              <Plus size={12} /> Meeting
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
