// Sends a real email over SMTP using the caller's connected Hostinger
// credentials, then saves it into their Sent folder in Supabase. Triggered
// from MailsPage's compose "Send" button (src/lib/hostingerConnect.ts
// sendViaHostinger) when a Hostinger account is connected; falls back to the
// existing local-only simulation otherwise.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import nodemailer from 'nodemailer'
import { authenticate, findConnectedImapAccount } from './_auth.js'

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

  const { to, cc, subject, body } = req.body as { to?: string[]; cc?: string[]; subject?: string; body?: string }
  if (!to?.length || !subject) {
    res.status(400).json({ error: 'Missing "to" or "subject".' })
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

  const transport = nodemailer.createTransport({
    host: creds.smtpHost,
    port: creds.smtpPort,
    secure: creds.smtpPort === 465,
    auth: { user: creds.username, pass: creds.password },
  })

  try {
    await transport.sendMail({ from: account.email_address, to, cc, subject, text: body ?? '' })
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'SMTP send failed.' })
    return
  }

  const receivedAt = new Date().toISOString()
  const { data: inserted, error: insertError } = await admin.from('emails').insert({
    workspace_id: account.workspace_id, account_id: account.id, folder: 'sent',
    sender: account.email_address, recipients: to, cc: cc ?? [], subject,
    body_preview: (body ?? '').slice(0, 80), body: body ?? '', is_read: true,
    has_attachments: false, received_at: receivedAt,
  }).select('id').single()

  res.status(200).json({
    ok: true,
    warning: insertError ? 'Sent, but failed to save a copy to Sent.' : undefined,
    email: {
      id: inserted?.id, accountId: account.id, folder: 'sent', sender: account.email_address,
      recipients: to, cc: cc ?? [], subject, bodyPreview: (body ?? '').slice(0, 80), body: body ?? '',
      isRead: true, hasAttachments: false, receivedAt,
    },
  })
}
