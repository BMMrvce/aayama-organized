import {
  BookOpen, Check, Grid, List, Plus, RefreshCw, Video,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  endOfMonth, endOfWeek, isWithinInterval, startOfMonth, startOfWeek,
} from 'date-fns'
import { useAppStore } from '@/data/store'
import { cx, formatDuration } from '@/lib/utils'
import { BlockEditor } from '@/components/notes/BlockEditor'
import { VideoWorkspace } from '@/components/learning/VideoWorkspace'
import { isGoogleOAuthConfigured } from '@/lib/googleAuth'
import { addVideoByUrl, connectYouTube, syncYouTubePlaylist } from '@/lib/youtubeConnect'
import type { YouTubeVideo } from '@/types'

type Selection = { kind: 'video'; id: string } | { kind: 'resource'; id: string } | null
interface LearningNavState { tab?: 'overview' | 'youtube' | 'books'; videoId?: string }

const STATUS_FILTERS: { key: 'all' | YouTubeVideo['status']; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unwatched', label: 'Watch later' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'watched', label: 'Completed' },
]

export function LearningPage() {
  const {
    youtubeVideos, youtubeConnection, learningResources, notes, addNote,
  } = useAppStore()
  const location = useLocation()
  const navState = location.state as LearningNavState | null

  const [tab, setTab] = useState<'overview' | 'youtube' | 'books'>(navState?.tab ?? 'overview')
  const [selection, setSelection] = useState<Selection>(navState?.videoId ? { kind: 'video', id: navState.videoId } : null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]['key']>('all')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [url, setUrl] = useState('')

  // Re-apply nav state if we're navigated here again (e.g. a different video from the dashboard widget).
  const navKey = `${navState?.tab ?? ''}|${navState?.videoId ?? ''}`
  const [appliedNavKey, setAppliedNavKey] = useState(navKey)
  if (navKey !== appliedNavKey) {
    setAppliedNavKey(navKey)
    if (navState?.tab) setTab(navState.tab)
    if (navState?.videoId) setSelection({ kind: 'video', id: navState.videoId })
  }

  const completedVideos = youtubeVideos.filter((v) => v.status === 'watched').length
  const completedBooks = learningResources.filter((r) => r.status === 'completed').length
  const connected = !!youtubeConnection?.connected

  const filteredVideos = useMemo(() => youtubeVideos
    .filter((v) => statusFilter === 'all' || v.status === statusFilter)
    .filter((v) => v.title.toLowerCase().includes(search.toLowerCase())), [youtubeVideos, statusFilter, search])

  const learningStats = useMemo(() => {
    const now = new Date()
    const weekRange = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    const monthRange = { start: startOfMonth(now), end: endOfMonth(now) }
    function statsFor(range: { start: Date; end: Date }) {
      const inRange = youtubeVideos.filter((v) => v.completedAt && isWithinInterval(new Date(v.completedAt), range))
      const minutes = Math.round(inRange.reduce((s, v) => s + (v.durationSeconds ?? 0), 0) / 60)
      const notesCount = inRange.filter((v) => v.noteId).length
      return { completed: inRange.length, minutes, notesCount }
    }
    return { week: statsFor(weekRange), month: statsFor(monthRange) }
  }, [youtubeVideos])

  function openVideoNote(videoId: string) {
    const video = youtubeVideos.find((v) => v.id === videoId)
    if (!video) return
    if (!video.noteId) {
      const note = addNote({ collection: 'youtube_learning', title: video.title, videoId })
      useAppStore.getState().updateYouTubeVideo(videoId, { noteId: note.id, status: video.status === 'unwatched' ? 'in_progress' : video.status })
    }
    setSelection({ kind: 'video', id: videoId })
  }

  function openResourceNote(resourceId: string) {
    setSelection({ kind: 'resource', id: resourceId })
  }

  async function handleConnect() {
    setBusy(true); setError(null)
    try { await connectYouTube() } catch (e) { setError(e instanceof Error ? e.message : 'Could not connect to YouTube.') } finally { setBusy(false) }
  }
  async function handleSync() {
    setBusy(true); setError(null)
    try { await syncYouTubePlaylist() } catch (e) { setError(e instanceof Error ? e.message : 'Sync failed.') } finally { setBusy(false) }
  }
  async function handleAddByUrl() {
    if (!url.trim()) return
    setError(null)
    try { await addVideoByUrl(url.trim()); setUrl('') } catch (e) { setError(e instanceof Error ? e.message : 'Could not add that video.') }
  }

  const selectedResource = selection?.kind === 'resource' ? learningResources.find((r) => r.id === selection.id) : undefined
  const selectedResourceNote = selectedResource?.noteId ? notes.find((n) => n.id === selectedResource.noteId) : undefined

  if (selection?.kind === 'video') {
    return (
      <VideoWorkspace
        videoId={selection.id}
        playlistIds={filteredVideos.map((v) => v.id)}
        onSelect={(id) => setSelection({ kind: 'video', id })}
        onBack={() => setSelection(null)}
      />
    )
  }

  if (selection?.kind === 'resource') {
    return (
      <div className="flex h-full flex-col p-5">
        <button onClick={() => setSelection(null)} className="mb-3 w-fit text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">← Back to Learning</button>
        <h1 className="mb-3 text-lg font-semibold tracking-tight">{selectedResource?.title}</h1>
        <div className="grid min-h-0 flex-1 grid-cols-5 gap-4">
          <div className="col-span-3 flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
            <div className="flex flex-1 items-center justify-center text-sm text-[var(--color-text-faint)]">
              <div className="text-center">
                <BookOpen size={32} className="mx-auto mb-2" />
                <p>PDF viewer placeholder — last position {Math.round((selectedResource?.lastPosition ?? 0) * 100)}%</p>
                <p className="mt-1 text-xs">Connect Google Drive in Settings → Integrations to browse real files.</p>
              </div>
            </div>
          </div>
          <div className="col-span-2 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Notes</p>
            {selectedResourceNote ? <BlockEditor note={selectedResourceNote} /> : <p className="text-xs text-[var(--color-text-faint)]">No notes yet.</p>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-5">
      <h1 className="mb-4 text-lg font-semibold tracking-tight">Learning</h1>
      <div className="mb-4 flex gap-1 border-b border-[var(--color-border)]">
        {(['overview', 'youtube', 'books'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('border-b-2 px-3 py-2 text-sm capitalize', tab === t ? 'border-[var(--color-accent)] font-medium' : 'border-transparent text-[var(--color-text-muted)]')}>{t}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Videos saved', value: youtubeVideos.length },
              { label: 'Videos completed', value: completedVideos },
              { label: 'Documents saved', value: learningResources.length },
              { label: 'Documents completed', value: completedBooks },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <p className="text-2xl font-semibold">{s.value}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{s.label}</p>
              </div>
            ))}
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Learning reports</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {([['This week', learningStats.week], ['This month', learningStats.month]] as const).map(([label, stat]) => (
                <div key={label} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                  <p className="mb-2 text-xs font-medium text-[var(--color-text-muted)]">{label}</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div><p className="text-lg font-semibold">{stat.completed}</p><p className="text-[10px] text-[var(--color-text-faint)]">Completed</p></div>
                    <div><p className="text-lg font-semibold">{stat.minutes}m</p><p className="text-[10px] text-[var(--color-text-faint)]">Watched</p></div>
                    <div><p className="text-lg font-semibold">{stat.notesCount}</p><p className="text-[10px] text-[var(--color-text-faint)]">Notes</p></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'youtube' && (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {connected ? (
              <p className="text-xs text-[var(--color-text-faint)]">
                <Check size={12} className="mr-1 inline text-[var(--color-completed)]" />
                Connected{youtubeConnection?.channelTitle ? ` as ${youtubeConnection.channelTitle}` : ''} — synced to the "AAYAMA" playlist
              </p>
            ) : (
              <button
                onClick={handleConnect}
                disabled={busy || !isGoogleOAuthConfigured}
                title={isGoogleOAuthConfigured ? undefined : 'Google OAuth is not configured on this deployment yet (set VITE_GOOGLE_CLIENT_ID).'}
                className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50"
              >
                <Video size={13} /> {busy ? 'Connecting…' : 'Connect YouTube'}
              </button>
            )}
            {connected && (
              <button onClick={handleSync} disabled={busy} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50">
                <RefreshCw size={12} className={cx(busy && 'animate-spin')} /> Sync now
              </button>
            )}
          </div>

          {error && <p className="mb-2 text-xs text-[var(--color-meeting)]">{error}</p>}

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search videos…" className="flex-1 min-w-[160px] rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none" />
            <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddByUrl()} placeholder="Paste YouTube URL" className="flex-1 min-w-[160px] rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none" />
            <button onClick={handleAddByUrl} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs"><Plus size={13} /> Add</button>
            <div className="flex rounded-md border border-[var(--color-border)] p-0.5">
              <button onClick={() => setLayout('grid')} className={cx('rounded p-1', layout === 'grid' && 'bg-[var(--color-surface-sunken)]')}><Grid size={14} /></button>
              <button onClick={() => setLayout('list')} className={cx('rounded p-1', layout === 'list' && 'bg-[var(--color-surface-sunken)]')}><List size={14} /></button>
            </div>
          </div>

          <div className="mb-3 flex gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button key={f.key} onClick={() => setStatusFilter(f.key)} className={cx('rounded-full border px-2.5 py-1 text-xs', statusFilter === f.key ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-surface)]' : 'border-[var(--color-border)] text-[var(--color-text-muted)]')}>
                {f.label}
              </button>
            ))}
          </div>

          {filteredVideos.length === 0 && <p className="py-8 text-center text-sm text-[var(--color-text-faint)]">No videos match.</p>}

          {layout === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredVideos.map((v) => (
                <button key={v.id} onClick={() => openVideoNote(v.id)} className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-left hover:border-[var(--color-border-strong)]">
                  <div className="relative aspect-video w-full bg-[var(--color-surface-sunken)]">
                    {v.thumbnailUrl ? <img src={v.thumbnailUrl} alt="" className="h-full w-full object-cover" /> : (
                      <div className="flex h-full w-full items-center justify-center"><Video size={20} className="text-[var(--color-text-faint)]" /></div>
                    )}
                    {v.durationSeconds !== undefined && <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.5 text-[10px] text-white">{formatDuration(v.durationSeconds)}</span>}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-xs font-medium leading-tight">{v.title}</p>
                    {v.channelTitle && <p className="mt-0.5 truncate text-[10px] text-[var(--color-text-faint)]">{v.channelTitle}</p>}
                    <span className="mt-1 inline-block rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">{v.status.replace('_', ' ')}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredVideos.map((v) => (
                <button key={v.id} onClick={() => openVideoNote(v.id)} className="flex w-full items-center gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-left hover:border-[var(--color-border-strong)]">
                  <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded bg-[var(--color-surface-sunken)]">
                    {v.thumbnailUrl ? <img src={v.thumbnailUrl} alt="" className="h-full w-full object-cover" /> : (
                      <div className="flex h-full w-full items-center justify-center"><Video size={14} className="text-[var(--color-text-faint)]" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{v.title}</p>
                    {v.channelTitle && <p className="truncate text-xs text-[var(--color-text-faint)]">{v.channelTitle}</p>}
                  </div>
                  {v.durationSeconds !== undefined && <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{formatDuration(v.durationSeconds)}</span>}
                  <span className="shrink-0 rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">{v.status.replace('_', ' ')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'books' && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] p-4 text-center text-xs text-[var(--color-text-muted)]">
            Connect a Google Drive folder in Settings → Integrations to browse PDFs and learning resources. (Simulated in this build.)
          </div>
          {learningResources.map((r) => (
            <button key={r.id} onClick={() => openResourceNote(r.id)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left hover:border-[var(--color-border-strong)]">
              <p className="truncate text-sm font-medium">{r.title}</p>
              <span className="mt-1 inline-block rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">{r.status.replace('_', ' ')}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
