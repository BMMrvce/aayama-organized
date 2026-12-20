import { Paperclip } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatDateShort } from '@/lib/utils'

export function InboxWidget() {
  const emails = useAppStore((s) => s.emails)
  const markEmailRead = useAppStore((s) => s.markEmailRead)
  const navigate = useNavigate()
  const inbox = [...emails].filter((e) => e.folder === 'inbox').sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)).slice(0, 6)

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-1">
        {inbox.length === 0 && <p className="py-6 text-center text-xs text-[var(--color-text-faint)]">Inbox is empty.</p>}
        {inbox.map((e) => (
          <button
            key={e.id}
            onClick={() => { markEmailRead(e.id); navigate('/mails') }}
            className="flex w-full flex-col items-start gap-0.5 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-left hover:bg-[var(--color-surface-sunken)]"
          >
            <div className="flex w-full items-center gap-1.5">
              {!e.isRead && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-task)]" />}
              <span className={cx('truncate text-xs', !e.isRead ? 'font-semibold' : 'font-medium')}>{e.sender}</span>
              <span className="ml-auto shrink-0 text-[10px] text-[var(--color-text-faint)]">{formatDateShort(e.receivedAt)}</span>
            </div>
            <p className={cx('truncate text-xs', !e.isRead ? 'font-medium' : 'text-[var(--color-text-muted)]')}>{e.subject}</p>
            <div className="flex w-full items-center gap-1 text-[11px] text-[var(--color-text-faint)]">
              <span className="truncate">{e.bodyPreview}</span>
              {e.hasAttachments && <Paperclip size={10} className="shrink-0" />}
            </div>
          </button>
        ))}
      </div>
      <button onClick={() => navigate('/mails')} className="mt-2 w-full rounded-md border border-[var(--color-border)] py-1.5 text-xs font-medium hover:bg-[var(--color-surface-sunken)]">
        View Mails
      </button>
    </div>
  )
}
