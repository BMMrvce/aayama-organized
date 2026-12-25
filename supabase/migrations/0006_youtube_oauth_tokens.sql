-- Stores the long-lived Google refresh token from the new server-side YouTube
-- OAuth flow (api/oauth/google/*.ts), replacing the old client-side Google
-- Identity Services popup. A refresh token is as sensitive as a password, so
-- this table is fully locked down from the browser — same write-only intent
-- as 0004_email_credentials_column_security.sql, but simpler here since
-- nothing in the client ever needs to read this table at all (the
-- browser-visible connection summary stays in youtube_connections; only
-- api/oauth/google/callback.ts writes this table and only
-- api/oauth/google/token.ts reads it, both using the service-role key).
create table public.youtube_oauth_tokens (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  refresh_token text not null,
  scope text,
  updated_at timestamptz not null default now()
);

alter table public.youtube_oauth_tokens enable row level security;

-- Supabase grants new tables full access to anon/authenticated by default
-- (see the comment at the top of 0004_email_credentials_column_security.sql)
-- — revoke it so only the service role (which bypasses grants and RLS) can
-- touch this table.
revoke all on public.youtube_oauth_tokens from authenticated, anon;
