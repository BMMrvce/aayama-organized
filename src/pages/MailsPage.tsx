import { Paperclip, Pencil, Reply, Search, Send, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, formatDateShort } from '@/lib/utils'
import { sendViaHostinger } from '@/lib/hostingerConnect'
import { useToast } from '@/components/toast/ToastProvider'
import type { EmailFolder, EmailMessage } from '@/types'

type ComposeContext = { kind: 'new' } | { kind: 'reply' | 'forward'; original: EmailMessage }

export function MailsPage() {
  const { emails, emailAccounts, markEmailRead, projects } = useAppStore()
  const [folder, setFolder] = useState<EmailFolder>('inbox')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const [compose, setCompose] = useState<ComposeContext | null>(params.get('compose') === '1' ? { kind: 'new' } : null)

  const filtered = useMemo(() => emails
    .filter((e) => e.folder === folder)
    .filter((e) => !query || e.subject.toLowerCase().includes(query.toLowerCase()) || e.sender.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
  [emails, folder, query])

  const selected = emails.find((e) => e.id === selectedId) ?? filtered[0]

  function select(id: string) {
    setSelectedId(id)
    markEmailRead(id)
  }

  function openCompose() {
    setCompose({ kind: 'new' })
    if (params.get('compose')) { params.delete('compose'); setParams(params, { replace: true }) }
  }

  const account = emailAccounts[0]

  return (
    <div className="flex h-full">
      <div className="flex w-72 shrink-0 flex-col border-r border-[var(--color-border)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] p-3">
          <div>
            <h1 className="text-sm font-semibold">Mails</h1>
            <p className="truncate text-[11px] text-[var(--color-text-faint)]">{account?.emailAddress ?? 'No account connected'}</p>
          </div>
          <button onClick={openCompose} className="rounded-md bg-[var(--color-accent)] p-1.5 text-[var(--color-surface)]"><Pencil size={14} /></button>
        </div>
        <div className="flex gap-1 border-b border-[var(--color-border)] p-2">
          {(['inbox', 'sent', 'drafts'] as EmailFolder[]).map((f) => (
            <button key={f} onClick={() => setFolder(f)} className={cx('flex-1 rounded-md py-1 text-xs capitalize', folder === f ? 'bg-[var(--color-surface-sunken)] font-medium' : 'text-[var(--color-text-muted)]')}>{f}</button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 border-b border-[var(--color-border)] px-3 py-2">
          <Search size={13} className="text-[var(--color-text-faint)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search mail" className="flex-1 bg-transparent text-xs outline-none" />
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 && <p className="p-4 text-center text-xs text-[var(--color-text-faint)]">No emails.</p>}
          {filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => select(e.id)}
              className={cx('flex w-full flex-col gap-0.5 border-b border-[var(--color-border)] px-3 py-2.5 text-left', selected?.id === e.id && 'bg-[var(--color-surface-sunken)]')}
            >
              <div className="flex items-center gap-1.5">
                {!e.isRead && <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-task)]" />}
                <span className={cx('truncate text-xs', !e.isRead ? 'font-semibold' : 'font-medium')}>{e.sender}</span>
                <span className="ml-auto shrink-0 text-[10px] text-[var(--color-text-faint)]">{formatDateShort(e.receivedAt)}</span>
              </div>
              <p className="truncate text-xs">{e.subject}</p>
              <p className="truncate text-[11px] text-[var(--color-text-faint)]">{e.bodyPreview}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {selected ? (
          <>
            <div className="border-b border-[var(--color-border)] p-4">
              <h2 className="text-base font-semibold">{selected.subject}</h2>
              <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                <span className="font-medium text-[var(--color-text)]">{selected.sender}</span>
                <span>→ {selected.recipients.join(', ') || '(draft)'}</span>
                <span className="ml-auto">{formatDateShort(selected.receivedAt)}</span>
              </div>
              {selected.projectId && (
                <p className="mt-1 text-[11px] text-[var(--color-text-faint)]">
                  Linked project: {projects.find((p) => p.id === selected.projectId)?.name}
                </p>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4 text-sm leading-relaxed whitespace-pre-wrap">{selected.body}</div>
            <div className="flex gap-2 border-t border-[var(--color-border)] p-3">
              <button onClick={() => setCompose({ kind: 'reply', original: selected })} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)]"><Reply size={13} /> Reply</button>
              <button onClick={() => setCompose({ kind: 'forward', original: selected })} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)]"><Send size={13} /> Forward</button>
              {selected.hasAttachments && <span className="ml-auto flex items-center gap-1 text-xs text-[var(--color-text-faint)]"><Paperclip size={13} /> Attachment</span>}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-[var(--color-text-faint)]">Select an email to read</div>
        )}
      </div>

      {compose && <ComposeModal context={compose} onClose={() => setCompose(null)} />}
    </div>
  )
}

function ComposeModal({ context, onClose }: { context: ComposeContext; onClose: () => void }) {
  const addEmail = useAppStore((s) => s.addEmail)
  const addEmailLocal = useAppStore((s) => s.addEmailLocal)
  const hostingerConnected = useAppStore((s) => s.emailAccounts.some((a) => a.provider === 'imap' && a.connected))
  const { showToast } = useToast()
  const original = context.kind !== 'new' ? context.original : undefined
  const [to, setTo] = useState(context.kind === 'reply' ? original!.sender : '')
  const [subject, setSubject] = useState(
    context.kind === 'reply' ? `Re: ${original!.subject}`
      : context.kind === 'forward' ? `Fwd: ${original!.subject}`
        : '',
  )
  const [body, setBody] = useState(
    original ? `\n\n---- ${context.kind === 'reply' ? 'On' : 'Forwarded message from'} ${original.sender} ----\n${original.body}` : '',
  )
  const [sending, setSending] = useState(false)

  function saveDraft() {
    addEmail({ folder: 'drafts', subject: subject || '(no subject)', recipients: to.split(',').map((s) => s.trim()).filter(Boolean), body, bodyPreview: body.slice(0, 80), projectId: original?.projectId })
    onClose()
  }
  async function send() {
    const recipients = to.split(',').map((s) => s.trim()).filter(Boolean)
    if (hostingerConnected) {
      setSending(true)
      try {
        const sent = await sendViaHostinger({ to: recipients, subject: subject || '(no subject)', body })
        addEmailLocal(sent)
        onClose()
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Send failed.', 'warning')
      } finally {
        setSending(false)
      }
      return
    }
    addEmail({ folder: 'sent', subject: subject || '(no subject)', recipients, body, bodyPreview: body.slice(0, 80), projectId: original?.projectId })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/20 p-6" onClick={onClose}>
      <div className="flex h-[26rem] w-[28rem] flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-3 py-2">
          <p className="text-sm font-medium">New message</p>
          <button onClick={onClose}><X size={15} /></button>
        </div>
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To" className="border-b border-[var(--color-border)] px-3 py-2 text-sm outline-none" />
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="border-b border-[var(--color-border)] px-3 py-2 text-sm outline-none" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" className="flex-1 resize-none px-3 py-2 text-sm outline-none" />
        <div className="flex justify-end gap-2 border-t border-[var(--color-border)] p-2.5">
          <button onClick={saveDraft} disabled={sending} className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs disabled:opacity-50">Save draft</button>
          <button onClick={send} disabled={sending} className="rounded-md bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-[var(--color-surface)] disabled:opacity-50">
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
