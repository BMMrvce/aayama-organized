// Signs in to the given IMAP server to check the details are correct, before
// src/lib/hostingerConnect.ts saves them. Catches typos/wrong passwords at
// connect time with a clear message, instead of only failing later when
// api/mail/sync.ts tries to use them.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { ImapFlow } from 'imapflow'
import { authenticate } from './_auth.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  try {
    await authenticate(req)
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Unauthorized' })
    return
  }

  const { imapHost, imapPort, username, password } = req.body as {
    imapHost?: string; imapPort?: number; username?: string; password?: string
  }
  if (!imapHost || !imapPort || !username || !password) {
    res.status(400).json({ error: 'Missing IMAP host, port, username, or password.' })
    return
  }

  const client = new ImapFlow({
    host: imapHost,
    port: imapPort,
    secure: imapPort === 993,
    auth: { user: username, pass: password },
    logger: false,
  })
  try {
    await client.connect()
    await client.logout()
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not sign in with these details.' })
    return
  }

  res.status(200).json({ ok: true })
}
