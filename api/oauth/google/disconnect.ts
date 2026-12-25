// POST (authenticated) → forgets the caller's stored Google refresh token.
// The client-visible youtube_connections summary row is deleted directly by
// the browser (src/data/supabaseSync.ts deleteYouTubeConnection, same as
// before) since it holds no secret; only this table needs a server call.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authenticate, findHomeWorkspaceId } from '../../mail/_auth.js'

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
  if (workspaceId) {
    const { error } = await admin.from('youtube_oauth_tokens').delete().eq('workspace_id', workspaceId)
    if (error) {
      res.status(500).json({ error: error.message })
      return
    }
  }
  res.status(200).json({ ok: true })
}
