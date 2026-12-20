import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatDateShort } from '@/lib/utils'
import { ProjectDot } from '@/components/shared/ProjectBadge'
import type { NoteCollection } from '@/types'

const COLLECTIONS: { key: NoteCollection; label: string }[] = [
  { key: 'project_notes', label: 'Project Notes' },
  { key: 'meeting_notes', label: 'Meeting Notes' },
  { key: 'personal_notes', label: 'Personal Notes' },
  { key: 'youtube_learning', label: 'YouTube Learning' },
  { key: 'book_learning', label: 'Book Learning' },
]

export function NotesPage() {
  const { notes, addNote } = useAppStore()
  const [active, setActive] = useState<NoteCollection>('project_notes')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const list = useMemo(() => notes
    .filter((n) => n.collection === active)
    .filter((n) => !query || n.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  [notes, active, query])

  function create() {
    const n = addNote({ collection: active, title: 'Untitled note' })
    navigate(`/notes/${n.id}`)
  }

  return (
    <div className="flex h-full">
      <div className="w-56 shrink-0 border-r border-[var(--color-border)] p-3">
        <h1 className="mb-3 px-1 text-sm font-semibold">Notes</h1>
        <nav className="space-y-0.5">
          {COLLECTIONS.map((c) => (
            <button
              key={c.key}
              onClick={() => setActive(c.key)}
              className={cx('block w-full rounded-md px-2.5 py-1.5 text-left text-sm', active === c.key ? 'bg-[var(--color-surface-sunken)] font-medium' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]')}
            >
              {c.label}
              <span className="ml-1.5 text-[11px] text-[var(--color-text-faint)]">{notes.filter((n) => n.collection === c.key).length}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 p-5">
        <div className="mb-3 flex items-center gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes…" className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none" />
          <button onClick={create} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]"><Plus size={13} /> New note</button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.length === 0 && <p className="text-sm text-[var(--color-text-faint)]">No notes in this collection yet.</p>}
          {list.map((n) => (
            <button key={n.id} onClick={() => navigate(`/notes/${n.id}`)} className="flex flex-col gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left hover:border-[var(--color-border-strong)]">
              <div className="flex items-center gap-1.5">
                {n.projectId && <ProjectDot projectId={n.projectId} />}
                <h3 className="truncate text-sm font-medium">{n.title}</h3>
              </div>
              <p className="line-clamp-2 text-xs text-[var(--color-text-muted)]">
                {n.blocks.find((b) => b.content)?.content || 'Empty note'}
              </p>
              <p className="text-[11px] text-[var(--color-text-faint)]">{formatDateShort(n.updatedAt)}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
