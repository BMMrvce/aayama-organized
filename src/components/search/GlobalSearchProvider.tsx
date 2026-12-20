import { Search, X } from 'lucide-react'
import {
  createContext, useContext, useMemo, useState, type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'

interface SearchResult {
  id: string
  title: string
  subtitle: string
  group: 'Projects' | 'Tasks' | 'Meetings' | 'Notes' | 'Emails' | 'Learning'
  onSelect: () => void
}

interface Ctx { open: () => void }
const GlobalSearchContext = createContext<Ctx | null>(null)

export function useGlobalSearch() {
  const ctx = useContext(GlobalSearchContext)
  if (!ctx) throw new Error('useGlobalSearch must be used within GlobalSearchProvider')
  return ctx
}

export function GlobalSearchProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { projects, tasks, meetings, notes, emails, youtubeVideos, learningResources } = useAppStore()

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchResult[] = []
    for (const p of projects) {
      if (p.name.toLowerCase().includes(q)) {
        out.push({ id: p.id, title: p.name, subtitle: 'Project', group: 'Projects', onSelect: () => navigate(`/projects/${p.id}`) })
      }
    }
    for (const t of tasks) {
      if (t.title.toLowerCase().includes(q)) {
        out.push({ id: t.id, title: t.title, subtitle: 'Task', group: 'Tasks', onSelect: () => navigate('/calendar') })
      }
    }
    for (const m of meetings) {
      if (m.title.toLowerCase().includes(q)) {
        out.push({ id: m.id, title: m.title, subtitle: 'Meeting', group: 'Meetings', onSelect: () => navigate('/calendar') })
      }
    }
    for (const n of notes) {
      if (n.title.toLowerCase().includes(q)) {
        out.push({ id: n.id, title: n.title, subtitle: 'Note', group: 'Notes', onSelect: () => navigate(`/notes/${n.id}`) })
      }
    }
    for (const e of emails) {
      if (e.subject?.toLowerCase().includes(q) || e.sender.toLowerCase().includes(q)) {
        out.push({ id: e.id, title: e.subject || '(no subject)', subtitle: `Email — ${e.sender}`, group: 'Emails', onSelect: () => navigate('/mails') })
      }
    }
    for (const v of youtubeVideos) {
      if (v.title.toLowerCase().includes(q)) {
        out.push({ id: v.id, title: v.title, subtitle: 'YouTube', group: 'Learning', onSelect: () => navigate('/learning') })
      }
    }
    for (const r of learningResources) {
      if (r.title.toLowerCase().includes(q)) {
        out.push({ id: r.id, title: r.title, subtitle: 'Document', group: 'Learning', onSelect: () => navigate('/learning') })
      }
    }
    return out.slice(0, 30)
  }, [query, projects, tasks, meetings, notes, emails, youtubeVideos, learningResources, navigate])

  const close = () => { setOpen(false); setQuery('') }

  return (
    <GlobalSearchContext.Provider value={{ open: () => setOpen(true) }}>
      {children}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-[12vh]" onClick={close}>
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-3 py-2.5">
              <Search size={16} className="text-[var(--color-text-faint)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, tasks, meetings, notes, emails, learning…"
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button onClick={close} className="text-[var(--color-text-faint)]"><X size={16} /></button>
            </div>
            <div className="max-h-80 overflow-y-auto py-1">
              {query && results.length === 0 && (
                <p className="px-4 py-6 text-center text-sm text-[var(--color-text-faint)]">No results</p>
              )}
              {results.map((r) => (
                <button
                  key={`${r.group}-${r.id}`}
                  onClick={() => { r.onSelect(); close() }}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-[var(--color-surface-sunken)]"
                >
                  <span className="truncate">{r.title}</span>
                  <span className="shrink-0 pl-3 text-xs text-[var(--color-text-faint)]">{r.subtitle}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </GlobalSearchContext.Provider>
  )
}
