import { addMinutes, format } from 'date-fns'
import {
  Calendar, CheckSquare, X,
} from 'lucide-react'
import {
  createContext, useContext, useEffect, useState, type ReactNode,
} from 'react'
import { useAppStore } from '@/data/store'
import { getBusyIntervals, hasConflict } from '@/lib/scheduling'
import { cx } from '@/lib/utils'
import { useToast } from '@/components/toast/ToastProvider'
import type { TaskPriority } from '@/types'

interface Ctx {
  openTask: (defaults?: { projectId?: string; scheduledStart?: string; scheduledEnd?: string }) => void
  openMeeting: (defaults?: { projectId?: string; start?: string; end?: string }) => void
}
const QuickCreateContext = createContext<Ctx | null>(null)

export function useQuickCreate() {
  const ctx = useContext(QuickCreateContext)
  if (!ctx) throw new Error('useQuickCreate must be used within QuickCreateProvider')
  return ctx
}

type Kind = 'task' | 'meeting'

function dateStr(d: Date) { return format(d, 'yyyy-MM-dd') }
function timeStr(d: Date) { return format(d, 'HH:mm') }
function roundedNow() {
  const d = new Date()
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0)
  return d
}
function combine(date: string, time: string) {
  return new Date(`${date}T${time}:00`)
}

const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: 'bg-[var(--color-unscheduled)]',
  medium: 'bg-[var(--color-meeting)]',
  high: 'bg-[var(--color-meeting)]',
  urgent: 'bg-[var(--color-meeting)]',
}

export function QuickCreateProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('task')
  const { projects, tasks, meetings, activeWorkspaceId, addTask, addMeeting } = useAppStore()
  const { showToast } = useToast()
  const defaultProject = projects.find((p) => p.isDefault) ?? projects[0]

  const [title, setTitle] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [date, setDate] = useState(dateStr(new Date()))
  const [startTime, setStartTime] = useState(timeStr(roundedNow()))
  const [endTime, setEndTime] = useState(timeStr(addMinutes(roundedNow(), 30)))
  const [error, setError] = useState<string | null>(null)

  function resetAndClose() {
    setOpen(false)
    setTitle(''); setPriority('medium'); setError(null)
  }

  // Escape closes, same as the explicit close button.
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') resetAndClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  function submit() {
    if (!title.trim()) { setError('Title is required.'); return }
    const pid = projectId || defaultProject?.id
    if (!pid) return
    const start = combine(date, startTime)
    const end = combine(date, endTime)
    if (end <= start) { setError('End time must be after start time.'); return }

    const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === activeWorkspaceId), meetings.filter((m) => m.workspaceId === activeWorkspaceId))

    if (kind === 'task') {
      const estimatedMinutes = Math.round((end.getTime() - start.getTime()) / 60000)
      if (hasConflict(start, end, busy)) {
        // Per spec: don't silently create a conflicting block — still create
        // the task (with its deadline) but flag it as unschedulable at this time.
        addTask({ title, projectId: pid, priority, estimatedMinutes, deadline: end.toISOString(), unschedulable: true })
        resetAndClose()
        showToast('That time overlaps an existing task or meeting, so the task was created unscheduled and flagged — reschedule it from the Calendar.', 'warning')
        return
      }
      addTask({ title, projectId: pid, priority, estimatedMinutes, scheduledStart: start.toISOString(), scheduledEnd: end.toISOString() })
    } else {
      if (hasConflict(start, end, busy)) {
        setError('This time overlaps an existing task or meeting. Choose a different time.')
        return
      }
      addMeeting({ title, projectId: pid, priority, start: start.toISOString(), end: end.toISOString() })
    }
    resetAndClose()
  }

  function openWith(k: Kind, d?: { projectId?: string; scheduledStart?: string; scheduledEnd?: string; start?: string; end?: string }) {
    setKind(k)
    setOpen(true)
    setTitle(''); setPriority('medium'); setError(null)
    setProjectId(d?.projectId ?? '')
    const startIso = d?.scheduledStart ?? d?.start
    const endIso = d?.scheduledEnd ?? d?.end
    const start = startIso ? new Date(startIso) : roundedNow()
    const end = endIso ? new Date(endIso) : addMinutes(start, 30)
    setDate(dateStr(start)); setStartTime(timeStr(start)); setEndTime(timeStr(end))
  }

  return (
    <QuickCreateContext.Provider
      value={{
        openTask: (d) => openWith('task', d),
        openMeeting: (d) => openWith('meeting', d),
      }}
    >
      {children}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={resetAndClose}>
          <div
            className="w-full max-w-[440px] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold">Schedule</h3>
              <button onClick={resetAndClose} className="text-[var(--color-text-faint)] hover:text-[var(--color-text)]"><X size={16} /></button>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => setKind('task')}
                className={cx(
                  'flex items-center justify-center gap-1.5 rounded-md border py-2 text-sm font-medium transition-colors',
                  kind === 'task'
                    ? 'border-[var(--color-task)] bg-[var(--color-task-bg)] text-[var(--color-task)]'
                    : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]',
                )}
              >
                <CheckSquare size={15} /> Task
              </button>
              <button
                onClick={() => setKind('meeting')}
                className={cx(
                  'flex items-center justify-center gap-1.5 rounded-md border py-2 text-sm font-medium transition-colors',
                  kind === 'meeting'
                    ? 'border-[var(--color-meeting)] bg-[var(--color-meeting-bg)] text-[var(--color-meeting)]'
                    : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]',
                )}
              >
                <Calendar size={15} /> Meeting
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Title</label>
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  placeholder={kind === 'task' ? 'Enter task title' : 'Enter meeting title'}
                  className="w-full min-w-0 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none focus:border-[var(--color-border-strong)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Project</label>
                <select
                  value={projectId || defaultProject?.id || ''}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full min-w-0 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                >
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Start time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-w-0 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">End time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-w-0 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Priority</label>
                <div className="relative">
                  <span className={cx('pointer-events-none absolute left-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full', PRIORITY_DOT[priority])} />
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full min-w-0 rounded-md border border-[var(--color-border)] py-1.5 pl-6 pr-2.5 text-sm outline-none"
                  >
                    <option value="low">Low priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="high">High priority</option>
                    <option value="urgent">Urgent priority</option>
                  </select>
                </div>
              </div>

              {error && (
                <p className="rounded-md bg-[var(--color-meeting-bg)] px-2.5 py-1.5 text-xs text-[var(--color-meeting)]">{error}</p>
              )}

              <button
                onClick={submit}
                className="w-full rounded-md bg-[var(--color-accent)] py-1.5 text-sm font-medium text-[var(--color-surface)]"
              >
                {kind === 'task' ? 'Create Task' : 'Create Meeting'}
              </button>
            </div>
          </div>
        </div>
      )}
    </QuickCreateContext.Provider>
  )
}
