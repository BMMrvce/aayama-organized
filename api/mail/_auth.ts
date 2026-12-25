// Shared by api/mail/sync.ts, api/mail/send.ts, and api/oauth/google/*.ts.
// These run with no browser session, so each request carries the caller's
// own Supabase access token (set by src/lib/hostingerConnect.ts and
// src/lib/googleAuth.ts) which we verify here, then use the service-role
// key — the only role allowed to read email_accounts.credentials and
// youtube_oauth_tokens.refresh_token (see
// supabase/migrations/0004_email_credentials_column_security.sql and
// 0006_youtube_oauth_tokens.sql) — but every query the caller makes with it
// must still filter by the verified userId, since the service role itself
// bypasses Row Level Security entirely.
import type { VercelRequest } from '@vercel/node'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export async function authenticate(req: VercelRequest): Promise<{ userId: string; admin: SupabaseClient }> {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw new Error('Missing Authorization header.')
  const token = header.slice('Bearer '.length)

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !anonKey || !serviceRoleKey) throw new Error('Supabase is not configured on this deployment.')

  const anonClient = createClient(supabaseUrl, anonKey)
  const { data, error } = await anonClient.auth.getUser(token)
  if (error || !data.user) throw new Error('Invalid session.')

  const admin = createClient(supabaseUrl, serviceRoleKey)
  return { userId: data.user.id, admin }
}

interface ImapSmtpCredentials {
  imapHost: string
  imapPort: number
  smtpHost: string
  smtpPort: number
  username: string
  password: string
}

/** The caller's connected Hostinger (IMAP/SMTP) account, verified to belong to them via their own workspaces. */
export async function findConnectedImapAccount(admin: SupabaseClient, userId: string) {
  const { data: workspaces, error: workspacesError } = await admin.from('workspaces').select('id').eq('owner_id', userId)
  // A query error (e.g. a bad/placeholder SUPABASE_SERVICE_ROLE_KEY, or the
  // migrations never having been run) looks identical to "no rows" unless
  // checked explicitly — surface it instead of silently reporting "not found".
  if (workspacesError) throw new Error(`Could not look up workspaces: ${workspacesError.message}`)
  const workspaceIds = (workspaces ?? []).map((w: { id: string }) => w.id)
  if (workspaceIds.length === 0) return null

  const { data: account, error: accountError } = await admin
    .from('email_accounts')
    .select('id, workspace_id, email_address, credentials')
    .in('workspace_id', workspaceIds)
    .eq('provider', 'imap')
    .eq('connected', true)
    .limit(1)
    .maybeSingle()
  if (accountError) throw new Error(`Could not look up the connected mailbox: ${accountError.message}`)
  if (!account?.credentials) return null

  return account as { id: string; workspace_id: string; email_address: string; credentials: ImapSmtpCredentials }
}

/** The caller's "home" (professional) workspace id, or null if they have none yet. */
export async function findHomeWorkspaceId(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data, error } = await admin.from('workspaces').select('id, type').eq('owner_id', userId)
  if (error) throw new Error(`Could not look up workspaces: ${error.message}`)
  const workspaces = data ?? []
  return (workspaces.find((w) => w.type === 'professional') ?? workspaces[0])?.id ?? null
}
