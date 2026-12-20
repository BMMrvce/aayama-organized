import { ArrowLeft, Folder, Link as LinkIcon, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatDateShort, projectColorClasses } from '@/lib/utils'
import { ProjectBadge } from '@/components/shared/ProjectBadge'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'

type Tab = 'tasks' | 'emails' | 'notes' | 'files' | 'settings'

export function ProjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = useAppStore((s) => s.projects.find((p) => p.id === id))
  const { tasks, emails, notes, completeTask, updateProject, addNote } = useAppStore()
  const { openTask } = useQuickCreate()
  const [tab, setTab] = useState<Tab>('tasks')

  if (!project) {
    return <div className="p-6 text-sm text-[var(--color-text-muted)]">Project not found. <Link to="/projects" className="underline">Back to Projects</Link></div>
  }

  const c = projectColorClasses(project.color)
  const projectTasks = tasks.filter((t) => t.projectId === project.id)
  const projectNotes = notes.filter((n) => n.projectId === project.id)
  const addresses = project.contactEmails
  const projectEmails = emails.filter((e) => e.projectId === project.id
    || addresses.includes(e.sender) || e.recipients.some((r) => addresses.includes(r)))

  const TABS: { key: Tab; label: string }[] = [
    { key: 'tasks', label: 'Tasks' }, { key: 'emails', label: 'Emails' }, { key: 'notes', label: 'Notes' },
    { key: 'files', label: 'Files' }, { key: 'settings', label: 'Settings' },
  ]

  return (
    <div className="flex h-full flex-col p-5">
      <button onClick={() => navigate('/projects')} className="mb-3 flex w-fit items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
        <ArrowLeft size={13} /> Projects
      </button>
      <div className="mb-4 flex items-center gap-2.5">
        <span className={`h-3 w-3 rounded-full ${c.dot}`} />
        <h1 className="text-lg font-semibold tracking-tight">{project.name}</h1>
        <span className="rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-muted)]">{project.status.replace('_', ' ')}</span>
      </div>

      <div className="mb-4 flex gap-1 border-b border-[var(--color-border)]">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={cx('border-b-2 px-3 py-2 text-sm', tab === t.key ? 'border-[var(--color-accent)] font-medium' : 'border-transparent text-[var(--color-text-muted)]')}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'tasks' && (
          <div className="space-y-1.5">
            <button onClick={() => openTask({ projectId: project.id })} className="mb-2 flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]"><Plus size={13} /> New task</button>
            {projectTasks.length === 0 && <p className="text-sm text-[var(--color-text-faint)]">No tasks yet.</p>}
            {projectTasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm">
                <input type="checkbox" checked={t.status === 'done'} onChange={() => completeTask(t.id)} />
                <span className={cx('flex-1', t.status === 'done' && 'text-[var(--color-text-faint)] line-through')}>{t.title}</span>
                <span className="rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[11px] uppercase text-[var(--color-text-muted)]">{t.priority}</span>
                {t.deadline && <span className="text-xs text-[var(--color-text-faint)]">{formatDateShort(t.deadline)}</span>}
              </div>
            ))}
          </div>
        )}

        {tab === 'emails' && (
          <div className="space-y-1.5">
            <p className="mb-2 text-xs text-[var(--color-text-faint)]">Matched automatically against this project's configured contact addresses.</p>
            {projectEmails.length === 0 && <p className="text-sm text-[var(--color-text-faint)]">No emails matched yet. Add contact addresses under Settings.</p>}
            {projectEmails.map((e) => (
              <div key={e.id} className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm">
                <div className="flex justify-between"><span className="font-medium">{e.subject}</span><span className="text-xs text-[var(--color-text-faint)]">{formatDateShort(e.receivedAt)}</span></div>
                <p className="text-xs text-[var(--color-text-muted)]">{e.sender}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-1.5">
            <button
              onClick={() => { const n = addNote({ collection: 'project_notes', title: 'Untitled note', projectId: project.id, color: project.color }); navigate(`/notes/${n.id}`) }}
              className="mb-2 flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]"
            ><Plus size={13} /> New note</button>
            {projectNotes.length === 0 && <p className="text-sm text-[var(--color-text-faint)]">No notes yet.</p>}
            {projectNotes.map((n) => (
              <Link key={n.id} to={`/notes/${n.id}`} className="block rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm hover:border-[var(--color-border-strong)]">{n.title}</Link>
            ))}
          </div>
        )}

        {tab === 'files' && (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-8 text-center">
            <Folder size={28} className="mx-auto mb-2 text-[var(--color-text-faint)]" />
            {project.oneDriveFolderId ? (
              <p className="text-sm text-[var(--color-text-muted)]">Connected to OneDrive folder <span className="font-medium text-[var(--color-text)]">{project.oneDriveFolderId}</span>. File browsing is simulated in this build.</p>
            ) : (
              <>
                <p className="mb-2 text-sm text-[var(--color-text-muted)]">No OneDrive folder connected.</p>
                <button onClick={() => setTab('settings')} className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs"><LinkIcon size={13} /> Connect in Settings</button>
              </>
            )}
            <p className="mt-3 text-[11px] text-[var(--color-text-faint)]">OneDrive OAuth is a simulated integration in this build — see Settings → Integrations.</p>
          </div>
        )}

        {tab === 'settings' && (
          <div className="max-w-md space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Name</label>
              <input value={project.name} onChange={(e) => updateProject(project.id, { name: e.target.value })} className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Status</label>
              <select value={project.status} onChange={(e) => updateProject(project.id, { status: e.target.value as typeof project.status })} className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm">
                <option value="active">Active</option><option value="on_hold">On hold</option><option value="completed">Completed</option><option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Description</label>
              <textarea value={project.description ?? ''} onChange={(e) => updateProject(project.id, { description: e.target.value })} rows={3} className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Contact email addresses (comma-separated)</label>
              <input
                defaultValue={project.contactEmails.join(', ')}
                onBlur={(e) => updateProject(project.id, { contactEmails: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">OneDrive folder (simulated)</label>
              <input
                defaultValue={project.oneDriveFolderId ?? ''}
                placeholder="e.g. /Projects/Aayama"
                onBlur={(e) => updateProject(project.id, { oneDriveFolderId: e.target.value || undefined })}
                className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm"
              />
            </div>
            <ProjectBadge projectId={project.id} />
          </div>
        )}
      </div>
    </div>
  )
}
