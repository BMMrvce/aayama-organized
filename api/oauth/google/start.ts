// POST (authenticated, same Bearer-token pattern as api/mail/*.ts) → begins
// the YouTube OAuth flow. Returns the Google authorize URL for the browser to
// navigate to (a full page redirect, not a fetch — Google's consent screen
// can't be shown inside a fetch response).
import { randomBytes } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authenticate } from '../../mail/_auth.js'
import { authorizeUrl, callbackUrl, googleOAuthConfigured, setOAuthStateCookie } from './_shared.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  if (!googleOAuthConfigured()) {
    res.status(503).json({ error: 'Google sign-in is not set up on this server (GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET unset).' })
    return
  }

  let userId: string
  try {
    ({ userId } = await authenticate(req))
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Unauthorized' })
    return
  }

  const nonce = randomBytes(24).toString('base64url')
  const redirectUri = callbackUrl(req)
  setOAuthStateCookie(res, { nonce, userId }, redirectUri.startsWith('https:'))
  res.status(200).json({ url: authorizeUrl(redirectUri, nonce) })
}
