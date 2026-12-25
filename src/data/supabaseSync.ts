// Bridges the Zustand store (src/data/store.ts) to real Supabase tables.
// Every function here is a no-op when Supabase isn't configured or nobody is
// signed in, so demo mode is completely unaffected. Writes are fire-and-forget
// (store actions stay synchronous, same idiom as src/lib/youtubeConnect.ts
// reaching into useAppStore.getState() directly) — client-generated uuids
// (crypto.randomUUID(), already used throughout store.ts) mean there's no
// reconciliation step needed between the optimistic local write and the row
// that lands in Postgres.
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { getCurrentSession, getCurrentUserId } from '@/lib/supabaseAuth'
import { fromRow, toRow } from './mappers'
import {
  DEFAULT_MODULE_VISIBILITY, DEFAULT_PERSONAL_LAYOUT, DEFAULT_PROFESSIONAL_LAYOUT, DEFAULT_SHORTCUTS, defaultWorkingHours,
} from './seed'
import type {
  Accomplishment, EmailAccount, EmailMessage, Habit, HabitLog, HydrationLog, LearningResource, Meeting, MoneyEntry,
  MoodEntry, Note, Project, Task, WorkingHoursConfig, Workspace, WorkspaceType, YouTubeConnection, YouTubeVideo,
} from '@/types'

function active(): boolean {
  return isSupabaseConfigured && !!supabase && !!getCurrentUserId()
}

function logError(action: string, error: unknown) {
  // eslint-disable-next-line no-console
  console.error(`[supabase] ${action} failed`, error)
}

/** Throws a real Error (not a bare PostgrestError) so it renders cleanly in the AuthGate error screen. */
function raise(action: string, error: { message: string } | null): never {
  throw new Error(`${action}: ${error?.message ?? 'unknown error'}`)
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
const PROJECT_KEYS = [
  'id', 'workspaceId', 'name', 'status', 'color', 'description',
  'contactEmails', 'oneDriveFolderId', 'isDefault', 'createdAt',
] as const satisfies (keyof Project)[]

export function addProject(project: Project) {
  if (!active()) return
  void supabase!.from('projects').insert(toRow(project, [...PROJECT_KEYS]))
    .then(({ error }) => error && logError('insert project', error))
}
export function updateProject(id: string, patch: Partial<Project>) {
  if (!active()) return
  void supabase!.from('projects').update(toRow(patch, [...PROJECT_KEYS])).eq('id', id)
    .then(({ error }) => error && logError('update project', error))
}

// ---------------------------------------------------------------------------
// Tasks (noteIds has no DB column — re-derived from notes.task_id on hydrate)
// ---------------------------------------------------------------------------
const TASK_KEYS = [
  'id', 'workspaceId', 'projectId', 'title', 'description', 'status', 'priority',
  'estimatedMinutes', 'deadline', 'scheduledStart', 'scheduledEnd', 'completedAt',
  'unschedulable', 'createdAt',
] as const satisfies (keyof Task)[]

export function addTask(task: Task) {
  if (!active()) return
  void supabase!.from('tasks').insert(toRow(task, [...TASK_KEYS]))
    .then(({ error }) => error && logError('insert task', error))
}
export function updateTask(id: string, patch: Partial<Task>) {
  if (!active()) return
  const row = toRow(patch, [...TASK_KEYS])
  if (Object.keys(row).length === 0) return
  void supabase!.from('tasks').update(row).eq('id', id)
    .then(({ error }) => error && logError('update task', error))
}
export function deleteTask(id: string) {
  if (!active()) return
  void supabase!.from('tasks').delete().eq('id', id)
    .then(({ error }) => error && logError('delete task', error))
}

// ---------------------------------------------------------------------------
// Meetings (start/end <-> start_time/end_time, noteIds not persisted)
// ---------------------------------------------------------------------------
function meetingToRow(m: Partial<Meeting>): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  if (m.id !== undefined) row.id = m.id
  if (m.workspaceId !== undefined) row.workspace_id = m.workspaceId
  if (m.projectId !== undefined) row.project_id = m.projectId
  if (m.title !== undefined) row.title = m.title
  if (m.description !== undefined) row.description = m.description
  if (m.start !== undefined) row.start_time = m.start
  if (m.end !== undefined) row.end_time = m.end
  if (m.location !== undefined) row.location = m.location
  if (m.attendees !== undefined) row.attendees = m.attendees
  if (m.priority !== undefined) row.priority = m.priority
  if (m.createdAt !== undefined) row.created_at = m.createdAt
  return row
}
export function addMeeting(meeting: Meeting) {
  if (!active()) return
  void supabase!.from('meetings').insert(meetingToRow(meeting))
    .then(({ error }) => error && logError('insert meeting', error))
}
export function updateMeeting(id: string, patch: Partial<Meeting>) {
  if (!active()) return
  const row = meetingToRow(patch)
  if (Object.keys(row).length === 0) return
  void supabase!.from('meetings').update(row).eq('id', id)
    .then(({ error }) => error && logError('update meeting', error))
}
export function deleteMeeting(id: string) {
  if (!active()) return
  void supabase!.from('meetings').delete().eq('id', id)
    .then(({ error }) => error && logError('delete meeting', error))
}

// ---------------------------------------------------------------------------
// Notes (color has no DB column — purely decorative, never read back anyway)
// ---------------------------------------------------------------------------
const NOTE_KEYS = [
  'id', 'workspaceId', 'collection', 'title', 'blocks', 'projectId',
  'taskId', 'meetingId', 'videoId', 'resourceId', 'updatedAt', 'createdAt',
] as const satisfies (keyof Note)[]

export function addNote(note: Note) {
  if (!active()) return
  void supabase!.from('notes').insert(toRow(note, [...NOTE_KEYS]))
    .then(({ error }) => error && logError('insert note', error))
}
export function updateNote(id: string, patch: Partial<Note>) {
  if (!active()) return
  const row = toRow(patch, [...NOTE_KEYS])
  if (Object.keys(row).length === 0) return
  void supabase!.from('notes').update(row).eq('id', id)
    .then(({ error }) => error && logError('update note', error))
}
export function deleteNote(id: string) {
  if (!active()) return
  void supabase!.from('notes').delete().eq('id', id)
    .then(({ error }) => error && logError('delete note', error))
}

// ---------------------------------------------------------------------------
// Email accounts + messages — no workspaceId in the TS shape, pinned to the
// "home" (professional) workspace since no page filters mail by workspace.
// ---------------------------------------------------------------------------
const EMAIL_KEYS = [
  'id', 'accountId', 'folder', 'sender', 'recipients', 'cc', 'subject',
  'bodyPreview', 'body', 'isRead', 'hasAttachments', 'projectId', 'receivedAt',
] as const satisfies (keyof EmailMessage)[]

export function addEmail(email: EmailMessage, workspaceId: string) {
  if (!active()) return
  void supabase!.from('emails').insert(toRow(email, [...EMAIL_KEYS], { workspace_id: workspaceId }))
    .then(({ error }) => error && logError('insert email', error))
}
export function updateEmail(id: string, patch: Partial<EmailMessage>) {
  if (!active()) return
  const row = toRow(patch, [...EMAIL_KEYS])
  if (Object.keys(row).length === 0) return
  void supabase!.from('emails').update(row).eq('id', id)
    .then(({ error }) => error && logError('update email', error))
}

// ---------------------------------------------------------------------------
// YouTube videos (workspaceId already present in TS — fully 1:1 with the DB)
// ---------------------------------------------------------------------------
const YOUTUBE_VIDEO_KEYS = [
  'id', 'workspaceId', 'videoId', 'playlistId', 'url', 'title', 'channelTitle',
  'thumbnailUrl', 'durationSeconds', 'progressSeconds', 'status', 'noteId', 'addedAt', 'completedAt',
] as const satisfies (keyof YouTubeVideo)[]

export function upsertYouTubeVideo(video: YouTubeVideo) {
  if (!active()) return
  void supabase!.from('youtube_videos').upsert(toRow(video, [...YOUTUBE_VIDEO_KEYS]), { onConflict: 'id' })
    .then(({ error }) => error && logError('upsert youtube video', error))
}
export function updateYouTubeVideo(id: string, patch: Partial<YouTubeVideo>) {
  if (!active()) return
  const row = toRow(patch, [...YOUTUBE_VIDEO_KEYS])
  if (Object.keys(row).length === 0) return
  void supabase!.from('youtube_videos').update(row).eq('id', id)
    .then(({ error }) => error && logError('update youtube video', error))
}
export function deleteYouTubeVideo(id: string) {
  if (!active()) return
  void supabase!.from('youtube_videos').delete().eq('id', id)
    .then(({ error }) => error && logError('delete youtube video', error))
}

// ---------------------------------------------------------------------------
// YouTube connection — singleton row keyed by workspace_id, no `id`/`connected`
// column (row presence = connected). Pinned to the "home" workspace.
// ---------------------------------------------------------------------------
export function upsertYouTubeConnection(conn: YouTubeConnection, workspaceId: string) {
  if (!active()) return
  void supabase!.from('youtube_connections').upsert({
    workspace_id: workspaceId,
    channel_title: conn.channelTitle,
    playlist_id: conn.playlistId,
    last_synced_at: conn.lastSyncedAt,
  }, { onConflict: 'workspace_id' })
    .then(({ error }) => error && logError('upsert youtube connection', error))
}
export function deleteYouTubeConnection(workspaceId: string) {
  if (!active()) return
  void supabase!.from('youtube_connections').delete().eq('workspace_id', workspaceId)
    .then(({ error }) => error && logError('delete youtube connection', error))
}

// ---------------------------------------------------------------------------
// Money entries, hydration logs — no workspaceId in the TS shape, pinned to
// the "home" workspace. (Learning resources have no store action that
// creates them — "Connect Google Drive" is simulated in the UI — so there's
// no corresponding sync write here.)
// ---------------------------------------------------------------------------
const MONEY_ENTRY_KEYS = [
  'id', 'type', 'category', 'amount', 'currency', 'description', 'date', 'receiptUrl', 'claimStatus',
] as const satisfies (keyof MoneyEntry)[]
const HYDRATION_LOG_KEYS = ['id', 'loggedAt'] as const satisfies (keyof HydrationLog)[]

export function addMoneyEntry(entry: MoneyEntry, workspaceId: string) {
  if (!active()) return
  void supabase!.from('money_entries').insert(toRow(entry, [...MONEY_ENTRY_KEYS], { workspace_id: workspaceId }))
    .then(({ error }) => error && logError('insert money entry', error))
}
export function addHydrationLog(log: HydrationLog, workspaceId: string) {
  if (!active()) return
  void supabase!.from('hydration_logs').insert(toRow(log, [...HYDRATION_LOG_KEYS], { workspace_id: workspaceId }))
    .then(({ error }) => error && logError('insert hydration log', error))
}

// ---------------------------------------------------------------------------
// Habits, habit logs, mood entries, accomplishments — pinned to the personal
// workspace (see personalWorkspaceId in store.ts).
// ---------------------------------------------------------------------------
const HABIT_KEYS = ['id', 'workspaceId', 'name', 'createdAt'] as const satisfies (keyof Habit)[]
const HABIT_LOG_KEYS = ['id', 'habitId', 'date'] as const satisfies (keyof HabitLog)[]
const MOOD_ENTRY_KEYS = ['id', 'workspaceId', 'date', 'mood'] as const satisfies (keyof MoodEntry)[]
const ACCOMPLISHMENT_KEYS = ['id', 'workspaceId', 'date', 'text'] as const satisfies (keyof Accomplishment)[]

export function addHabit(habit: Habit) {
  if (!active()) return
  void supabase!.from('habits').insert(toRow(habit, [...HABIT_KEYS]))
    .then(({ error }) => error && logError('insert habit', error))
}
export function deleteHabit(id: string) {
  if (!active()) return
  void supabase!.from('habits').delete().eq('id', id)
    .then(({ error }) => error && logError('delete habit', error))
}
export function addHabitLog(log: HabitLog) {
  if (!active()) return
  void supabase!.from('habit_logs').insert(toRow(log, [...HABIT_LOG_KEYS]))
    .then(({ error }) => error && logError('insert habit log', error))
}
export function deleteHabitLog(id: string) {
  if (!active()) return
  void supabase!.from('habit_logs').delete().eq('id', id)
    .then(({ error }) => error && logError('delete habit log', error))
}
export function addMoodEntry(entry: MoodEntry) {
  if (!active()) return
  void supabase!.from('mood_entries').insert(toRow(entry, [...MOOD_ENTRY_KEYS]))
    .then(({ error }) => error && logError('insert mood entry', error))
}
export function updateMoodEntry(id: string, patch: Partial<MoodEntry>) {
  if (!active()) return
  void supabase!.from('mood_entries').update(toRow(patch, [...MOOD_ENTRY_KEYS])).eq('id', id)
    .then(({ error }) => error && logError('update mood entry', error))
}
export function addAccomplishment(entry: Accomplishment) {
  if (!active()) return
  void supabase!.from('accomplishments').insert(toRow(entry, [...ACCOMPLISHMENT_KEYS]))
    .then(({ error }) => error && logError('insert accomplishment', error))
}
export function updateAccomplishment(id: string, patch: Partial<Accomplishment>) {
  if (!active()) return
  void supabase!.from('accomplishments').update(toRow(patch, [...ACCOMPLISHMENT_KEYS])).eq('id', id)
    .then(({ error }) => error && logError('update accomplishment', error))
}

// ---------------------------------------------------------------------------
// Settings — generic (workspace_id, key) -> jsonb value table, pinned to the
// "home" workspace. One row per top-level preference field in AppState.
// ---------------------------------------------------------------------------
export function upsertSetting(workspaceId: string, key: string, value: unknown) {
  if (!active()) return
  void supabase!.from('settings').upsert({ workspace_id: workspaceId, key, value }, { onConflict: 'workspace_id,key' })
    .then(({ error }) => error && logError(`upsert setting "${key}"`, error))
}

// ---------------------------------------------------------------------------
// Hydration: load everything for the signed-in user, bootstrapping a brand
// new account's default workspaces/projects/settings on first login.
// ---------------------------------------------------------------------------
export interface HydratedData {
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
  /** workspaceId -> moduleKey -> visible */
  moduleVisibility: Record<string, Record<string, boolean>>
}

// Global (account-wide) settings, stored as one row each under the professional workspace.
const DEFAULT_SETTINGS: Record<string, unknown> = {
  workingHours: defaultWorkingHours,
  dashboardLayout: { professional: DEFAULT_PROFESSIONAL_LAYOUT, personal: DEFAULT_PERSONAL_LAYOUT },
  hydrationSettings: { intervalMinutes: 15, enabled: true },
  shortcuts: DEFAULT_SHORTCUTS,
  workUpdate: { recipients: '', cc: '' },
  reportsEnabled: true,
}

/**
 * Creates a brand-new account's workspaces, settings, and starter rows, from
 * the choices made in the onboarding wizard (src/components/auth/OnboardingWizard.tsx) —
 * which workspace names to use and which modules should start visible.
 */
export async function completeOnboarding(
  userId: string,
  options: { names: Record<WorkspaceType, string>; moduleVisibility: Record<string, boolean> },
): Promise<Workspace[]> {
  const toCreate: WorkspaceType[] = ['professional', 'personal', 'learning']
  const { data: wsRows, error: wsError } = await supabase!
    .from('workspaces')
    .insert(toCreate.map((type) => ({ owner_id: userId, name: options.names[type], type })))
    .select('*')
  if (wsError || !wsRows) raise('create default workspaces', wsError)
  const workspaces = wsRows.map((r) => fromRow<Workspace>(r) as Workspace)
  const professional = workspaces.find((w) => w.type === 'professional')!
  const personal = workspaces.find((w) => w.type === 'personal')!

  const { error: projError } = await supabase!.from('projects').insert([
    { workspace_id: professional.id, name: 'General', status: 'active', color: 'project-1', contact_emails: [], is_default: true },
    { workspace_id: personal.id, name: 'Personal', status: 'active', color: 'project-4', contact_emails: [], is_default: true },
  ])
  if (projError) raise('create default projects', projError)

  // addEmail() picks emailAccounts[0] as the sender account, so every user
  // needs at least one row here or their first composed email has nowhere
  // (no valid account_id) to attach to.
  const { error: emailAccountError } = await supabase!.from('email_accounts').insert({
    workspace_id: professional.id, provider: 'gmail',
    email_address: getCurrentSession()?.user.email ?? '', connected: false,
  })
  if (emailAccountError) raise('create default email account', emailAccountError)

  const { error: settingsError } = await supabase!.from('settings').insert([
    ...Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ workspace_id: professional.id, key, value })),
    // One independent moduleVisibility row per workspace, not just the professional one — all
    // three start with the same choices from the wizard; each can be toggled separately later.
    ...workspaces.map((w) => ({ workspace_id: w.id, key: 'moduleVisibility', value: options.moduleVisibility })),
  ])
  if (settingsError) raise('create default settings', settingsError)

  return workspaces
}

export async function loadAllForUser(): Promise<HydratedData | { needsOnboarding: true }> {
  const userId = getCurrentUserId()
  if (!supabase || !userId) throw new Error('No signed-in Supabase session.')

  const { data: workspaceRows, error: workspaceError } = await supabase.from('workspaces').select('*')
  if (workspaceError) raise('load workspaces', workspaceError)
  const workspaces = (workspaceRows ?? []).map((r) => fromRow<Workspace>(r) as Workspace)
  if (workspaces.length === 0) {
    return { needsOnboarding: true }
  }
  const professional = workspaces.find((w) => w.type === 'professional') ?? workspaces[0]
  const homeWorkspaceId = professional.id

  const tableNames = [
    'projects', 'tasks', 'meetings', 'notes', 'emails',
    'youtube_videos', 'youtube_connections', 'learning_resources', 'money_entries', 'hydration_logs',
    'habits', 'habit_logs', 'mood_entries', 'accomplishments', 'settings',
  ] as const
  // email_accounts.credentials is write-only from the client (see
  // 0004_email_credentials_column_security.sql) — select('*') would error, and
  // a dynamic per-table select string doesn't type-check against the shared
  // union of table names above, so this table is fetched on its own.
  const [emailAccountsResult, ...results] = await Promise.all([
    supabase.from('email_accounts').select('id, workspace_id, provider, email_address, connected, created_at'),
    ...tableNames.map((t) => supabase!.from(t).select('*')),
  ])
  if (emailAccountsResult.error) logError('load email_accounts', emailAccountsResult.error)
  const emailAccountRows = emailAccountsResult.data
  results.forEach((r, i) => r.error && logError(`load ${tableNames[i]}`, r.error))
  const [
    { data: projectRows }, { data: taskRows }, { data: meetingRows }, { data: noteRows },
    { data: emailRows }, { data: videoRows }, { data: connectionRows },
    { data: resourceRows }, { data: moneyRows }, { data: hydrationRows },
    { data: habitRows }, { data: habitLogRows }, { data: moodRows }, { data: accomplishmentRows },
    { data: settingsRows },
  ] = results

  const projects = (projectRows ?? []).map((r) => ({ completionPct: 0, ...fromRow<Project>(r) }) as Project)
  const tasks = (taskRows ?? []).map((r) => ({ noteIds: [] as string[], ...fromRow<Task>(r) }) as Task)
  const meetings = (meetingRows ?? []).map((r) => ({
    id: r.id as string,
    workspaceId: r.workspace_id as string,
    projectId: r.project_id as string | undefined,
    title: r.title as string,
    description: r.description as string | undefined,
    start: r.start_time as string,
    end: r.end_time as string,
    location: r.location as string | undefined,
    attendees: (r.attendees as string[]) ?? [],
    noteIds: [] as string[],
    priority: r.priority as Meeting['priority'],
    createdAt: r.created_at as string,
  } satisfies Meeting))
  const notes = (noteRows ?? []).map((r) => fromRow<Note>(r) as Note)

  // noteIds is derived from the notes side (task_id/meeting_id), not stored on tasks/meetings.
  for (const note of notes) {
    if (note.taskId) {
      const task = tasks.find((t) => t.id === note.taskId)
      if (task) task.noteIds.push(note.id)
    }
    if (note.meetingId) {
      const meeting = meetings.find((m) => m.id === note.meetingId)
      if (meeting) meeting.noteIds.push(note.id)
    }
  }

  const emailAccounts = (emailAccountRows ?? []).map((r) => fromRow<EmailAccount>(r) as EmailAccount)
  const emails = (emailRows ?? []).map((r) => fromRow<EmailMessage>(r) as EmailMessage)
  const youtubeVideos = (videoRows ?? []).map((r) => fromRow<YouTubeVideo>(r) as YouTubeVideo)
  const connectionRow = (connectionRows ?? []).find((r) => r.workspace_id === homeWorkspaceId)
  const youtubeConnection: YouTubeConnection | null = connectionRow ? {
    connected: true,
    channelTitle: connectionRow.channel_title as string | undefined,
    playlistId: connectionRow.playlist_id as string | undefined,
    lastSyncedAt: connectionRow.last_synced_at as string | undefined,
  } : null
  const learningResources = (resourceRows ?? []).map((r) => fromRow<LearningResource>(r) as LearningResource)
  const moneyEntries = (moneyRows ?? []).map((r) => fromRow<MoneyEntry>(r) as MoneyEntry)
  const hydrationLogs = (hydrationRows ?? []).map((r) => fromRow<HydrationLog>(r) as HydrationLog)
  const habits = (habitRows ?? []).map((r) => fromRow<Habit>(r) as Habit)
  const habitLogs = (habitLogRows ?? []).map((r) => fromRow<HabitLog>(r) as HabitLog)
  const moodEntries = (moodRows ?? []).map((r) => fromRow<MoodEntry>(r) as MoodEntry)
  const accomplishments = (accomplishmentRows ?? []).map((r) => fromRow<Accomplishment>(r) as Accomplishment)

  // moduleVisibility has one row per workspace (same key, different workspace_id), unlike
  // every other setting below which is a single account-wide row under the professional workspace.
  const globalSettingsRows = (settingsRows ?? []).filter((r) => r.key !== 'moduleVisibility')
  const settingsByKey = new Map(globalSettingsRows.map((r) => [r.key as string, r.value as unknown]))
  const setting = <T>(key: string): T => (settingsByKey.get(key) ?? DEFAULT_SETTINGS[key]) as T

  const moduleVisibility: Record<string, Record<string, boolean>> = {}
  for (const w of workspaces) {
    const row = (settingsRows ?? []).find((r) => r.key === 'moduleVisibility' && r.workspace_id === w.id)
    moduleVisibility[w.id] = (row?.value as Record<string, boolean> | undefined) ?? { ...DEFAULT_MODULE_VISIBILITY }
  }

  return {
    activeWorkspaceId: professional.id,
    workspaces, projects, tasks, meetings, notes, emailAccounts, emails,
    youtubeVideos, youtubeConnection, learningResources, moneyEntries, hydrationLogs,
    habits, habitLogs, moodEntries, accomplishments,
    workingHours: setting<WorkingHoursConfig>('workingHours'),
    dashboardLayout: setting('dashboardLayout'),
    hydrationIntervalMinutes: setting<{ intervalMinutes: number }>('hydrationSettings').intervalMinutes,
    hydrationEnabled: setting<{ enabled: boolean }>('hydrationSettings').enabled,
    shortcuts: setting('shortcuts'),
    workUpdateRecipients: setting<{ recipients: string }>('workUpdate').recipients,
    workUpdateCc: setting<{ cc: string }>('workUpdate').cc,
    reportsEnabled: setting('reportsEnabled'),
    moduleVisibility,
  }
}
