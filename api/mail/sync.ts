// Fetches the most recent inbox messages over real IMAP for the caller's
// connected Hostinger account and upserts them into Supabase. Triggered by
// the "Sync now" button (src/lib/hostingerConnect.ts syncHostingerInbox),
// not on a schedule — IMAP connections are too slow/heavy to poll on a cron.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { ImapFlow } from 'imapflow'
import { simpleParser, type AddressObject } from 'mailparser'
import { authenticate, findConnectedImapAccount } from './_auth.js'

const MAX_MESSAGES = 20

function addressesFrom(obj: AddressObject | AddressObject[] | undefined): string[] {
  if (!obj) return []
  const list = Array.isArray(obj) ? obj : [obj]
  return list.flatMap((a) => a.value.map((v) => v.address).filter((a): a is string => !!a))
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let userId: string
  let admin: Awaited<ReturnType<typeof authenticate>>['admin']
  try {
    ({ userId, admin } = await authenticate(req))
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Unauthorized' })
    return
  }

  let account: Awaited<ReturnType<typeof findConnectedImapAccount>>
  try {
    account = await findConnectedImapAccount(admin, userId)
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to look up the connected mailbox.' })
    return
  }
  if (!account) {
    res.status(400).json({ error: 'No connected Hostinger account found.' })
    return
  }
  const creds = account.credentials

  const client = new ImapFlow({
    host: creds.imapHost,
    port: creds.imapPort,
    secure: creds.imapPort === 993,
    auth: { user: creds.username, pass: creds.password },
    logger: false,
  })

  let imported = 0
  try {
    await client.connect()
    const lock = await client.getMailboxLock('INBOX')
    try {
      const mailbox = client.mailbox
      if (mailbox && mailbox.exists > 0) {
        const start = Math.max(1, mailbox.exists - (MAX_MESSAGES - 1))
        for await (const message of client.fetch(`${start}:${mailbox.exists}`, { source: true })) {
          if (!message.source) continue
          const parsed = await simpleParser(message.source)
          const { error } = await admin.from('emails').upsert({
            workspace_id: account.workspace_id,
            account_id: account.id,
            folder: 'inbox',
            sender: parsed.from?.text ?? 'unknown',
            recipients: addressesFrom(parsed.to),
            cc: addressesFrom(parsed.cc),
            subject: parsed.subject ?? '(no subject)',
            body_preview: (parsed.text ?? '').slice(0, 80),
            body: parsed.text ?? '',
            is_read: false,
            has_attachments: (parsed.attachments?.length ?? 0) > 0,
            received_at: (parsed.date ?? new Date()).toISOString(),
            message_id: parsed.messageId ?? null,
          }, { onConflict: 'account_id,message_id', ignoreDuplicates: true })
          if (!error) imported++
        }
      }
    } finally {
      lock.release()
    }
    await client.logout()
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'IMAP connection failed.' })
    return
  }

  res.status(200).json({ imported })
}
