// Thin wrapper around the YouTube Data API v3 REST endpoints, called directly
// from the browser with the access token from googleAuth.ts. Kept dependency-free
// (no `googleapis` package) since a handful of fetch calls cover everything used here.
const API_BASE = 'https://www.googleapis.com/youtube/v3'
export const AAYAMA_PLAYLIST_TITLE = 'AAYAMA'

async function ytFetch(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`YouTube API error (${res.status}): ${body.slice(0, 200)}`)
  }
  return res.json()
}

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/,
  ]
  for (const re of patterns) {
    const m = url.match(re)
    if (m) return m[1]
  }
  if (/^[\w-]{11}$/.test(url)) return url
  return null
}

/** Parses an ISO-8601 duration ("PT1H2M3S") into total seconds. */
export function parseIsoDuration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!m) return 0
  const [, h, min, s] = m
  return (Number(h) || 0) * 3600 + (Number(min) || 0) * 60 + (Number(s) || 0)
}

export async function getMyChannelTitle(token: string): Promise<string | undefined> {
  const data = await ytFetch(token, '/channels?part=snippet&mine=true')
  return data.items?.[0]?.snippet?.title
}

export async function findPlaylistByTitle(token: string, title: string): Promise<string | undefined> {
  let pageToken = ''
  do {
    const data = await ytFetch(token, `/playlists?part=snippet&mine=true&maxResults=50${pageToken ? `&pageToken=${pageToken}` : ''}`)
    const match = (data.items ?? []).find((p: { snippet: { title: string } }) => p.snippet.title === title)
    if (match) return match.id
    pageToken = data.nextPageToken ?? ''
  } while (pageToken)
  return undefined
}

export async function createPlaylist(token: string, title: string): Promise<string> {
  const data = await ytFetch(token, '/playlists?part=snippet,status', {
    method: 'POST',
    body: JSON.stringify({ snippet: { title, description: 'Synced automatically by Aayama.' }, status: { privacyStatus: 'private' } }),
  })
  return data.id
}

export async function findOrCreateAayamaPlaylist(token: string): Promise<string> {
  const existing = await findPlaylistByTitle(token, AAYAMA_PLAYLIST_TITLE)
  return existing ?? createPlaylist(token, AAYAMA_PLAYLIST_TITLE)
}

export interface FetchedPlaylistVideo {
  videoId: string
  title: string
  channelTitle?: string
  thumbnailUrl?: string
  durationSeconds?: number
}

export async function listPlaylistVideos(token: string, playlistId: string): Promise<FetchedPlaylistVideo[]> {
  const items: { videoId: string; title: string; channelTitle?: string; thumbnailUrl?: string }[] = []
  let pageToken = ''
  do {
    const data = await ytFetch(token, `/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50${pageToken ? `&pageToken=${pageToken}` : ''}`)
    for (const item of data.items ?? []) {
      const videoId = item.snippet?.resourceId?.videoId
      if (!videoId) continue
      items.push({
        videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.videoOwnerChannelTitle,
        thumbnailUrl: item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url,
      })
    }
    pageToken = data.nextPageToken ?? ''
  } while (pageToken)

  // Batch-fetch durations (videos.list accepts up to 50 IDs per call).
  const durations = new Map<string, number>()
  for (let i = 0; i < items.length; i += 50) {
    const batch = items.slice(i, i + 50)
    const data = await ytFetch(token, `/videos?part=contentDetails&id=${batch.map((b) => b.videoId).join(',')}`)
    for (const v of data.items ?? []) durations.set(v.id, parseIsoDuration(v.contentDetails.duration))
  }

  return items.map((it) => ({ ...it, durationSeconds: durations.get(it.videoId) }))
}

export async function addVideoToPlaylist(token: string, playlistId: string, videoId: string): Promise<void> {
  await ytFetch(token, '/playlistItems?part=snippet', {
    method: 'POST',
    body: JSON.stringify({ snippet: { playlistId, resourceId: { kind: 'youtube#video', videoId } } }),
  })
}
