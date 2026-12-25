// Demo-mode seed data. Loaded once when no Supabase project is connected
// (see src/lib/supabase.ts) so the app is fully interactive out of the box.
import { addDays, setHours, setMinutes, startOfWeek } from 'date-fns'
import type {
  Accomplishment, EmailAccount, EmailMessage, Habit, HabitLog, HydrationLog, LearningResource, Meeting,
  MoneyEntry, MoodEntry, Note, Project, Task, WorkingHoursConfig, Workspace, YouTubeVideo,
} from '@/types'

const iso = (d: Date) => d.toISOString()
const dateOnly = (d: Date) => iso(d).slice(0, 10)
const today = new Date()
const weekStart = startOfWeek(today, { weekStartsOn: 1 })
const at = (dayOffset: number, hour: number, minute = 0) =>
  iso(setMinutes(setHours(addDays(weekStart, dayOffset), hour), minute))

export const seedWorkspaces: Workspace[] = [
  { id: 'ws-professional', name: 'Professional', type: 'professional' },
  { id: 'ws-personal', name: 'Personal', type: 'personal' },
  { id: 'ws-learning', name: 'Learning', type: 'learning' },
]

export const seedProjects: Project[] = [
  {
    id: 'proj-general', workspaceId: 'ws-professional', name: 'General',
    status: 'active', color: 'project-1', completionPct: 0,
    contactEmails: [], isDefault: true, createdAt: iso(today),
  },
  {
    id: 'proj-aayama', workspaceId: 'ws-professional', name: 'Aayama Platform',
    status: 'active', color: 'project-2', description: 'Unified productivity workspace build-out.',
    completionPct: 42, nextDeadline: at(4, 18), contactEmails: ['build@aayama.app'],
    createdAt: iso(today),
  },
  {
    id: 'proj-cfo', workspaceId: 'ws-professional', name: 'CFO Overseas — Monthly Close',
    status: 'active', color: 'project-3', description: 'Monthly financial close and reporting cycle.',
    completionPct: 68, nextDeadline: at(6, 17), contactEmails: ['finance@cfoverseglobal.com'],
    createdAt: iso(today),
  },
  {
    id: 'proj-personal', workspaceId: 'ws-personal', name: 'Personal',
    status: 'active', color: 'project-4', completionPct: 0,
    contactEmails: [], isDefault: true, createdAt: iso(today),
  },
]

export const seedTasks: Task[] = [
  {
    id: 'task-1', workspaceId: 'ws-professional', projectId: 'proj-aayama',
    title: 'Review calendar module wireframes', status: 'todo', priority: 'high',
    estimatedMinutes: 45, deadline: at(0, 17), scheduledStart: at(0, 10), scheduledEnd: at(0, 10, 45),
    noteIds: [], createdAt: iso(today),
  },
  {
    id: 'task-2', workspaceId: 'ws-professional', projectId: 'proj-cfo',
    title: 'Reconcile Q4 intercompany balances', status: 'in_progress', priority: 'urgent',
    estimatedMinutes: 90, deadline: at(0, 18), scheduledStart: at(0, 14), scheduledEnd: at(0, 15, 30),
    noteIds: [], createdAt: iso(today),
  },
  {
    id: 'task-3', workspaceId: 'ws-professional', projectId: 'proj-general',
    title: 'Clear inbox backlog', status: 'todo', priority: 'low',
    estimatedMinutes: 20, noteIds: [], createdAt: iso(today),
  },
  {
    id: 'task-4', workspaceId: 'ws-professional', projectId: 'proj-aayama',
    title: 'Draft OneDrive integration spec', status: 'done', priority: 'medium',
    estimatedMinutes: 60, completedAt: at(-1, 16), scheduledStart: at(-1, 14), scheduledEnd: at(-1, 15),
    noteIds: [], createdAt: iso(addDays(today, -1)),
  },
  {
    id: 'task-5', workspaceId: 'ws-personal', projectId: 'proj-personal',
    title: 'Book annual health check-up', status: 'todo', priority: 'medium',
    deadline: at(3, 18), noteIds: [], createdAt: iso(today),
  },
]

export const seedMeetings: Meeting[] = [
  {
    id: 'meet-1', workspaceId: 'ws-professional', projectId: 'proj-aayama',
    title: 'Dashboard design review', start: at(0, 11), end: at(0, 11, 30),
    attendees: ['bmmadhuchandra@cfoverseglobal.com'], noteIds: [], createdAt: iso(today),
  },
  {
    id: 'meet-2', workspaceId: 'ws-professional', projectId: 'proj-cfo',
    title: 'Monthly close status sync', start: at(1, 15), end: at(1, 16),
    attendees: ['finance@cfoverseglobal.com'], noteIds: [], createdAt: iso(today),
  },
  {
    id: 'meet-3', workspaceId: 'ws-professional', projectId: 'proj-aayama',
    title: 'Mails module walkthrough', start: at(2, 9, 30), end: at(2, 10),
    attendees: [], noteIds: [], createdAt: iso(today),
  },
]

export const seedNotes: Note[] = [
  {
    id: 'note-1', workspaceId: 'ws-professional', collection: 'meeting_notes',
    title: 'Dashboard design review', meetingId: 'meet-1', projectId: 'proj-aayama', color: 'project-2',
    blocks: [
      { id: 'b1', type: 'heading', content: 'Agenda', level: 2 },
      { id: 'b2', type: 'bulleted_list', content: 'Confirm four-section dashboard layout' },
      { id: 'b3', type: 'bulleted_list', content: 'Decide widget resize/move interaction' },
      { id: 'b4', type: 'heading', content: 'Decisions', level: 2 },
      { id: 'b5', type: 'paragraph', content: 'Keep weekly overview compact; expand via full-screen planner.' },
    ],
    updatedAt: iso(today), createdAt: iso(today),
  },
  {
    id: 'note-2', workspaceId: 'ws-personal', collection: 'personal_notes',
    title: 'Ideas for weekend', blocks: [
      { id: 'b1', type: 'paragraph', content: 'Plan a short trip; review budget in Money module first.' },
    ],
    updatedAt: iso(today), createdAt: iso(today),
  },
]

export const seedEmailAccounts: EmailAccount[] = [
  { id: 'acct-1', provider: 'gmail', emailAddress: 'bmmadhuchandra@cfoverseglobal.com', connected: false },
]

export const seedEmails: EmailMessage[] = [
  {
    id: 'email-1', accountId: 'acct-1', folder: 'inbox',
    sender: 'finance@cfoverseglobal.com', recipients: ['bmmadhuchandra@cfoverseglobal.com'],
    subject: 'Q4 intercompany balances — need sign-off', bodyPreview: 'Hi, could you review the attached reconciliation before Friday\'s close…',
    body: 'Hi,\n\nCould you review the attached reconciliation before Friday\'s close? Flagging two variances over threshold.\n\nThanks,\nFinance Team',
    isRead: false, hasAttachments: true, projectId: 'proj-cfo', receivedAt: at(0, 8, 15),
  },
  {
    id: 'email-2', accountId: 'acct-1', folder: 'inbox',
    sender: 'build@aayama.app', recipients: ['bmmadhuchandra@cfoverseglobal.com'],
    subject: 'Weekly build notes', bodyPreview: 'Calendar module is now interactive end to end…',
    body: 'Calendar module is now interactive end to end. Notes module next.',
    isRead: true, hasAttachments: false, projectId: 'proj-aayama', receivedAt: at(-1, 17, 40),
  },
  {
    id: 'email-3', accountId: 'acct-1', folder: 'sent',
    sender: 'bmmadhuchandra@cfoverseglobal.com', recipients: ['finance@cfoverseglobal.com'],
    subject: 'Re: Close checklist', bodyPreview: 'Confirmed, will have it reviewed by EOD…',
    body: 'Confirmed, will have it reviewed by EOD.',
    isRead: true, hasAttachments: false, projectId: 'proj-cfo', receivedAt: at(-2, 12, 0),
  },
  {
    id: 'email-4', accountId: 'acct-1', folder: 'drafts',
    sender: 'bmmadhuchandra@cfoverseglobal.com', recipients: [],
    subject: 'Minutes — Dashboard design review', bodyPreview: 'Agenda, discussion summary and action items from today\'s review…',
    body: 'Agenda, discussion summary and action items from today\'s review.',
    isRead: true, hasAttachments: false, projectId: 'proj-aayama', receivedAt: at(0, 11, 35),
  },
]

export const seedYouTubeVideos: YouTubeVideo[] = [
  {
    id: 'yt-1', workspaceId: 'ws-personal', videoId: 'dQw4w9WgXcQ', url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'System design fundamentals', channelTitle: 'Demo Channel', durationSeconds: 1823, progressSeconds: 410,
    status: 'in_progress', addedAt: iso(today),
  },
  {
    id: 'yt-2', workspaceId: 'ws-personal', videoId: 'M7lc1UVf-VE', url: 'https://youtube.com/watch?v=M7lc1UVf-VE',
    title: 'Postgres indexing deep dive', channelTitle: 'Demo Channel', durationSeconds: 2640,
    status: 'unwatched', addedAt: iso(today),
  },
]

export const seedLearningResources: LearningResource[] = [
  { id: 'res-1', title: 'Thinking in Systems.pdf', status: 'in_progress', lastPosition: 0.34, addedAt: iso(today) },
]

export const seedMoneyEntries: MoneyEntry[] = [
  { id: 'money-1', type: 'income', category: 'Salary', amount: 4200, currency: 'USD', date: iso(addDays(today, -5)).slice(0, 10) },
  { id: 'money-2', type: 'expense', category: 'Software', amount: 49, currency: 'USD', description: 'Supabase Pro', date: iso(addDays(today, -2)).slice(0, 10) },
  { id: 'money-3', type: 'reimbursement', category: 'Travel', amount: 120, currency: 'USD', description: 'Client visit taxi', claimStatus: 'pending', date: iso(addDays(today, -1)).slice(0, 10) },
]

export const seedHydrationLogs: HydrationLog[] = []

export const seedHabits: Habit[] = [
  { id: 'habit-1', workspaceId: 'ws-personal', name: 'Read 20 minutes', createdAt: iso(addDays(today, -6)) },
  { id: 'habit-2', workspaceId: 'ws-personal', name: 'Exercise', createdAt: iso(addDays(today, -6)) },
]

export const seedHabitLogs: HabitLog[] = [
  { id: 'hlog-1', habitId: 'habit-1', date: dateOnly(addDays(today, -1)) },
  { id: 'hlog-2', habitId: 'habit-1', date: dateOnly(addDays(today, -2)) },
  { id: 'hlog-3', habitId: 'habit-1', date: dateOnly(addDays(today, -3)) },
  { id: 'hlog-4', habitId: 'habit-2', date: dateOnly(addDays(today, -1)) },
]

export const seedMoodEntries: MoodEntry[] = [
  { id: 'mood-1', workspaceId: 'ws-personal', date: dateOnly(addDays(today, -1)), mood: 4 },
]

export const seedAccomplishments: Accomplishment[] = [
  { id: 'acc-1', workspaceId: 'ws-personal', date: dateOnly(addDays(today, -1)), text: 'Shipped the calendar module end to end.' },
]

export const defaultWorkingHours: WorkingHoursConfig = {
  workingDays: [1, 2, 3, 4, 5],
  startTime: '09:00',
  endTime: '18:00',
  breaks: [{ start: '13:00', end: '14:00' }],
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
}

// Pure config constants (no Zustand dependency) so src/data/supabaseSync.ts
// can import them without creating a store.ts <-> supabaseSync.ts cycle.
export const DEFAULT_PROFESSIONAL_LAYOUT = ['todo', 'calendar', 'inbox', 'weekly']
export const DEFAULT_PERSONAL_LAYOUT = ['todo', 'calendar', 'youtube', 'hydration']

export const DEFAULT_SHORTCUTS: Record<string, string> = {
  newTask: 't', newMeeting: 'm', openInbox: 'i', composeEmail: 'c', globalSearch: 's',
}

export const SHORTCUT_LABELS: Record<string, string> = {
  newTask: 'New task', newMeeting: 'New meeting', openInbox: 'Open inbox',
  composeEmail: 'Compose email', globalSearch: 'Global search',
}

/** Starting module set for a newly created workspace — independently editable per workspace afterward. */
export const DEFAULT_MODULE_VISIBILITY: Record<string, boolean> = {
  calendar: true, planner: true, projects: true, mails: true, notes: true, learning: true, money: true, habits: true,
}
