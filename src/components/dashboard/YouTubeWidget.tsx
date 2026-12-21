import { Check, Plus, RefreshCw, Video } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatDuration } from '@/lib/utils'
import { isGoogleOAuthConfigured } from '@/lib/googleAuth'
import { addVideoByUrl, connectYouTube, syncYouTubePlaylist } from '@/lib/youtubeConnect'
import type { YouTubeVideo } from '@/types'

const FILTERS: { key: 'all' | YouTubeVideo['status']; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unwatched', label: 'Watch later' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'watched', label: 'Completed' },
]

export function YouTubeWidget() {
  const { youtubeVideos, youtubeConnection } = useAppStore()
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const connected = !!youtubeConnection?.connected
  const videos = youtubeVideos.filter((v) => filter === 'all' || v.status === filter)

  async function handleConnect() {
    setBusy(true)
    setError(null)
    try {
      await connectYouTube()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not connect to YouTube.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSync() {
    setBusy(true)
    setError(null)
    try {
      await syncYouTubePlaylist()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sync failed.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddByUrl() {
    if (!url.trim()) return
    setError(null)
    try {
      await addVideoByUrl(url.trim())
      setUrl('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that video.')
    }
  }

  function openVideo(id: string) {
    navigate('/learning', { state: { tab: 'youtube', videoId: id } })
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {connected ? (
          <p className="truncate text-[11px] text-[var(--color-text-faint)]">
            <Check size={11} className="mr-1 inline text-[var(--color-completed)]" />
            Connected{youtubeConnection?.channelTitle ? ` as ${youtubeConnection.channelTitle}` : ''}
          </p>
        ) : (
          <button
            onClick={handleConnect}
            disabled={busy || !isGoogleOAuthConfigured}
            title={isGoogleOAuthConfigured ? undefined : 'Google OAuth is not configured on this deployment yet (set VITE_GOOGLE_CLIENT_ID).'}
            className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50"
          >
            <Video size={13} /> {busy ? 'Connecting…' : 'Connect YouTube'}
          </button>
        )}
        {connected && (
          <button onClick={handleSync} disabled={busy} className="rounded-md border border-[var(--color-border)] p-1 hover:bg-[var(--color-surface-sunken)] disabled:opacity-50" title="Sync playlist">
            <RefreshCw size={12} className={cx(busy && 'animate-spin')} />
          </button>
        )}
      </div>

      <div className="flex gap-1.5">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddByUrl()}
          placeholder="Paste a YouTube URL…"
          className="flex-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs outline-none"
        />
        <button onClick={handleAddByUrl} className="rounded-md border border-[var(--color-border)] px-2 hover:bg-[var(--color-surface-sunken)]"><Plus size={13} /></button>
      </div>

      {error && <p className="text-[10px] text-[var(--color-meeting)]">{error}</p>}

      <div className="flex gap-1 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cx('shrink-0 rounded-full border px-2 py-0.5 text-[10px]', filter === f.key ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-surface)]' : 'border-[var(--color-border)] text-[var(--color-text-muted)]')}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
        {videos.length === 0 && <p className="flex-1 py-6 text-center text-xs text-[var(--color-text-faint)]">No videos yet.</p>}
        {videos.map((v) => (
          <button
            key={v.id}
            onClick={() => openVideo(v.id)}
            className="relative flex w-28 shrink-0 flex-col overflow-hidden rounded-md border border-[var(--color-border)] text-left hover:border-[var(--color-border-strong)]"
          >
            <div className="relative aspect-video w-full bg-[var(--color-surface-sunken)]">
              {v.thumbnailUrl ? (
                <img src={v.thumbnailUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center"><Video size={18} className="text-[var(--color-text-faint)]" /></div>
              )}
              {v.durationSeconds !== undefined && (
                <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 py-0.5 text-[9px] text-white">{formatDuration(v.durationSeconds)}</span>
              )}
              {v.progressSeconds && v.durationSeconds && (
                <div className="absolute bottom-0 left-0 h-0.5 w-full bg-black/30">
                  <div className="h-full bg-[var(--color-task)]" style={{ width: `${Math.min(100, (v.progressSeconds / v.durationSeconds) * 100)}%` }} />
                </div>
              )}
            </div>
            <div className="p-1">
              <p className="line-clamp-2 text-[10px] font-medium leading-tight">{v.title}</p>
              {v.channelTitle && <p className="truncate text-[9px] text-[var(--color-text-faint)]">{v.channelTitle}</p>}
            </div>
          </button>
        ))}
      </div>

      <button onClick={() => navigate('/learning', { state: { tab: 'youtube' } })} className="rounded-md border border-[var(--color-border)] py-1 text-[11px] font-medium hover:bg-[var(--color-surface-sunken)]">
        Open library
      </button>
    </div>
  )
}
