// Core domain types shared across every module.
// Single source of truth for each entity shape — all modules read/write
// through these types so records never diverge between views.

export type WorkspaceType = 'professional' | 'personal' | 'learning'

export interface Workspace {
  id: string
  name: string
  type: WorkspaceType
}

/** Auto-assigned pastel colour token (never user-chosen). */
export type ProjectColor =
  | 'project-1'
  | 'project-2'
  | 'project-3'
  | 'project-4'
  | 'project-5'
  | 'project-6'
  | 'project-7'
  | 'project-8'

export const PROJECT_COLORS: ProjectColor[] = [
  'project-1', 'project-2', 'project-3', 'project-4',
  'project-5', 'project-6', 'project-7', 'project-8',
]

export interface Project {
  id: string
  workspaceId: string
  name: string
  status: 'active' | 'on_hold' | 'completed' | 'archived'
  color: ProjectColor
  description?: string
  completionPct: number
  nextDeadline?: string // ISO date
  contactEmails: string[]
  oneDriveFolderId?: string
  isDefault?: boolean // the built-in "Personal / General" project
  createdAt: string
}

export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Task {
  id: string
  workspaceId: string
  projectId: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  estimatedMinutes?: number
  deadline?: string // ISO datetime
  scheduledStart?: string // ISO datetime, once allocated into the calendar
  scheduledEnd?: string
  completedAt?: string
  noteIds: string[]
  /** true when duration could not be fit into available working hours */
  unschedulable?: boolean
  createdAt: string
}

export interface Meeting {
  id: string
  workspaceId: string
  projectId?: string
  title: string
  description?: string
  start: string // ISO datetime
  end: string // ISO datetime
  location?: string
  attendees: string[]
  noteIds: string[]
  priority?: TaskPriority
  createdAt: string
}

export type NoteCollection =
  | 'project_notes'
  | 'meeting_notes'
  | 'personal_notes'
  | 'youtube_learning'
  | 'book_learning'

export interface NoteBlock {
  id: string
  type: 'paragraph' | 'heading' | 'bulleted_list' | 'numbered_list' | 'checklist' | 'code' | 'image' | 'table'
  content: string
  checked?: boolean
  level?: 1 | 2 | 3
}

export interface Note {
  id: string
  workspaceId: string
  collection: NoteCollection
  title: string
  blocks: NoteBlock[]
  projectId?: string
  taskId?: string
  meetingId?: string
  videoId?: string
  resourceId?: string
  color?: ProjectColor
  updatedAt: string
  createdAt: string
}

export type EmailFolder = 'inbox' | 'sent' | 'drafts'

export interface EmailAccount {
  id: string
  provider: 'gmail' | 'imap'
  emailAddress: string
  connected: boolean
}

export interface EmailMessage {
  id: string
  accountId: string
  folder: EmailFolder
  sender: string
  recipients: string[]
  cc?: string[]
  subject: string
  bodyPreview: string
  body: string
  isRead: boolean
  hasAttachments: boolean
  projectId?: string
  receivedAt: string
}

export interface YouTubeVideo {
  id: string
  workspaceId: string
  /** The raw YouTube video ID (e.g. "dQw4w9WgXcQ"), used for embedding/API calls. */
  videoId: string
  playlistId?: string
  url: string
  title: string
  channelTitle?: string
  thumbnailUrl?: string
  durationSeconds?: number
  progressSeconds?: number
  status: 'unwatched' | 'in_progress' | 'watched'
  noteId?: string
  addedAt: string
  completedAt?: string
}

export interface YouTubeConnection {
  connected: boolean
  channelTitle?: string
  playlistId?: string
  lastSyncedAt?: string
}

export interface LearningResource {
  id: string
  title: string
  driveFileId?: string
  lastPosition?: number
  noteId?: string
  status: 'unread' | 'in_progress' | 'completed'
  addedAt: string
}

export type MoneyEntryType = 'income' | 'expense' | 'reimbursement'

export interface MoneyEntry {
  id: string
  type: MoneyEntryType
  category: string
  amount: number
  currency: string
  description?: string
  date: string
  receiptUrl?: string
  claimStatus?: 'pending' | 'submitted' | 'approved' | 'rejected' | 'reimbursed'
}

export interface HydrationLog {
  id: string
  loggedAt: string
}

export interface WorkingHoursConfig {
  workingDays: number[] // 0 = Sunday .. 6 = Saturday
  startTime: string // "09:00"
  endTime: string // "18:00"
  breaks: { start: string; end: string }[]
  timezone: string
}

export interface Habit {
  id: string
  workspaceId: string
  name: string
  createdAt: string
}

/** One row per day a habit was completed; absence of a row means "not done." */
export interface HabitLog {
  id: string
  habitId: string
  date: string // YYYY-MM-DD
}

export type Mood = 1 | 2 | 3 | 4 | 5

/** At most one per calendar day. */
export interface MoodEntry {
  id: string
  workspaceId: string
  date: string // YYYY-MM-DD
  mood: Mood
}

/** At most one per calendar day — "the one thing you got done today." */
export interface Accomplishment {
  id: string
  workspaceId: string
  date: string // YYYY-MM-DD
  text: string
}
