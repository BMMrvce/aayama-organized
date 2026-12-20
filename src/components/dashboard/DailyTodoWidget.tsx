import { isSameDay } from 'date-fns'
import { Check, Kanban, List, Plus, StickyNote } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAppStore } from '@/data/store'
import { PRIORITY_RANK, cx, formatTime } from '@/lib/utils'
import { ProjectBadge } from '@/components/shared/ProjectBadge'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'

type SortKey = 'time' | 'priority' | 'project'

export function DailyTodoWidget({ workspaceId }: { workspaceId: string }) {
  const { tasks, meetings, completeTask, addNote, updateTask, projects } = useAppStore()
  const { openTask } = useQuickCreate()
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [sortKey, setSortKey] = useState<SortKey>('time')
  const [projectFilter, setProjectFilter] = useState<string>('all')

  const today = new Date()
  const todaysTasks = useMemo(() => tasks.filter((t) =>
    t.workspaceId === workspaceId
    && (projectFilter === 'all' || t.projectId === projectFilter)
    && ((t.scheduledStart && isSameDay(new Date(t.scheduledStart), today))
      || (t.deadline && isSameDay(new Date(t.deadline), today))
      || (!t.scheduledStart && !t.deadline && t.status !== 'done')),
  ), [tasks, workspaceId, projectFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const todaysMeetings = useMemo(() => meetings.filter((m) =>
    m.workspaceId === workspaceId && isSameDay(new Date(m.start), today),
  ), [meetings, workspaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => [...todaysTasks].sort((a, b) => {
    if (sortKey === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    if (sortKey === 'project') return a.projectId.localeCompare(b.projectId)
    return (a.scheduledStart ?? a.deadline ?? '').localeCompare(b.scheduledStart ?? b.deadline ?? '')
  }), [todaysTasks, sortKey])

  function handleComplete(taskId: string, title: string) {
    completeTask(taskId)
    const note = addNote({ collection: 'personal_notes', title: `Notes — ${title}`, blocks: [] })
    updateTask(taskId, { noteIds: [note.id] })
  }

  const columns: { key: 'todo' | 'in_progress' | 'done'; label: string }[] = [
    { key: 'todo', label: 'To do' }, { key: 'in_progress', label: 'In progress' }, { key: 'done', label: 'Done' },
  ]

  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex rounded-md border border-[var(--color-border)] p-0.5">
          <button onClick={() => setView('list')} className={cx('rounded px-1.5 py-1', view === 'list' && 'bg-[var(--color-surface-sunken)]')}><List size={13} /></button>
          <button onClick={() => setView('kanban')} className={cx('rounded px-1.5 py-1', view === 'kanban' && 'bg-[var(--color-surface-sunken)]')}><Kanban size={13} /></button>
        </div>
        <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className="rounded-md border border-[var(--color-border)] px-1.5 py-1 text-xs">
          <option value="time">Sort: Time</option>
          <option value="priority">Sort: Priority</option>
          <option value="project">Sort: Project</option>
        </select>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="rounded-md border border-[var(--color-border)] px-1.5 py-1 text-xs">
          <option value="all">All projects</option>
          {projects.filter((p) => p.workspaceId === workspaceId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="ml-auto flex gap-1">
          <button onClick={() => openTask({ projectId: projectFilter !== 'all' ? projectFilter : undefined })} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">
            <Plus size={12} /> Task
          </button>
        </div>
      </div>

      {todaysMeetings.length > 0 && (
        <div className="space-y-1">
          {todaysMeetings.map((m) => (
            <div key={m.id} className="flex items-center gap-2 rounded-md border border-[var(--color-meeting)]/30 bg-[var(--color-meeting-bg)] px-2.5 py-1.5 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-meeting)]" />
              <span className="font-medium">{m.title}</span>
              <span className="ml-auto text-[var(--color-text-muted)]">{formatTime(m.start)}</span>
            </div>
          ))}
        </div>
      )}

      {view === 'list' ? (
        <div className="flex-1 space-y-1">
          {sorted.length === 0 && <p className="py-6 text-center text-xs text-[var(--color-text-faint)]">Nothing scheduled today.</p>}
          {sorted.map((t) => (
            <div key={t.id} className={cx('flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs', t.status === 'done' ? 'border-[var(--color-completed)]/20 bg-[var(--color-completed-bg)]' : 'border-[var(--color-border)]')}>
              <button
                onClick={() => handleComplete(t.id, t.title)}
                disabled={t.status === 'done'}
                className={cx('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', t.status === 'done' ? 'border-[var(--color-completed)] bg-[var(--color-completed)] text-white' : 'border-[var(--color-border-strong)]')}
              >
                {t.status === 'done' && <Check size={10} />}
              </button>
              <span className={cx('flex-1 truncate', t.status === 'done' && 'text-[var(--color-text-faint)] line-through')}>{t.title}</span>
              <ProjectBadge projectId={t.projectId} />
              <span className="rounded bg-[var(--color-surface-sunken)] px-1 py-0.5 text-[10px] uppercase text-[var(--color-text-muted)]">{t.priority}</span>
              {t.scheduledStart && <span className="text-[var(--color-text-muted)]">{formatTime(t.scheduledStart)}</span>}
              {t.noteIds.length > 0 && <StickyNote size={12} className="text-[var(--color-text-faint)]" />}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-3 gap-2">
          {columns.map((col) => (
            <div key={col.key} className="rounded-md bg-[var(--color-surface-sunken)] p-1.5">
              <p className="mb-1.5 px-1 text-[11px] font-medium text-[var(--color-text-muted)]">{col.label}</p>
              <div className="space-y-1">
                {sorted.filter((t) => t.status === col.key).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => updateTask(t.id, {
                      status: col.key === 'todo' ? 'in_progress' : col.key === 'in_progress' ? 'done' : 'todo',
                      completedAt: col.key === 'in_progress' ? new Date().toISOString() : undefined,
                    })}
                    className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-left text-xs hover:border-[var(--color-border-strong)]"
                  >
                    <p className="truncate font-medium">{t.title}</p>
                    <div className="mt-1"><ProjectBadge projectId={t.projectId} /></div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
