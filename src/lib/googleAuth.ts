// Client-side Google OAuth for YouTube, via Google Identity Services (GIS).
// No client secret or server round-trip is needed for this flow — GIS issues
// a short-lived access token directly to the browser for the requested scope,
// which is the supported pattern for public single-page apps. Set
// VITE_GOOGLE_CLIENT_ID (from a Google Cloud OAuth "Web application" client,
// with this app's origin added to "Authorized JavaScript origins") to enable it.
export const isGoogleOAuthConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

const SCOPE = 'https://www.googleapis.com/auth/youtube'

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (resp: { access_token?: string; error?: string }) => void
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void }
        }
      }
    }
  }
}

let gisLoadPromise: Promise<void> | null = null
function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (!gisLoadPromise) {
    gisLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Failed to load Google Identity Services'))
      document.head.appendChild(script)
    })
  }
  return gisLoadPromise
}

let cachedToken: { token: string; expiresAt: number } | null = null

/** Resolves with a YouTube-scoped access token, prompting the Google sign-in popup if needed. */
export async function requestYouTubeAccessToken(): Promise<string> {
  if (!isGoogleOAuthConfigured) {
    throw new Error('Google OAuth is not configured on this deployment (VITE_GOOGLE_CLIENT_ID is unset).')
  }
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token
  }
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID as string,
      scope: SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error ?? 'Google sign-in failed or was cancelled.'))
          return
        }
        cachedToken = { token: resp.access_token, expiresAt: Date.now() + 55 * 60 * 1000 }
        resolve(resp.access_token)
      },
    })
    client.requestAccessToken()
  })
}

export function clearCachedYouTubeToken() {
  cachedToken = null
}
