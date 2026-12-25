import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { projectColorClasses, formatDateShort } from '@/lib/utils'

export function ProjectsPage() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const allProjects = useAppStore((s) => s.projects)
  const tasks = useAppStore((s) => s.tasks)
  const addProject = useAppStore((s) => s.addProject)
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const projects = allProjects.filter((p) => p.workspaceId === activeWorkspaceId)

  function create() {
    if (!name.trim()) return
    const p = addProject({ name: name.trim() })
    setName(''); setCreating(false)
    navigate(`/projects/${p.id}`)
  }

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-tight">Projects</h1>
        <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]">
          <Plus size={13} /> New project
        </button>
      </div>

      {creating && (
        <div className="mb-4 flex gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} placeholder="Project name" className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none" />
          <button onClick={create} className="rounded-md bg-[var(--color-accent)] px-3 py-1.5 text-sm font-medium text-[var(--color-surface)]">Create</button>
          <button onClick={() => setCreating(false)} className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm">Cancel</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const c = projectColorClasses(p.color)
          const projectTasks = tasks.filter((t) => t.projectId === p.id)
          const done = projectTasks.filter((t) => t.status === 'done').length
          const pct = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : p.completionPct
          return (
            <button
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="flex flex-col gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-left hover:border-[var(--color-border-strong)]"
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium ${c.bg} ${c.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} /> {p.status.replace('_', ' ')}
                </span>
                {p.isDefault && <span className="text-[10px] text-[var(--color-text-faint)]">Default</span>}
              </div>
              <h3 className="text-sm font-semibold">{p.name}</h3>
              {p.description && <p className="line-clamp-2 text-xs text-[var(--color-text-muted)]">{p.description}</p>}
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-[var(--color-text-muted)]">
                  <span>Progress</span><span>{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                  <div className={`h-full rounded-full ${c.dot}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              {p.nextDeadline && <p className="text-[11px] text-[var(--color-text-faint)]">Next deadline: {formatDateShort(p.nextDeadline)}</p>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
