-- Aayama V1 — initial schema
-- Single source of truth per entity. Row Level Security isolates data per
-- workspace owner (auth.uid()). Run via the Supabase SQL editor or CLI:
--   supabase db push

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Workspaces
-- ---------------------------------------------------------------------------
create table workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('professional', 'personal', 'learning')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
create table projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active', 'on_hold', 'completed', 'archived')),
  color text not null, -- one of project-1..project-8, auto-assigned round robin
  description text,
  contact_emails text[] not null default '{}',
  onedrive_folder_id text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  estimated_minutes integer,
  deadline timestamptz,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  completed_at timestamptz,
  unschedulable boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Meetings
-- ---------------------------------------------------------------------------
create table meetings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  title text not null,
  description text,
  start_time timestamptz not null,
  end_time timestamptz not null,
  location text,
  attendees text[] not null default '{}',
  priority text check (priority in ('low', 'medium', 'high', 'urgent')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notes (block-based)
-- ---------------------------------------------------------------------------
create table notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  collection text not null check (collection in
    ('project_notes', 'meeting_notes', 'personal_notes', 'youtube_learning', 'book_learning')),
  title text not null default 'Untitled',
  blocks jsonb not null default '[]',
  project_id uuid references projects(id) on delete set null,
  task_id uuid references tasks(id) on delete set null,
  meeting_id uuid references meetings(id) on delete set null,
  video_id uuid,
  resource_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Email accounts + messages (cached from Gmail OAuth / IMAP sync)
-- ---------------------------------------------------------------------------
create table email_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  provider text not null check (provider in ('gmail', 'imap')),
  email_address text not null,
  credentials jsonb, -- encrypted token/IMAP secrets, server-side only access
  connected boolean not null default false,
  created_at timestamptz not null default now()
);

create table emails (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  account_id uuid not null references email_accounts(id) on delete cascade,
  folder text not null check (folder in ('inbox', 'sent', 'drafts')),
  sender text not null,
  recipients text[] not null default '{}',
  cc text[] not null default '{}',
  subject text,
  body_preview text,
  body text,
  is_read boolean not null default false,
  has_attachments boolean not null default false,
  project_id uuid references projects(id) on delete set null,
  received_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Learning: YouTube + documents
-- ---------------------------------------------------------------------------
create table youtube_videos (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  video_id text not null, -- the raw YouTube video ID, for embedding/API calls
  playlist_id text, -- the synced YouTube playlist this video came from, if any
  url text not null,
  title text,
  channel_title text,
  thumbnail_url text,
  duration_seconds integer,
  progress_seconds integer,
  status text not null default 'unwatched' check (status in ('unwatched', 'in_progress', 'watched')),
  note_id uuid references notes(id) on delete set null,
  added_at timestamptz not null default now(),
  completed_at timestamptz
);

-- One connected Google account (and its synced "AAYAMA" playlist) per workspace.
-- Access/refresh tokens are never stored here — the YouTube integration authenticates
-- client-side via Google Identity Services, so no server-side credential table is needed.
create table youtube_connections (
  workspace_id uuid primary key references workspaces(id) on delete cascade,
  channel_title text,
  playlist_id text,
  last_synced_at timestamptz
);

create table learning_resources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  drive_file_id text,
  last_position numeric,
  note_id uuid references notes(id) on delete set null,
  status text not null default 'unread' check (status in ('unread', 'in_progress', 'completed')),
  added_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------
create table money_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'reimbursement')),
  category text not null,
  amount numeric not null,
  currency text not null default 'USD',
  description text,
  date date not null default current_date,
  receipt_url text,
  claim_status text check (claim_status in ('pending', 'submitted', 'approved', 'rejected', 'reimbursed'))
);

-- ---------------------------------------------------------------------------
-- Hydration
-- ---------------------------------------------------------------------------
create table hydration_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  logged_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Settings (key/value per workspace: working hours, shortcuts, API keys refs, etc.)
-- ---------------------------------------------------------------------------
create table settings (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}',
  primary key (workspace_id, key)
);

-- ---------------------------------------------------------------------------
-- Row Level Security — every table scoped to the owning user's workspaces
-- ---------------------------------------------------------------------------
alter table workspaces enable row level security;
alter table projects enable row level security;
alter table tasks enable row level security;
alter table meetings enable row level security;
alter table notes enable row level security;
alter table email_accounts enable row level security;
alter table emails enable row level security;
alter table youtube_videos enable row level security;
alter table youtube_connections enable row level security;
alter table learning_resources enable row level security;
alter table money_entries enable row level security;
alter table hydration_logs enable row level security;
alter table settings enable row level security;

create policy "owns workspace" on workspaces for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "owns via workspace" on projects for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on tasks for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on meetings for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on notes for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on email_accounts for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on emails for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on youtube_videos for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on youtube_connections for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on learning_resources for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on money_entries for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on hydration_logs for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on settings for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));
