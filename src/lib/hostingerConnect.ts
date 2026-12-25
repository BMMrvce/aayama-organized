// Hostinger has no OAuth app to register — it's a plain IMAP/SMTP mailbox, so
// the user types their real credentials directly into this app (never through
// an AI chat). The credentials are written straight to Supabase and are
// write-only from the browser from then on (see
// supabase/migrations/0004_email_credentials_column_security.sql) — actually
// fetching/sending mail happens server-side in api/mail/*.ts, which read that
// column using the service-role key, not the browser.
import { authedFetch } from './apiFetch'
import { supabase } from './supabase'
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

export async function syncHostingerInbox(): Promise<{ imported: number }> {
  return authedFetch('/api/mail/sync')
}

export async function sendViaHostinger(email: { to: string[]; cc?: string[]; subject: string; body: string }): Promise<EmailMessage> {
  const data = await authedFetch('/api/mail/send', email)
  return data.email as EmailMessage
}
