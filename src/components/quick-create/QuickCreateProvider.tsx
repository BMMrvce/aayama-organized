import { X } from 'lucide-react'
import {
  createContext, useContext, useState, type ReactNode,
} from 'react'
import { useAppStore } from '@/data/store'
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

export function QuickCreateProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(null)
  const { projects, addTask, addMeeting } = useAppStore()
  const defaultProject = projects.find((p) => p.isDefault) ?? projects[0]

  const [title, setTitle] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [minutes, setMinutes] = useState(30)

  function close() { setMode(null); setTitle(''); setPriority('medium'); setMinutes(30) }

  function submit() {
    if (!mode || !title.trim()) return
    const pid = projectId || defaultProject?.id
    if (!pid) return
    if (mode.kind === 'task') {
      addTask({ title, projectId: pid, priority, estimatedMinutes: minutes, scheduledStart: mode.scheduledStart })
    } else {
      const start = mode.start ?? new Date().toISOString()
      const end = mode.end ?? new Date(new Date(start).getTime() + 30 * 60000).toISOString()
      addMeeting({ title, projectId: pid, start, end })
    }
    close()
  }

  return (
    <QuickCreateContext.Provider
      value={{
        openTask: (d) => { setMode({ kind: 'task', ...d }); setProjectId(d?.projectId ?? ''); },
        openMeeting: (d) => { setMode({ kind: 'meeting', ...d }); setProjectId(d?.projectId ?? ''); },
      }}
    >
      {children}
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={close}>
          <div
            className="w-full max-w-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{mode.kind === 'task' ? 'New task' : 'New meeting'}</h3>
              <button onClick={close} className="text-[var(--color-text-faint)]"><X size={16} /></button>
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
              {mode.kind === 'task' && (
                <div className="flex gap-2">
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                    className="w-24 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none"
                  />
                </div>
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
