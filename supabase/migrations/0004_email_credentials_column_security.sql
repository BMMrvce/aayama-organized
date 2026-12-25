-- email_accounts.credentials holds a real mailbox password (Hostinger
-- IMAP/SMTP). 0002_grants.sql granted blanket table-level SELECT to
-- `authenticated`, which would let a signed-in user's own browser read their
-- password back out of the database. Row Level Security isn't enough here —
-- RLS only decides which *rows* a role can see, not which *columns* — so this
-- uses Postgres column-level privileges to make `credentials` write-only from
-- the client: the browser can set it (insert/update) but never read it back.
-- Only a server-side process using the service-role key (see api/mail/*.ts)
-- can read it, to actually perform IMAP/SMTP operations.
revoke select on public.email_accounts from authenticated;
grant select (id, workspace_id, provider, email_address, connected, created_at) on public.email_accounts to authenticated;
