import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'

export function YouTubeWidget() {
  const { youtubeVideos, addYouTubeVideo } = useAppStore()
  const navigate = useNavigate()
  const [url, setUrl] = useState('')

  function add() {
    if (!url.trim()) return
    addYouTubeVideo(url.trim())
    setUrl('')
  }

  const statusColor: Record<string, string> = {
    watched: 'bg-[var(--color-completed-bg)] text-[var(--color-completed)]',
    in_progress: 'bg-[var(--color-task-bg)] text-[var(--color-task)]',
    unwatched: 'bg-[var(--color-unscheduled-bg)] text-[var(--color-unscheduled)]',
  }

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex gap-1.5">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Paste a YouTube URL…"
          className="flex-1 rounded-md border border-[var(--color-border)] px-2 py-1 text-xs outline-none"
        />
        <button onClick={add} className="rounded-md border border-[var(--color-border)] px-2 hover:bg-[var(--color-surface-sunken)]"><Plus size={13} /></button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto">
        {youtubeVideos.length === 0 && <p className="py-6 text-center text-xs text-[var(--color-text-faint)]">No videos saved yet.</p>}
        {youtubeVideos.map((v) => (
          <button
            key={v.id}
            onClick={() => navigate('/learning')}
            className="flex w-full items-center gap-2 rounded-md border border-[var(--color-border)] px-2 py-1.5 text-left hover:bg-[var(--color-surface-sunken)]"
          >
            <span className="flex-1 truncate text-xs">{v.title}</span>
            <span className={cx('rounded px-1.5 py-0.5 text-[10px] font-medium', statusColor[v.status])}>{v.status.replace('_', ' ')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
