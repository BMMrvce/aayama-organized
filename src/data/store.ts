// Central application store — the single source of truth every module reads
// from and writes to, so a change made in one view (e.g. completing a task on
// the Dashboard) is immediately reflected everywhere else (Calendar, Projects,
// Weekly Planner...).
//
// In demo mode (no Supabase project connected yet, see src/lib/supabase.ts)
// this is backed by localStorage via zustand/persist. The shape mirrors the
// Supabase schema in supabase/migrations/0001_init.sql 1:1, so swapping the
// persistence layer for real Supabase queries later does not require
// reshaping any component.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  EmailAccount, EmailFolder, EmailMessage, HydrationLog, LearningResource, Meeting,
  MoneyEntry, Note, NoteBlock, Project, ProjectColor, Task, WorkingHoursConfig,
  Workspace, YouTubeConnection, YouTubeVideo,
} from '@/types'
import { PROJECT_COLORS } from '@/types'
import {
  defaultWorkingHours, seedEmailAccounts, seedEmails, seedHydrationLogs,
  seedLearningResources, seedMeetings, seedMoneyEntries, seedNotes, seedProjects,
  seedTasks, seedWorkspaces, seedYouTubeVideos,
} from './seed'

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()

interface AppState {
  activeWorkspaceId: string
  workspaces: Workspace[]
  projects: Project[]
  tasks: Task[]
  meetings: Meeting[]
  notes: Note[]
  emailAccounts: EmailAccount[]
  emails: EmailMessage[]
  youtubeVideos: YouTubeVideo[]
  youtubeConnection: YouTubeConnection | null
  learningResources: LearningResource[]
  moneyEntries: MoneyEntry[]
  hydrationLogs: HydrationLog[]
  workingHours: WorkingHoursConfig
  dashboardLayout: Record<'professional' | 'personal', string[]>
  hydrationIntervalMinutes: number
  hydrationEnabled: boolean
  shortcuts: Record<string, string>
  workUpdateRecipients: string
  workUpdateCc: string
  reportsEnabled: boolean
  moduleVisibility: Record<string, boolean>

  setActiveWorkspace: (id: string) => void
  setDashboardLayout: (kind: 'professional' | 'personal', order: string[]) => void
  resetDashboardLayout: (kind: 'professional' | 'personal') => void
  nextProjectColor: () => ProjectColor

  addProject: (p: Partial<Project> & { name: string }) => Project
  updateProject: (id: string, patch: Partial<Project>) => void

  addTask: (t: Partial<Task> & { title: string; projectId: string }) => Task
  updateTask: (id: string, patch: Partial<Task>) => void
  completeTask: (id: string) => void
  deleteTask: (id: string) => void

  addMeeting: (m: Partial<Meeting> & { title: string; start: string; end: string }) => Meeting
  updateMeeting: (id: string, patch: Partial<Meeting>) => void
  deleteMeeting: (id: string) => void

  addNote: (n: Partial<Note> & { collection: Note['collection']; title: string }) => Note
  updateNote: (id: string, patch: Partial<Note>) => void
  updateNoteBlocks: (id: string, blocks: NoteBlock[]) => void
  deleteNote: (id: string) => void

  markEmailRead: (id: string) => void
  addEmail: (e: Partial<EmailMessage> & { folder: EmailFolder; subject: string }) => EmailMessage

  addYouTubeVideo: (v: Partial<YouTubeVideo> & { url: string; videoId: string }) => YouTubeVideo
  updateYouTubeVideo: (id: string, patch: Partial<YouTubeVideo>) => void
  deleteYouTubeVideo: (id: string) => void
  connectYouTube: (conn: YouTubeConnection) => void
  disconnectYouTube: () => void
  /** Adds new videos found in a synced playlist and refreshes metadata on ones already known, without clobbering local progress/status/notes. */
  upsertYouTubeVideos: (playlistId: string, videos: { videoId: string; title: string; channelTitle?: string; thumbnailUrl?: string; durationSeconds?: number }[]) => void

  addMoneyEntry: (e: Partial<MoneyEntry> & { type: MoneyEntry['type']; amount: number; category: string }) => MoneyEntry
  logHydration: () => void

  updateWorkingHours: (patch: Partial<WorkingHoursConfig>) => void
  setHydrationSettings: (patch: { intervalMinutes?: number; enabled?: boolean }) => void
  updateShortcut: (action: string, key: string) => void
  resetShortcuts: () => void
  updateWorkUpdateSettings: (patch: { recipients?: string; cc?: string }) => void
  setReportsEnabled: (enabled: boolean) => void
  setModuleVisible: (module: string, visible: boolean) => void
  resetDemoData: () => void
}

export const DEFAULT_PROFESSIONAL_LAYOUT = ['todo', 'calendar', 'inbox', 'weekly']
export const DEFAULT_PERSONAL_LAYOUT = ['todo', 'calendar', 'youtube', 'hydration']

export const DEFAULT_SHORTCUTS: Record<string, string> = {
  newTask: 't', newMeeting: 'm', openInbox: 'i', composeEmail: 'c', globalSearch: 's',
}

export const SHORTCUT_LABELS: Record<string, string> = {
  newTask: 'New task', newMeeting: 'New meeting', openInbox: 'Open inbox',
  composeEmail: 'Compose email', globalSearch: 'Global search',
}

const initialDemoState = {
  activeWorkspaceId: 'ws-professional',
  dashboardLayout: {
    professional: DEFAULT_PROFESSIONAL_LAYOUT,
    personal: DEFAULT_PERSONAL_LAYOUT,
  },
  hydrationIntervalMinutes: 15,
  hydrationEnabled: true,
  shortcuts: { ...DEFAULT_SHORTCUTS },
  workUpdateRecipients: '',
  workUpdateCc: '',
  reportsEnabled: true,
  moduleVisibility: {
    calendar: true, planner: true, projects: true, mails: true, notes: true, learning: true, money: true,
  },
  workspaces: seedWorkspaces,
  projects: seedProjects,
  tasks: seedTasks,
  meetings: seedMeetings,
  notes: seedNotes,
  emailAccounts: seedEmailAccounts,
  emails: seedEmails,
  youtubeVideos: seedYouTubeVideos,
  youtubeConnection: null,
  learningResources: seedLearningResources,
  moneyEntries: seedMoneyEntries,
  hydrationLogs: seedHydrationLogs,
  workingHours: defaultWorkingHours,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialDemoState,

      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
      setDashboardLayout: (kind, order) => set({
        dashboardLayout: { ...get().dashboardLayout, [kind]: order },
      }),
      resetDashboardLayout: (kind) => set({
        dashboardLayout: {
          ...get().dashboardLayout,
          [kind]: kind === 'professional' ? DEFAULT_PROFESSIONAL_LAYOUT : DEFAULT_PERSONAL_LAYOUT,
        },
      }),

      nextProjectColor: () => {
        const used = get().projects.length
        return PROJECT_COLORS[used % PROJECT_COLORS.length]
      },

      addProject: (p) => {
        const project: Project = {
          id: uid(), workspaceId: get().activeWorkspaceId, status: 'active',
          color: get().nextProjectColor(), completionPct: 0, contactEmails: [],
          createdAt: now(), ...p,
        }
        set({ projects: [...get().projects, project] })
        return project
      },
      updateProject: (id, patch) => set({
        projects: get().projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }),

      addTask: (t) => {
        const task: Task = {
          id: uid(), workspaceId: get().activeWorkspaceId, status: 'todo',
          priority: 'medium', noteIds: [], createdAt: now(), ...t,
        }
        set({ tasks: [...get().tasks, task] })
        return task
      },
      updateTask: (id, patch) => set({
        tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }),
      completeTask: (id) => set({
        tasks: get().tasks.map((t) => (t.id === id
          ? { ...t, status: 'done', completedAt: now() }
          : t)),
      }),
      deleteTask: (id) => set({ tasks: get().tasks.filter((t) => t.id !== id) }),

      addMeeting: (m) => {
        const meeting: Meeting = {
          id: uid(), workspaceId: get().activeWorkspaceId, attendees: [],
          noteIds: [], createdAt: now(), ...m,
        }
        set({ meetings: [...get().meetings, meeting] })
        return meeting
      },
      updateMeeting: (id, patch) => set({
        meetings: get().meetings.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }),
      deleteMeeting: (id) => set({ meetings: get().meetings.filter((m) => m.id !== id) }),

      addNote: (n) => {
        const note: Note = {
          id: uid(), workspaceId: get().activeWorkspaceId, blocks: [],
          updatedAt: now(), createdAt: now(), ...n,
        }
        set({ notes: [...get().notes, note] })
        return note
      },
      updateNote: (id, patch) => set({
        notes: get().notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now() } : n)),
      }),
      updateNoteBlocks: (id, blocks) => set({
        notes: get().notes.map((n) => (n.id === id ? { ...n, blocks, updatedAt: now() } : n)),
      }),
      deleteNote: (id) => set({ notes: get().notes.filter((n) => n.id !== id) }),

      markEmailRead: (id) => set({
        emails: get().emails.map((e) => (e.id === id ? { ...e, isRead: true } : e)),
      }),
      addEmail: (e) => {
        const account = get().emailAccounts[0]
        const message: EmailMessage = {
          id: uid(), accountId: account?.id ?? 'acct-1', sender: account?.emailAddress ?? '',
          recipients: [], cc: [], bodyPreview: (e.body ?? '').slice(0, 80), body: '', isRead: true,
          hasAttachments: false, receivedAt: now(), ...e,
        }
        set({ emails: [...get().emails, message] })
        return message
      },

      addYouTubeVideo: (v) => {
        const video: YouTubeVideo = {
          id: uid(), workspaceId: get().activeWorkspaceId, status: 'unwatched', addedAt: now(), title: v.url, ...v,
        }
        set({ youtubeVideos: [...get().youtubeVideos, video] })
        return video
      },
      updateYouTubeVideo: (id, patch) => set({
        youtubeVideos: get().youtubeVideos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
      }),
      deleteYouTubeVideo: (id) => set({ youtubeVideos: get().youtubeVideos.filter((v) => v.id !== id) }),
      connectYouTube: (conn) => set({ youtubeConnection: conn }),
      disconnectYouTube: () => set({ youtubeConnection: null }),
      upsertYouTubeVideos: (playlistId, videos) => {
        const existing = get().youtubeVideos
        const byVideoId = new Map(existing.map((v) => [v.videoId, v]))
        const merged = videos.map((fetched) => {
          const found = byVideoId.get(fetched.videoId)
          if (found) {
            return {
              ...found, title: fetched.title, channelTitle: fetched.channelTitle,
              thumbnailUrl: fetched.thumbnailUrl, durationSeconds: fetched.durationSeconds, playlistId,
            }
          }
          const video: YouTubeVideo = {
            id: uid(), workspaceId: get().activeWorkspaceId, url: `https://www.youtube.com/watch?v=${fetched.videoId}`,
            status: 'unwatched', addedAt: now(), playlistId, ...fetched,
          }
          return video
        })
        const untouched = existing.filter((v) => v.playlistId !== playlistId)
        set({ youtubeVideos: [...untouched, ...merged] })
      },

      addMoneyEntry: (e) => {
        const entry: MoneyEntry = { id: uid(), currency: 'USD', date: now().slice(0, 10), ...e }
        set({ moneyEntries: [...get().moneyEntries, entry] })
        return entry
      },
      logHydration: () => set({
        hydrationLogs: [...get().hydrationLogs, { id: uid(), loggedAt: now() }],
      }),

      updateWorkingHours: (patch) => set({ workingHours: { ...get().workingHours, ...patch } }),
      setHydrationSettings: (patch) => set({
        hydrationIntervalMinutes: patch.intervalMinutes ?? get().hydrationIntervalMinutes,
        hydrationEnabled: patch.enabled ?? get().hydrationEnabled,
      }),
      updateShortcut: (action, key) => set({ shortcuts: { ...get().shortcuts, [action]: key.toLowerCase() } }),
      resetShortcuts: () => set({ shortcuts: { ...DEFAULT_SHORTCUTS } }),
      updateWorkUpdateSettings: (patch) => set({
        workUpdateRecipients: patch.recipients ?? get().workUpdateRecipients,
        workUpdateCc: patch.cc ?? get().workUpdateCc,
      }),
      setReportsEnabled: (enabled) => set({ reportsEnabled: enabled }),
      setModuleVisible: (module, visible) => set({
        moduleVisibility: { ...get().moduleVisibility, [module]: visible },
      }),

      resetDemoData: () => set({ ...initialDemoState }),
    }),
    { name: 'aayama-store-v1' },
  ),
)
