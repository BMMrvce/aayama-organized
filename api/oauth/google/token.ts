// POST (authenticated) → mints a short-lived YouTube access token from the
// caller's stored refresh token, for src/lib/googleAuth.ts to call directly.
// The refresh token itself never leaves the server (see
// supabase/migrations/0006_youtube_oauth_tokens.sql).
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authenticate, findHomeWorkspaceId } from '../../mail/_auth.js'
import { refreshAccessToken } from './_shared.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let userId: string
  let admin: Awaited<ReturnType<typeof authenticate>>['admin']
  try {
    ({ userId, admin } = await authenticate(req))
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Unauthorized' })
    return
  }

  const workspaceId = await findHomeWorkspaceId(admin, userId)
  if (!workspaceId) {
    res.status(400).json({ error: 'No workspace found.' })
    return
  }

  const { data: row, error } = await admin
    .from('youtube_oauth_tokens')
    .select('refresh_token')
    .eq('workspace_id', workspaceId)
    .maybeSingle()
  if (error) {
    res.status(500).json({ error: `Could not look up the YouTube connection: ${error.message}` })
    return
  }
  if (!row) {
    res.status(404).json({ error: 'YouTube is not connected.' })
    return
  }

  try {
    const grant = await refreshAccessToken(row.refresh_token)
    res.status(200).json({ accessToken: grant.access_token, expiresIn: grant.expires_in })
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Could not refresh the Google access token.' })
  }
}
