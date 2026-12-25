// Shared by src/lib/hostingerConnect.ts and src/lib/googleAuth.ts: POSTs to
// one of our own Vercel serverless functions with the caller's Supabase
// access token as a Bearer header, the same auth pattern api/mail/_auth.ts
// and api/oauth/google/*.ts expect.
import { getCurrentSession } from './supabaseAuth'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function authedFetch(path: string, body?: unknown): Promise<any> {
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
