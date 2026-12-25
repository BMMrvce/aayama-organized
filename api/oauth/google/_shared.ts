// Shared by start.ts/callback.ts/token.ts/disconnect.ts: the server-side
// Google OAuth 2.0 "authorization code" flow for YouTube, replacing the old
// client-side Google Identity Services popup (src/lib/googleAuth.ts's old
// implementation), which required registering every exact origin (scheme +
// host + port) as an "Authorized JavaScript origin" — brittle across
// localhost ports and deploy previews, and the source of repeated
// `origin_mismatch` errors. A redirect-based flow only needs one "Authorized
// redirect URI" per environment and never touches origin matching at all.
import type { VercelRequest, VercelResponse } from '@vercel/node'

export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const COOKIE_NAME = 'google_oauth_state'

export function googleOAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

/** Where Google redirects back to after consent — must match a redirect URI registered on the OAuth client exactly. */
export function callbackUrl(req: VercelRequest) {
  const host = req.headers['x-forwarded-host'] ?? req.headers.host
  const proto = req.headers['x-forwarded-proto'] ?? (String(host).startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}/api/oauth/google/callback`
}

export function authorizeUrl(redirectUri: string, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: YOUTUBE_SCOPE,
    state,
    access_type: 'offline', // request a refresh token, not just a short-lived access token
    prompt: 'consent', // force Google to re-issue a refresh token every time (it's only sent on first consent otherwise)
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`
}

interface TokenGrant {
  access_token: string
  refresh_token?: string
  expires_in: number
  scope?: string
}

async function requestToken(grant: Record<string, string>): Promise<TokenGrant> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      ...grant,
    }),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<TokenGrant> & { error?: string; error_description?: string }
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description ?? data.error ?? 'Google token request failed.')
  }
  return { access_token: data.access_token, refresh_token: data.refresh_token, expires_in: data.expires_in ?? 3600, scope: data.scope }
}

export const exchangeCode = (code: string, redirectUri: string) => requestToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
export const refreshAccessToken = (refreshToken: string) => requestToken({ grant_type: 'refresh_token', refresh_token: refreshToken })

interface OAuthFlowCookie {
  nonce: string
  userId: string
}

/**
 * Sets a short-lived httpOnly cookie carrying the nonce + userId this flow
 * belongs to. Its content is only ever written by our own server after
 * verifying the caller's Supabase bearer token (see start.ts), so — unlike a
 * client-supplied value — it can be trusted as-is when callback.ts reads it
 * back; the nonce just stops a forged/replayed `code` param from a
 * different flow being accepted (CSRF).
 */
export function setOAuthStateCookie(res: VercelResponse, flow: OAuthFlowCookie, secure: boolean) {
  const value = Buffer.from(JSON.stringify(flow)).toString('base64url')
  const attrs = [`${COOKIE_NAME}=${value}`, 'Path=/api/oauth/google', 'HttpOnly', 'SameSite=Lax', 'Max-Age=600']
  if (secure) attrs.push('Secure')
  res.setHeader('Set-Cookie', attrs.join('; '))
}

export function clearOAuthStateCookie(res: VercelResponse) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/api/oauth/google; Max-Age=0`)
}

export function readOAuthStateCookie(req: VercelRequest): OAuthFlowCookie | null {
  const header = req.headers.cookie ?? ''
  const match = header.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE_NAME}=`))
  if (!match) return null
  try {
    const parsed = JSON.parse(Buffer.from(match.slice(COOKIE_NAME.length + 1), 'base64url').toString('utf8')) as Partial<OAuthFlowCookie>
    if (typeof parsed.nonce !== 'string' || typeof parsed.userId !== 'string') return null
    return { nonce: parsed.nonce, userId: parsed.userId }
  } catch {
    return null
  }
}
