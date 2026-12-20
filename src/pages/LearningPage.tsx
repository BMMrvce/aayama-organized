import { BookOpen, ExternalLink, PlayCircle, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import { BlockEditor } from '@/components/notes/BlockEditor'

type Selection = { kind: 'video'; id: string } | { kind: 'resource'; id: string } | null

export function LearningPage() {
  const {
    youtubeVideos, learningResources, notes, addYouTubeVideo, updateYouTubeVideo,
    addNote,
  } = useAppStore()
  const [tab, setTab] = useState<'overview' | 'youtube' | 'books'>('overview')
  const [selection, setSelection] = useState<Selection>(null)
  const [url, setUrl] = useState('')

  const completedVideos = youtubeVideos.filter((v) => v.status === 'watched').length
  const completedBooks = learningResources.filter((r) => r.status === 'completed').length

  function openVideoNote(videoId: string) {
    const video = youtubeVideos.find((v) => v.id === videoId)
    if (!video) return
    let noteId = video.noteId
    if (!noteId) {
      const note = addNote({ collection: 'youtube_learning', title: video.title, videoId })
      noteId = note.id
      updateYouTubeVideo(videoId, { noteId, status: video.status === 'unwatched' ? 'in_progress' : video.status })
    }
    setSelection({ kind: 'video', id: videoId })
  }

  function openResourceNote(resourceId: string) {
    setSelection({ kind: 'resource', id: resourceId })
  }

  const selectedVideo = selection?.kind === 'video' ? youtubeVideos.find((v) => v.id === selection.id) : undefined
  const selectedVideoNote = selectedVideo?.noteId ? notes.find((n) => n.id === selectedVideo.noteId) : undefined
  const selectedResource = selection?.kind === 'resource' ? learningResources.find((r) => r.id === selection.id) : undefined
  const selectedResourceNote = selectedResource?.noteId ? notes.find((n) => n.id === selectedResource.noteId) : undefined

  if (selection) {
    const title = selectedVideo?.title ?? selectedResource?.title ?? ''
    const note = selectedVideoNote ?? selectedResourceNote
    return (
      <div className="flex h-full flex-col p-5">
        <button onClick={() => setSelection(null)} className="mb-3 w-fit text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">← Back to Learning</button>
        <h1 className="mb-3 text-lg font-semibold tracking-tight">{title}</h1>
        <div className="grid min-h-0 flex-1 grid-cols-5 gap-4">
          <div className="col-span-3 flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
            {selectedVideo ? (
              <div className="flex flex-1 items-center justify-center text-sm text-[var(--color-text-faint)]">
                <div className="text-center">
                  <PlayCircle size={32} className="mx-auto mb-2" />
                  <p>Embedded player placeholder</p>
                  <a href={selectedVideo.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--color-task)] underline">Open on YouTube <ExternalLink size={11} /></a>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-[var(--color-text-faint)]">
                <div className="text-center">
                  <BookOpen size={32} className="mx-auto mb-2" />
                  <p>PDF viewer placeholder — last position {Math.round((selectedResource?.lastPosition ?? 0) * 100)}%</p>
                  <p className="mt-1 text-xs">Connect Google Drive in Settings → Integrations to browse real files.</p>
                </div>
              </div>
            )}
          </div>
          <div className="col-span-2 overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Notes</p>
            {note ? <BlockEditor note={note} /> : <p className="text-xs text-[var(--color-text-faint)]">No notes yet.</p>}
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
      )}

      {tab === 'youtube' && (
        <div>
          <div className="mb-3 flex gap-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste YouTube URL" className="flex-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none" />
            <button onClick={() => { if (url.trim()) { addYouTubeVideo(url.trim()); setUrl('') } }} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs"><Plus size={13} /> Add</button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {youtubeVideos.map((v) => (
              <button key={v.id} onClick={() => openVideoNote(v.id)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left hover:border-[var(--color-border-strong)]">
                <p className="truncate text-sm font-medium">{v.title}</p>
                <span className="mt-1 inline-block rounded bg-[var(--color-surface-sunken)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">{v.status.replace('_', ' ')}</span>
              </button>
            ))}
          </div>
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
