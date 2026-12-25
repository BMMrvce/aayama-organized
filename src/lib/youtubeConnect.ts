import { disconnectYouTubeOAuth, requestYouTubeAccessToken, startYouTubeOAuth } from './googleAuth'
import {
  addVideoToPlaylist, extractVideoId, findOrCreateAayamaPlaylist, getMyChannelTitle, listPlaylistVideos,
} from './youtubeApi'
import { useAppStore } from '@/data/store'

/** Kicks off the Google consent screen — a full page navigation, so nothing after this call runs. */
export async function connectYouTube() {
  await startYouTubeOAuth()
}

/**
 * Runs once the browser lands back on `?youtube=connected` after Google
 * consent (see src/pages/SettingsPage.tsx): finds/creates the AAYAMA
 * playlist and syncs its videos into the store, now that
 * api/oauth/google/callback.ts has already stored the refresh token.
 */
export async function finishYouTubeConnect() {
  const token = await requestYouTubeAccessToken()
  const [channelTitle, playlistId] = await Promise.all([
    getMyChannelTitle(token),
    findOrCreateAayamaPlaylist(token),
  ])
  const videos = await listPlaylistVideos(token, playlistId)
  const store = useAppStore.getState()
  store.connectYouTube({ connected: true, channelTitle, playlistId, lastSyncedAt: new Date().toISOString() })
  store.upsertYouTubeVideos(playlistId, videos)
}

export async function disconnectYouTubeAccount() {
  await disconnectYouTubeOAuth()
  useAppStore.getState().disconnectYouTube()
}

/** Re-pulls the AAYAMA playlist for an already-connected account. */
export async function syncYouTubePlaylist() {
  const store = useAppStore.getState()
  const playlistId = store.youtubeConnection?.playlistId
  if (!playlistId) throw new Error('YouTube is not connected yet.')
  const token = await requestYouTubeAccessToken()
  const videos = await listPlaylistVideos(token, playlistId)
  store.connectYouTube({ ...store.youtubeConnection, connected: true, lastSyncedAt: new Date().toISOString() })
  store.upsertYouTubeVideos(playlistId, videos)
}

/** Adds a pasted YouTube URL both to the synced AAYAMA playlist and the local list. */
export async function addVideoByUrl(url: string) {
  const store = useAppStore.getState()
  const videoId = extractVideoId(url)
  if (!videoId) throw new Error('Could not find a YouTube video ID in that URL.')
  const playlistId = store.youtubeConnection?.playlistId
  if (playlistId) {
    const token = await requestYouTubeAccessToken()
    await addVideoToPlaylist(token, playlistId, videoId)
  }
  return store.addYouTubeVideo({ url, videoId, title: url, playlistId })
}
