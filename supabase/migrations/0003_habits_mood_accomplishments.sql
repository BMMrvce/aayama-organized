-- Personal dashboard: habit tracker, mood tracker, "1 accomplishment a day".
-- Same RLS pattern as 0001_init.sql (workspace_id -> owns via workspace),
-- plus the table-level GRANTs that 0001/0002 established are required
-- separately from RLS (see 0002_grants.sql for why).

create table habits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- One row per day a habit was completed; absence of a row means "not done."
create table habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references habits(id) on delete cascade,
  date date not null,
  unique (habit_id, date)
);

-- At most one per workspace per day.
create table mood_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  date date not null,
  mood smallint not null check (mood between 1 and 5),
  unique (workspace_id, date)
);

-- At most one per workspace per day — "the one thing you got done today."
create table accomplishments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  date date not null,
  text text not null,
  unique (workspace_id, date)
);

alter table habits enable row level security;
alter table habit_logs enable row level security;
alter table mood_entries enable row level security;
alter table accomplishments enable row level security;

create policy "owns via workspace" on habits for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via habit" on habit_logs for all
  using (habit_id in (
    select id from habits where workspace_id in (select id from workspaces where owner_id = auth.uid())
  ))
  with check (habit_id in (
    select id from habits where workspace_id in (select id from workspaces where owner_id = auth.uid())
  ));

create policy "owns via workspace" on mood_entries for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "owns via workspace" on accomplishments for all
  using (workspace_id in (select id from workspaces where owner_id = auth.uid()))
  with check (workspace_id in (select id from workspaces where owner_id = auth.uid()));

grant select, insert, update, delete on
  public.habits, public.habit_logs, public.mood_entries, public.accomplishments
to authenticated;
