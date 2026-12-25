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
  Accomplishment, EmailAccount, EmailFolder, EmailMessage, Habit, HabitLog, HydrationLog, LearningResource, Meeting,
  Mood, MoneyEntry, MoodEntry, Note, NoteBlock, Project, ProjectColor, Task, WorkingHoursConfig,
  Workspace, YouTubeConnection, YouTubeVideo,
} from '@/types'
import { PROJECT_COLORS } from '@/types'
import {
  DEFAULT_MODULE_VISIBILITY, DEFAULT_PERSONAL_LAYOUT, DEFAULT_PROFESSIONAL_LAYOUT, DEFAULT_SHORTCUTS, SHORTCUT_LABELS,
  defaultWorkingHours, seedAccomplishments, seedEmailAccounts, seedEmails, seedHabitLogs, seedHabits,
  seedHydrationLogs, seedLearningResources, seedMeetings, seedMoneyEntries, seedMoodEntries, seedNotes,
  seedProjects, seedTasks, seedWorkspaces, seedYouTubeVideos,
} from './seed'
import * as sync from './supabaseSync'
import type { HydratedData } from './supabaseSync'

export { DEFAULT_PERSONAL_LAYOUT, DEFAULT_PROFESSIONAL_LAYOUT, DEFAULT_SHORTCUTS, SHORTCUT_LABELS }

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()

/** The workspace all "orphan" entities with no workspaceId of their own (money, hydration, settings, etc.) are pinned to. */
function homeWorkspaceId(get: () => AppState) {
  return get().workspaces.find((w) => w.type === 'professional')?.id ?? get().activeWorkspaceId
}

/** Habits/mood/accomplishments are a personal-life concept, pinned to the personal workspace regardless of which one is active. */
function personalWorkspaceId(get: () => AppState) {
  return get().workspaces.find((w) => w.type === 'personal')?.id ?? get().activeWorkspaceId
}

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
  habits: Habit[]
  habitLogs: HabitLog[]
  moodEntries: MoodEntry[]
  accomplishments: Accomplishment[]
  workingHours: WorkingHoursConfig
  dashboardLayout: Record<'professional' | 'personal', string[]>
  hydrationIntervalMinutes: number
  hydrationEnabled: boolean
  shortcuts: Record<string, string>
  workUpdateRecipients: string
  workUpdateCc: string
  reportsEnabled: boolean
  /** Which sidebar modules are shown, independently per workspace: workspaceId -> moduleKey -> visible. */
  moduleVisibility: Record<string, Record<string, boolean>>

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
  /** Local-state-only, no DB write — for an email a server endpoint already persisted itself (e.g. a real Hostinger send). */
  addEmailLocal: (email: EmailMessage) => void
  /** Local-state-only reflection of email_accounts.connected — the real row (incl. credentials) is written directly by src/lib/hostingerConnect.ts, bypassing the generic sync layer for security. */
  setHostingerAccountLocal: (account: EmailAccount | null) => void

  addYouTubeVideo: (v: Partial<YouTubeVideo> & { url: string; videoId: string }) => YouTubeVideo
  updateYouTubeVideo: (id: string, patch: Partial<YouTubeVideo>) => void
  deleteYouTubeVideo: (id: string) => void
  connectYouTube: (conn: YouTubeConnection) => void
  disconnectYouTube: () => void
  /** Adds new videos found in a synced playlist and refreshes metadata on ones already known, without clobbering local progress/status/notes. */
  upsertYouTubeVideos: (playlistId: string, videos: { videoId: string; title: string; channelTitle?: string; thumbnailUrl?: string; durationSeconds?: number }[]) => void

  addMoneyEntry: (e: Partial<MoneyEntry> & { type: MoneyEntry['type']; amount: number; category: string }) => MoneyEntry
  logHydration: () => void

  addHabit: (name: string) => Habit
  deleteHabit: (id: string) => void
  /** Toggles today-or-any-date's completion for a habit. */
  toggleHabitLog: (habitId: string, date: string) => void
  setMood: (date: string, mood: Mood) => void
  setAccomplishment: (date: string, text: string) => void

  updateWorkingHours: (patch: Partial<WorkingHoursConfig>) => void
  setHydrationSettings: (patch: { intervalMinutes?: number; enabled?: boolean }) => void
  updateShortcut: (action: string, key: string) => void
  resetShortcuts: () => void
  updateWorkUpdateSettings: (patch: { recipients?: string; cc?: string }) => void
  setReportsEnabled: (enabled: boolean) => void
  setModuleVisible: (module: string, visible: boolean) => void
  resetDemoData: () => void
  hydrateFromSupabase: (data: HydratedData) => void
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
  moduleVisibility: Object.fromEntries(seedWorkspaces.map((w) => [w.id, { ...DEFAULT_MODULE_VISIBILITY }])),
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
  habits: seedHabits,
  habitLogs: seedHabitLogs,
  moodEntries: seedMoodEntries,
  accomplishments: seedAccomplishments,
  workingHours: defaultWorkingHours,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialDemoState,

      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
      setDashboardLayout: (kind, order) => {
        const dashboardLayout = { ...get().dashboardLayout, [kind]: order }
        set({ dashboardLayout })
        sync.upsertSetting(homeWorkspaceId(get), 'dashboardLayout', dashboardLayout)
      },
      resetDashboardLayout: (kind) => {
        const dashboardLayout = {
          ...get().dashboardLayout,
          [kind]: kind === 'professional' ? DEFAULT_PROFESSIONAL_LAYOUT : DEFAULT_PERSONAL_LAYOUT,
        }
        set({ dashboardLayout })
        sync.upsertSetting(homeWorkspaceId(get), 'dashboardLayout', dashboardLayout)
      },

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
        sync.addProject(project)
        return project
      },
      updateProject: (id, patch) => {
        set({ projects: get().projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })
        sync.updateProject(id, patch)
      },

      addTask: (t) => {
        const task: Task = {
          id: uid(), workspaceId: get().activeWorkspaceId, status: 'todo',
          priority: 'medium', noteIds: [], createdAt: now(), ...t,
        }
        set({ tasks: [...get().tasks, task] })
        sync.addTask(task)
        return task
      },
      updateTask: (id, patch) => {
        set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
        sync.updateTask(id, patch)
      },
      completeTask: (id) => {
        const patch = { status: 'done' as const, completedAt: now() }
        set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
        sync.updateTask(id, patch)
      },
      deleteTask: (id) => {
        set({ tasks: get().tasks.filter((t) => t.id !== id) })
        sync.deleteTask(id)
      },

      addMeeting: (m) => {
        const meeting: Meeting = {
          id: uid(), workspaceId: get().activeWorkspaceId, attendees: [],
          noteIds: [], createdAt: now(), ...m,
        }
        set({ meetings: [...get().meetings, meeting] })
        sync.addMeeting(meeting)
        return meeting
      },
      updateMeeting: (id, patch) => {
        set({ meetings: get().meetings.map((m) => (m.id === id ? { ...m, ...patch } : m)) })
        sync.updateMeeting(id, patch)
      },
      deleteMeeting: (id) => {
        set({ meetings: get().meetings.filter((m) => m.id !== id) })
        sync.deleteMeeting(id)
      },

      addNote: (n) => {
        const note: Note = {
          id: uid(), workspaceId: get().activeWorkspaceId, blocks: [],
          updatedAt: now(), createdAt: now(), ...n,
        }
        set({ notes: [...get().notes, note] })
        sync.addNote(note)
        return note
      },
      updateNote: (id, patch) => {
        const fullPatch = { ...patch, updatedAt: now() }
        set({ notes: get().notes.map((n) => (n.id === id ? { ...n, ...fullPatch } : n)) })
        sync.updateNote(id, fullPatch)
      },
      updateNoteBlocks: (id, blocks) => {
        const fullPatch = { blocks, updatedAt: now() }
        set({ notes: get().notes.map((n) => (n.id === id ? { ...n, ...fullPatch } : n)) })
        sync.updateNote(id, fullPatch)
      },
      deleteNote: (id) => {
        set({ notes: get().notes.filter((n) => n.id !== id) })
        sync.deleteNote(id)
      },

      markEmailRead: (id) => {
        set({ emails: get().emails.map((e) => (e.id === id ? { ...e, isRead: true } : e)) })
        sync.updateEmail(id, { isRead: true })
      },
      addEmail: (e) => {
        const account = get().emailAccounts[0]
        const message: EmailMessage = {
          id: uid(), accountId: account?.id ?? 'acct-1', sender: account?.emailAddress ?? '',
          recipients: [], cc: [], bodyPreview: (e.body ?? '').slice(0, 80), body: '', isRead: true,
          hasAttachments: false, receivedAt: now(), ...e,
        }
        set({ emails: [...get().emails, message] })
        sync.addEmail(message, homeWorkspaceId(get))
        return message
      },
      addEmailLocal: (email) => set({ emails: [...get().emails, email] }),
      setHostingerAccountLocal: (account) => set({
        emailAccounts: account
          ? get().emailAccounts.some((a) => a.provider === 'imap')
            ? get().emailAccounts.map((a) => (a.provider === 'imap' ? account : a))
            : [...get().emailAccounts, account]
          : get().emailAccounts.map((a) => (a.provider === 'imap' ? { ...a, connected: false } : a)),
      }),

      addYouTubeVideo: (v) => {
        const video: YouTubeVideo = {
          id: uid(), workspaceId: get().activeWorkspaceId, status: 'unwatched', addedAt: now(), title: v.url, ...v,
        }
        set({ youtubeVideos: [...get().youtubeVideos, video] })
        sync.upsertYouTubeVideo(video)
        return video
      },
      updateYouTubeVideo: (id, patch) => {
        set({ youtubeVideos: get().youtubeVideos.map((v) => (v.id === id ? { ...v, ...patch } : v)) })
        sync.updateYouTubeVideo(id, patch)
      },
      deleteYouTubeVideo: (id) => {
        set({ youtubeVideos: get().youtubeVideos.filter((v) => v.id !== id) })
        sync.deleteYouTubeVideo(id)
      },
      connectYouTube: (conn) => {
        set({ youtubeConnection: conn })
        sync.upsertYouTubeConnection(conn, homeWorkspaceId(get))
      },
      disconnectYouTube: () => {
        const workspaceId = homeWorkspaceId(get)
        set({ youtubeConnection: null })
        sync.deleteYouTubeConnection(workspaceId)
      },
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
        merged.forEach((video) => sync.upsertYouTubeVideo(video))
      },

      addMoneyEntry: (e) => {
        const entry: MoneyEntry = { id: uid(), currency: 'USD', date: now().slice(0, 10), ...e }
        set({ moneyEntries: [...get().moneyEntries, entry] })
        sync.addMoneyEntry(entry, homeWorkspaceId(get))
        return entry
      },
      logHydration: () => {
        const log = { id: uid(), loggedAt: now() }
        set({ hydrationLogs: [...get().hydrationLogs, log] })
        sync.addHydrationLog(log, homeWorkspaceId(get))
      },

      addHabit: (name) => {
        const habit: Habit = { id: uid(), workspaceId: personalWorkspaceId(get), name, createdAt: now() }
        set({ habits: [...get().habits, habit] })
        sync.addHabit(habit)
        return habit
      },
      deleteHabit: (id) => {
        set({
          habits: get().habits.filter((h) => h.id !== id),
          habitLogs: get().habitLogs.filter((l) => l.habitId !== id),
        })
        sync.deleteHabit(id)
      },
      toggleHabitLog: (habitId, date) => {
        const existing = get().habitLogs.find((l) => l.habitId === habitId && l.date === date)
        if (existing) {
          set({ habitLogs: get().habitLogs.filter((l) => l.id !== existing.id) })
          sync.deleteHabitLog(existing.id)
        } else {
          const log: HabitLog = { id: uid(), habitId, date }
          set({ habitLogs: [...get().habitLogs, log] })
          sync.addHabitLog(log)
        }
      },
      setMood: (date, mood) => {
        const existing = get().moodEntries.find((m) => m.date === date)
        if (existing) {
          set({ moodEntries: get().moodEntries.map((m) => (m.id === existing.id ? { ...m, mood } : m)) })
          sync.updateMoodEntry(existing.id, { mood })
        } else {
          const entry: MoodEntry = { id: uid(), workspaceId: personalWorkspaceId(get), date, mood }
          set({ moodEntries: [...get().moodEntries, entry] })
          sync.addMoodEntry(entry)
        }
      },
      setAccomplishment: (date, text) => {
        const existing = get().accomplishments.find((a) => a.date === date)
        if (existing) {
          set({ accomplishments: get().accomplishments.map((a) => (a.id === existing.id ? { ...a, text } : a)) })
          sync.updateAccomplishment(existing.id, { text })
        } else {
          const entry: Accomplishment = { id: uid(), workspaceId: personalWorkspaceId(get), date, text }
          set({ accomplishments: [...get().accomplishments, entry] })
          sync.addAccomplishment(entry)
        }
      },

      updateWorkingHours: (patch) => {
        const workingHours = { ...get().workingHours, ...patch }
        set({ workingHours })
        sync.upsertSetting(homeWorkspaceId(get), 'workingHours', workingHours)
      },
      setHydrationSettings: (patch) => {
        const hydrationIntervalMinutes = patch.intervalMinutes ?? get().hydrationIntervalMinutes
        const hydrationEnabled = patch.enabled ?? get().hydrationEnabled
        set({ hydrationIntervalMinutes, hydrationEnabled })
        sync.upsertSetting(homeWorkspaceId(get), 'hydrationSettings', { intervalMinutes: hydrationIntervalMinutes, enabled: hydrationEnabled })
      },
      updateShortcut: (action, key) => {
        const shortcuts = { ...get().shortcuts, [action]: key.toLowerCase() }
        set({ shortcuts })
        sync.upsertSetting(homeWorkspaceId(get), 'shortcuts', shortcuts)
      },
      resetShortcuts: () => {
        const shortcuts = { ...DEFAULT_SHORTCUTS }
        set({ shortcuts })
        sync.upsertSetting(homeWorkspaceId(get), 'shortcuts', shortcuts)
      },
      updateWorkUpdateSettings: (patch) => {
        const workUpdateRecipients = patch.recipients ?? get().workUpdateRecipients
        const workUpdateCc = patch.cc ?? get().workUpdateCc
        set({ workUpdateRecipients, workUpdateCc })
        sync.upsertSetting(homeWorkspaceId(get), 'workUpdate', { recipients: workUpdateRecipients, cc: workUpdateCc })
      },
      setReportsEnabled: (enabled) => {
        set({ reportsEnabled: enabled })
        sync.upsertSetting(homeWorkspaceId(get), 'reportsEnabled', enabled)
      },
      setModuleVisible: (module, visible) => {
        const workspaceId = get().activeWorkspaceId
        const workspaceModules = { ...get().moduleVisibility[workspaceId], [module]: visible }
        const moduleVisibility = { ...get().moduleVisibility, [workspaceId]: workspaceModules }
        set({ moduleVisibility })
        // Stored on the workspace's own settings row (not homeWorkspaceId) — visibility is per-workspace, not global.
        sync.upsertSetting(workspaceId, 'moduleVisibility', workspaceModules)
      },

      resetDemoData: () => set({ ...initialDemoState }),
      hydrateFromSupabase: (data) => set({
        activeWorkspaceId: data.activeWorkspaceId,
        workspaces: data.workspaces,
        projects: data.projects,
        tasks: data.tasks,
        meetings: data.meetings,
        notes: data.notes,
        emailAccounts: data.emailAccounts,
        emails: data.emails,
        youtubeVideos: data.youtubeVideos,
        youtubeConnection: data.youtubeConnection,
        learningResources: data.learningResources,
        moneyEntries: data.moneyEntries,
        hydrationLogs: data.hydrationLogs,
        habits: data.habits,
        habitLogs: data.habitLogs,
        moodEntries: data.moodEntries,
        accomplishments: data.accomplishments,
        workingHours: data.workingHours,
        dashboardLayout: data.dashboardLayout,
        hydrationIntervalMinutes: data.hydrationIntervalMinutes,
        hydrationEnabled: data.hydrationEnabled,
        shortcuts: data.shortcuts,
        workUpdateRecipients: data.workUpdateRecipients,
        workUpdateCc: data.workUpdateCc,
        reportsEnabled: data.reportsEnabled,
        moduleVisibility: data.moduleVisibility,
      }),
    }),
    { name: 'aayama-store-v1' },
  ),
)
