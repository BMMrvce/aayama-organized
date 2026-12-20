import { addMinutes, format } from 'date-fns'
import { X } from 'lucide-react'
import {
  createContext, useContext, useState, type ReactNode,
} from 'react'
import { useAppStore } from '@/data/store'
import { getBusyIntervals, hasConflict } from '@/lib/scheduling'
import type { TaskPriority } from '@/types'

interface Ctx {
  openTask: (defaults?: { projectId?: string; scheduledStart?: string }) => void
  openMeeting: (defaults?: { projectId?: string; start?: string; end?: string }) => void
}
const QuickCreateContext = createContext<Ctx | null>(null)

export function useQuickCreate() {
  const ctx = useContext(QuickCreateContext)
  if (!ctx) throw new Error('useQuickCreate must be used within QuickCreateProvider')
  return ctx
}

type Mode = { kind: 'task'; projectId?: string; scheduledStart?: string }
  | { kind: 'meeting'; projectId?: string; start?: string; end?: string }
  | null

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

export function QuickCreateProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(null)
  const { projects, tasks, meetings, activeWorkspaceId, addTask, addMeeting } = useAppStore()
  const defaultProject = projects.find((p) => p.isDefault) ?? projects[0]

  const [title, setTitle] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [minutes, setMinutes] = useState(30)
  const [date, setDate] = useState(dateStr(new Date()))
  const [startTime, setStartTime] = useState(timeStr(roundedNow()))
  const [endTime, setEndTime] = useState(timeStr(addMinutes(roundedNow(), 30)))
  const [conflictWarning, setConflictWarning] = useState<string | null>(null)

  function reset() {
    setMode(null); setTitle(''); setPriority('medium'); setMinutes(30); setConflictWarning(null)
  }

  function submit() {
    if (!mode || !title.trim()) return
    const pid = projectId || defaultProject?.id
    if (!pid) return

    if (mode.kind === 'task') {
      const start = combine(date, startTime)
      const end = addMinutes(start, minutes)
      const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === activeWorkspaceId), meetings.filter((m) => m.workspaceId === activeWorkspaceId))
      if (hasConflict(start, end, busy)) {
        // Per spec: don't silently create a conflicting block — still create
        // the task (with its deadline) but flag it as unschedulable at this time.
        addTask({ title, projectId: pid, priority, estimatedMinutes: minutes, deadline: end.toISOString(), unschedulable: true })
        reset()
        alert('That time overlaps an existing task or meeting, so the task was created unscheduled and flagged — reschedule it from the Calendar.')
        return
      }
      addTask({ title, projectId: pid, priority, estimatedMinutes: minutes, scheduledStart: start.toISOString(), scheduledEnd: end.toISOString() })
    } else {
      const start = combine(date, startTime)
      const end = combine(date, endTime)
      const busy = getBusyIntervals(tasks.filter((t) => t.workspaceId === activeWorkspaceId), meetings.filter((m) => m.workspaceId === activeWorkspaceId))
      if (hasConflict(start, end, busy)) {
        setConflictWarning('This time overlaps an existing task or meeting. Choose a different time.')
        return
      }
      addMeeting({ title, projectId: pid, priority, start: start.toISOString(), end: end.toISOString() })
    }
    reset()
  }

  return (
    <QuickCreateContext.Provider
      value={{
        openTask: (d) => {
          setMode({ kind: 'task', ...d }); setProjectId(d?.projectId ?? '')
          const start = d?.scheduledStart ? new Date(d.scheduledStart) : roundedNow()
          setDate(dateStr(start)); setStartTime(timeStr(start))
        },
        openMeeting: (d) => {
          setMode({ kind: 'meeting', ...d }); setProjectId(d?.projectId ?? '')
          const start = d?.start ? new Date(d.start) : roundedNow()
          const end = d?.end ? new Date(d.end) : addMinutes(start, 30)
          setDate(dateStr(start)); setStartTime(timeStr(start)); setEndTime(timeStr(end))
        },
      }}
    >
      {children}
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={reset}>
          <div
            className="w-full max-w-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{mode.kind === 'task' ? 'New task' : 'New meeting'}</h3>
              <button onClick={reset} className="text-[var(--color-text-faint)]"><X size={16} /></button>
            </div>
            <div className="space-y-2.5">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder={mode.kind === 'task' ? 'Task title' : 'Meeting title'}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none focus:border-[var(--color-border-strong)]"
              />

              <select
                value={projectId || defaultProject?.id || ''}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
              >
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>

              <div className="flex gap-2">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                />
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-28 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                />
                {mode.kind === 'meeting' && (
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-28 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  />
                )}
              </div>

              <div className="flex gap-2">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                >
                  <option value="low">Low priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="high">High priority</option>
                  <option value="urgent">Urgent priority</option>
                </select>
                {mode.kind === 'task' && (
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                    title="Estimated duration (minutes)"
                    className="w-24 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  />
                )}
              </div>

              {conflictWarning && (
                <p className="rounded-md bg-[var(--color-meeting-bg)] px-2.5 py-1.5 text-xs text-[var(--color-meeting)]">{conflictWarning}</p>
              )}

              <button
                onClick={submit}
                className="w-full rounded-md bg-[var(--color-accent)] py-1.5 text-sm font-medium text-[var(--color-surface)]"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </QuickCreateContext.Provider>
  )
}
