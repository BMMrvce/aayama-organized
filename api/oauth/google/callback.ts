// GET — Google redirects the user's browser here after consent (or denial).
// No Authorization header arrives on this request (it's a plain navigation,
// not a fetch from our own frontend), so identity comes from the httpOnly
// cookie start.ts set, verified against the `state` query param to stop a
// replayed/forged code from being accepted (CSRF).
import { createClient } from '@supabase/supabase-js'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { findHomeWorkspaceId } from '../../mail/_auth.js'
import { callbackUrl, clearOAuthStateCookie, exchangeCode, readOAuthStateCookie } from './_shared.js'

function redirectTo(res: VercelResponse, result: 'connected' | 'error', reason?: string) {
  const url = new URL('/settings', 'http://placeholder') // origin is discarded below; redirect is always same-site
  url.searchParams.set('youtube', result)
  if (reason) url.searchParams.set('reason', reason)
  res.redirect(302, url.pathname + url.search)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const flow = readOAuthStateCookie(req)
  clearOAuthStateCookie(res)

  const asString = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
  if (!flow) return redirectTo(res, 'error', 'expired')
  if (req.query.error) return redirectTo(res, 'error', asString(req.query.error) === 'access_denied' ? 'denied' : 'failed')
  const state = asString(req.query.state)
  const code = asString(req.query.code)
  if (!state || state !== flow.nonce || !code) return redirectTo(res, 'error', 'failed')

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return redirectTo(res, 'error', 'config')
  const admin = createClient(supabaseUrl, serviceRoleKey)

  try {
    const grant = await exchangeCode(code, callbackUrl(req))
    if (!grant.refresh_token) {
      // Google only sends one when the user hasn't already granted this
      // scope without revoking it — prompt=consent in _shared.ts is meant to
      // prevent this, but surface a clear reason if it still happens.
      return redirectTo(res, 'error', 'no-refresh-token')
    }
    const workspaceId = await findHomeWorkspaceId(admin, flow.userId)
    if (!workspaceId) return redirectTo(res, 'error', 'no-workspace')

    const { error } = await admin.from('youtube_oauth_tokens').upsert(
      { workspace_id: workspaceId, refresh_token: grant.refresh_token, scope: grant.scope ?? null, updated_at: new Date().toISOString() },
      { onConflict: 'workspace_id' },
    )
    if (error) throw new Error(error.message)
  } catch (err) {
    console.error('[oauth/google/callback]', err instanceof Error ? err.message : err)
    return redirectTo(res, 'error', 'failed')
  }

  redirectTo(res, 'connected')
}
