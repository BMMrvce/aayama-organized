-- Table-level privilege grants for the `authenticated` role.
--
-- 0001_init.sql enabled Row Level Security and added "owns via workspace"
-- policies, but RLS only filters rows an already-permitted role can see —
-- Postgres still requires an explicit GRANT before that role may touch the
-- table at all. Supabase's dashboard Table Editor adds this automatically;
-- tables created via raw SQL (as here) don't get it unless granted
-- explicitly, which is why every request was failing with
-- "42501 permission denied for table ...".
--
-- `anon` gets nothing — every table's policy requires auth.uid(), so an
-- unauthenticated request can never see or write a row anyway.
grant select, insert, update, delete on
  public.workspaces,
  public.projects,
  public.tasks,
  public.meetings,
  public.notes,
  public.email_accounts,
  public.emails,
  public.youtube_videos,
  public.youtube_connections,
  public.learning_resources,
  public.money_entries,
  public.hydration_logs,
  public.settings
to authenticated;
