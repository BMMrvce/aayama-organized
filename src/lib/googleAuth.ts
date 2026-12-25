// Server-side Google OAuth for YouTube (authorization code flow), via
// api/oauth/google/*.ts. Replaces an earlier client-side Google Identity
// Services popup, which required this app's exact origin (scheme + host +
// port) to be registered as an "Authorized JavaScript origin" — brittle
// across localhost ports and deploy previews, and the source of repeated
// `origin_mismatch` errors. A redirect-based flow needs only one
// "Authorized redirect URI" per environment and never does origin matching.
//
// VITE_GOOGLE_CLIENT_ID here is just a UI flag (truthy once you've set up
// Google OAuth) — the actual client ID/secret used for the token exchange
// live server-side as GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET (see
// .env.example and api/oauth/google/_shared.ts).
import { authedFetch } from './apiFetch'

export const isGoogleOAuthConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

/** Starts the OAuth flow by navigating the whole page to Google's consent screen. */
export async function startYouTubeOAuth(): Promise<void> {
  if (!isGoogleOAuthConfigured) {
    throw new Error('Google OAuth is not configured on this deployment (VITE_GOOGLE_CLIENT_ID is unset).')
  }
  const { url } = await authedFetch('/api/oauth/google/start')
  window.location.href = url
}

let cachedToken: { token: string; expiresAt: number } | null = null

/** Resolves with a YouTube-scoped access token, refreshed server-side from the stored connection. */
export async function requestYouTubeAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token
  }
  const { accessToken, expiresIn } = await authedFetch('/api/oauth/google/token')
  cachedToken = { token: accessToken, expiresAt: Date.now() + (expiresIn - 60) * 1000 }
  return cachedToken.token
}

export function clearCachedYouTubeToken() {
  cachedToken = null
}

export async function disconnectYouTubeOAuth(): Promise<void> {
  clearCachedYouTubeToken()
  await authedFetch('/api/oauth/google/disconnect')
}
