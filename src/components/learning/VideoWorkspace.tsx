import { Check, ChevronLeft, ChevronRight, Maximize, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { useAppStore } from '@/data/store'
import { BlockEditor } from '@/components/notes/BlockEditor'
import { formatDuration, parseDurationToSeconds } from '@/lib/utils'
import { loadYouTubeIframeApi, type YTPlayer } from '@/lib/youtubePlayerApi'

const PROGRESS_SAVE_INTERVAL_MS = 5000
const TIMESTAMP_RE = /⏱\s*(\d{1,2}(?::\d{2}){1,2})/g

export function VideoWorkspace({
  videoId, playlistIds, onSelect, onBack,
}: {
  videoId: string
  playlistIds: string[]
  onSelect: (id: string) => void
  onBack: () => void
}) {
  const {
    youtubeVideos, notes, addNote, updateYouTubeVideo, updateNoteBlocks,
  } = useAppStore()
  const video = youtubeVideos.find((v) => v.id === videoId)
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayer | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const note = video?.noteId ? notes.find((n) => n.id === video.noteId) : undefined

  useEffect(() => {
    if (!video) return undefined
    let cancelled = false
    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT) return
      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId: video.videoId,
        playerVars: { rel: 0 },
        events: {
          onReady: (e) => {
            if (video.progressSeconds && video.progressSeconds > 5) {
              e.target.seekTo(video.progressSeconds, true)
            }
          },
          onStateChange: (e) => {
            if (e.data === window.YT!.PlayerState.PLAYING) {
              if (intervalRef.current) clearInterval(intervalRef.current)
              intervalRef.current = setInterval(() => saveProgress(e.target), PROGRESS_SAVE_INTERVAL_MS)
            } else {
              if (intervalRef.current) clearInterval(intervalRef.current)
              if (e.data === window.YT!.PlayerState.PAUSED) saveProgress(e.target)
            }
            if (e.data === 0) { // ended
              updateYouTubeVideo(video.id, {
                status: 'watched', completedAt: new Date().toISOString(),
                progressSeconds: Math.round(e.target.getDuration()), durationSeconds: Math.round(e.target.getDuration()),
              })
            }
          },
        },
      })
    })
    function saveProgress(player: YTPlayer) {
      const current = Math.round(player.getCurrentTime())
      const duration = Math.round(player.getDuration())
      updateYouTubeVideo(video!.id, {
        progressSeconds: current, durationSeconds: duration || video!.durationSeconds,
        status: current >= duration - 2 ? 'watched' : 'in_progress',
        completedAt: current >= duration - 2 ? new Date().toISOString() : video!.completedAt,
      })
    }
    return () => {
      cancelled = true
      if (intervalRef.current) clearInterval(intervalRef.current)
      playerRef.current?.destroy()
      playerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId])

  const timestamps = useMemo(() => {
    if (!note) return []
    const found: string[] = []
    for (const block of note.blocks) {
      for (const m of block.content.matchAll(TIMESTAMP_RE)) found.push(m[1])
    }
    return [...new Set(found)]
  }, [note])

  function ensureNote() {
    if (note) return note
    if (!video) throw new Error('no video')
    const created = addNote({ collection: 'youtube_learning', title: video.title, videoId: video.id })
    updateYouTubeVideo(video.id, { noteId: created.id })
    return created
  }

  function insertTimestamp() {
    const player = playerRef.current
    if (!player) return
    const label = formatDuration(player.getCurrentTime())
    const target = ensureNote()
    updateNoteBlocks(target.id, [
      ...target.blocks,
      { id: crypto.randomUUID(), type: 'paragraph', content: `⏱ ${label} — ` },
    ])
  }

  function seekTo(label: string) {
    playerRef.current?.seekTo(parseDurationToSeconds(label), true)
    playerRef.current?.playVideo()
  }

  function toggleFullscreen() {
    containerRef.current?.requestFullscreen?.()
  }

  function markComplete() {
    if (!video) return
    updateYouTubeVideo(video.id, { status: 'watched', completedAt: new Date().toISOString() })
  }

  if (!video) {
    return (
      <div className="p-5">
        <button onClick={onBack} className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">← Back to Learning</button>
        <p className="mt-4 text-sm text-[var(--color-text-faint)]">This video is no longer available.</p>
      </div>
    )
  }

  const idx = playlistIds.indexOf(video.id)
  const prevId = idx > 0 ? playlistIds[idx - 1] : undefined
  const nextId = idx >= 0 && idx < playlistIds.length - 1 ? playlistIds[idx + 1] : undefined

  return (
    <div className="flex h-full flex-col p-5">
      <button onClick={onBack} className="mb-3 w-fit text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">← Back to Learning</button>
      <h1 className="mb-3 text-lg font-semibold tracking-tight">{video.title}</h1>
      <div className="flex min-h-0 flex-1 gap-4">
        <div className="flex w-[60%] flex-col gap-2">
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
            <div ref={containerRef} className="h-full w-full" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              <button onClick={() => prevId && onSelect(prevId)} disabled={!prevId} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-40">
                <ChevronLeft size={13} /> Prev
              </button>
              <button onClick={() => nextId && onSelect(nextId)} disabled={!nextId} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-40">
                Next <ChevronRight size={13} />
              </button>
            </div>
            <div className="flex gap-1.5">
              <button onClick={markComplete} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">
                <Check size={13} /> Mark complete
              </button>
              <button onClick={toggleFullscreen} className="rounded-md border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-surface-sunken)]" title="Fullscreen">
                <Maximize size={13} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex w-[40%] flex-col overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Notes</p>
            <button onClick={insertTimestamp} className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-task)]"><Plus size={11} /> Timestamp</button>
          </div>
          {timestamps.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {timestamps.map((t) => (
                <button key={t} onClick={() => seekTo(t)} className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[10px] text-[var(--color-task)] hover:bg-[var(--color-surface-sunken)]">
                  ⏱ {t}
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 overflow-y-auto">
            {note ? <BlockEditor note={note} /> : (
              <button onClick={ensureNote} className="w-full rounded-md border border-dashed border-[var(--color-border-strong)] py-4 text-xs text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]">
                + Start notes for this video
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
