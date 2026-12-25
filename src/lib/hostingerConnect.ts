// Hostinger has no OAuth app to register — it's a plain IMAP/SMTP mailbox, so
// the user types their real credentials directly into this app (never through
// an AI chat). The credentials are written straight to Supabase and are
// write-only from the browser from then on (see
// supabase/migrations/0004_email_credentials_column_security.sql) — actually
// fetching/sending mail happens server-side in api/mail/*.ts, which read that
// column using the service-role key, not the browser.
import { supabase } from './supabase'
import { getCurrentSession } from './supabaseAuth'
import { useAppStore } from '@/data/store'
import type { EmailMessage } from '@/types'

export interface HostingerCredentials {
  emailAddress: string
  imapHost: string
  imapPort: number
  smtpHost: string
  smtpPort: number
  username: string
  password: string
}

function homeWorkspaceId(): string {
  const id = useAppStore.getState().workspaces.find((w) => w.type === 'professional')?.id
  if (!id) throw new Error('No workspace found.')
  return id
}

export async function connectHostinger(creds: HostingerCredentials): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const workspaceId = homeWorkspaceId()

  await authedFetch('/api/mail/verify', {
    imapHost: creds.imapHost, imapPort: creds.imapPort, username: creds.username, password: creds.password,
  })

  const { data: existing, error: findError } = await supabase
    .from('email_accounts').select('id').eq('workspace_id', workspaceId).eq('provider', 'imap').limit(1).maybeSingle()
  if (findError) throw findError

  const row = {
    workspace_id: workspaceId, provider: 'imap' as const, email_address: creds.emailAddress, connected: true,
    credentials: {
      imapHost: creds.imapHost, imapPort: creds.imapPort, smtpHost: creds.smtpHost, smtpPort: creds.smtpPort,
      username: creds.username, password: creds.password,
    },
  }

  let id = existing?.id
  if (existing) {
    const { error } = await supabase.from('email_accounts').update(row).eq('id', existing.id)
    if (error) throw error
  } else {
    const { data, error } = await supabase.from('email_accounts').insert(row).select('id').single()
    if (error) throw error
    id = data.id
  }

  useAppStore.getState().setHostingerAccountLocal({ id: id!, provider: 'imap', emailAddress: creds.emailAddress, connected: true })
}

export async function disconnectHostinger(): Promise<void> {
  if (!supabase) return
  const workspaceId = homeWorkspaceId()
  const { error } = await supabase.from('email_accounts').update({ connected: false, credentials: null }).eq('workspace_id', workspaceId).eq('provider', 'imap')
  if (error) throw error
  useAppStore.getState().setHostingerAccountLocal(null)
}

async function authedFetch(path: string, body?: unknown) {
  const session = getCurrentSession()
  if (!session) throw new Error('Not signed in.')
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(
      res.ok
        ? `Request to ${path} returned an unreadable response.`
        : `Request to ${path} failed (${res.status}), likely a server timeout. Try again.`,
    )
  }
  if (!res.ok) throw new Error(data.error ?? `Request to ${path} failed.`)
  return data
}

export async function syncHostingerInbox(): Promise<{ imported: number }> {
  return authedFetch('/api/mail/sync')
}

export async function sendViaHostinger(email: { to: string[]; cc?: string[]; subject: string; body: string }): Promise<EmailMessage> {
  const data = await authedFetch('/api/mail/send', email)
  return data.email as EmailMessage
}
