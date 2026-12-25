import { useState } from 'react'
import { X } from 'lucide-react'
import { connectHostinger } from '@/lib/hostingerConnect'
import { useToast } from '@/components/toast/ToastProvider'

const FIELD_CLASS = 'w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm outline-none focus:border-[var(--color-border-strong)]'

export function HostingerConnectModal({ onClose, onConnected }: { onClose: () => void; onConnected: () => void }) {
  const { showToast } = useToast()
  const [emailAddress, setEmailAddress] = useState('')
  const [imapHost, setImapHost] = useState('imap.hostinger.com')
  const [imapPort, setImapPort] = useState(993)
  const [smtpHost, setSmtpHost] = useState('smtp.hostinger.com')
  const [smtpPort, setSmtpPort] = useState(465)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    if (!emailAddress.trim() || !username.trim() || !password.trim()) {
      setError('Email, username, and password are required.')
      return
    }
    setConnecting(true)
    setError(null)
    try {
      await connectHostinger({ emailAddress: emailAddress.trim(), imapHost, imapPort, smtpHost, smtpPort, username: username.trim(), password })
      showToast(`Connected ${emailAddress.trim()} via Hostinger.`)
      onConnected()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save these credentials.')
    } finally {
      setConnecting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Connect Hostinger mailbox</h3>
          <button onClick={onClose} className="text-[var(--color-text-faint)] hover:text-[var(--color-text)]"><X size={16} /></button>
        </div>
        <p className="mb-3 text-xs text-[var(--color-text-faint)]">
          Find these under Hostinger hPanel → Emails → your mailbox → Configure email client. Stored write-only — never shown again after saving.
        </p>
        <div className="space-y-2.5">
          <input value={emailAddress} onChange={(e) => setEmailAddress(e.target.value)} placeholder="you@yourdomain.com" className={FIELD_CLASS} />
          <div className="grid grid-cols-2 gap-2">
            <input value={imapHost} onChange={(e) => setImapHost(e.target.value)} placeholder="IMAP host" className={FIELD_CLASS} />
            <input type="number" value={imapPort} onChange={(e) => setImapPort(Number(e.target.value))} placeholder="IMAP port" className={FIELD_CLASS} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="SMTP host" className={FIELD_CLASS} />
            <input type="number" value={smtpPort} onChange={(e) => setSmtpPort(Number(e.target.value))} placeholder="SMTP port" className={FIELD_CLASS} />
          </div>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username (usually your email)" className={FIELD_CLASS} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className={FIELD_CLASS} />

          {error && <p className="rounded-md bg-[var(--color-meeting-bg)] px-2.5 py-1.5 text-xs text-[var(--color-meeting)]">{error}</p>}

          <button
            onClick={submit}
            disabled={connecting}
            className="w-full rounded-md bg-[var(--color-accent)] py-1.5 text-sm font-medium text-[var(--color-surface)] disabled:opacity-50"
          >
            {connecting ? 'Connecting…' : 'Connect'}
          </button>
        </div>
      </div>
    </div>
  )
}
