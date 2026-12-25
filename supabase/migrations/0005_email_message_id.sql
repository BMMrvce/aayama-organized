-- Dedup key for IMAP-synced messages. Without this, clicking "Sync now"
-- again would re-import every message in the fetched range as a fresh
-- duplicate row each time, since emails.id is always a freshly generated uuid.
alter table emails add column message_id text;
create unique index emails_message_id_unique on emails (account_id, message_id) where message_id is not null;
