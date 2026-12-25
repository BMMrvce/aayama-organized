// Vercel Cron Job target — fires on the schedule in vercel.json ("crons").
// Unlike api/generate.ts (called from an authenticated browser session), this
// runs unattended with no user session, so it needs its own elevated
// credentials to read across every account:
//   - SUPABASE_SERVICE_ROLE_KEY: a Postgres role that bypasses Row Level
//     Security (find it in Supabase dashboard -> Settings -> API). Never
//     expose this to the browser — server-side env var only.
//   - CRON_SECRET: any string you choose, used only to stop randoms from
//     hitting this URL directly (Vercel calls it with
//     `Authorization: Bearer $CRON_SECRET` automatically once this env var
//     is set on the project — see https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs).
//   - ANTHROPIC_API_KEY: same key api/generate.ts already uses.
//
// Runs hourly (see vercel.json) and, for each workspace with reports enabled,
// checks whether it's currently the 5 PM hour in *that workspace's* configured
// timezone — hourly resolution, not minute-precise ("5:55 PM" from the spec
// lands somewhere in that hour's tick, not exactly on the minute). A daily
// (rather than hourly) Vercel Cron plan limit would make this per-timezone
// check moot — it'd just fire once for everyone at one fixed UTC time.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

interface WorkUpdateConfig {
  recipients: string
  cc?: string
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (!supabaseUrl || !serviceRoleKey) {
    res.status(501).json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on this deployment.' })
    return
  }
  if (!anthropicKey) {
    res.status(501).json({ error: 'ANTHROPIC_API_KEY is not configured on this deployment.' })
    return
  }

  const admin = createClient(supabaseUrl, serviceRoleKey)
  const results: { workspaceId: string; status: string }[] = []

  const { data: settingsRows, error: settingsError } = await admin
    .from('settings')
    .select('workspace_id, key, value')
    .in('key', ['reportsEnabled', 'workUpdate', 'workingHours'])
  if (settingsError) {
    res.status(500).json({ error: settingsError.message })
    return
  }

  const byWorkspace = new Map<string, { reportsEnabled?: boolean; workUpdate?: WorkUpdateConfig; timezone?: string }>()
  for (const row of settingsRows ?? []) {
    const entry = byWorkspace.get(row.workspace_id as string) ?? {}
    if (row.key === 'reportsEnabled') entry.reportsEnabled = row.value as boolean
    if (row.key === 'workUpdate') entry.workUpdate = row.value as WorkUpdateConfig
    if (row.key === 'workingHours') entry.timezone = (row.value as { timezone?: string })?.timezone
    byWorkspace.set(row.workspace_id as string, entry)
  }

  const todayStr = new Date().toISOString().slice(0, 10)
  const subject = `Daily Work Update — ${todayStr}`

  for (const [workspaceId, cfg] of byWorkspace) {
    if (!cfg.reportsEnabled || !cfg.workUpdate?.recipients) continue

    const localHour = Number(
      new Intl.DateTimeFormat('en-US', { timeZone: cfg.timezone ?? 'UTC', hour: '2-digit', hour12: false }).format(new Date()),
    )
    if (localHour !== 17) continue // the "5 PM" hour, in this workspace's own timezone

    const { data: existing } = await admin.from('emails').select('id').eq('workspace_id', workspaceId).eq('subject', subject).limit(1)
    if (existing && existing.length > 0) { results.push({ workspaceId, status: 'already-sent-today' }); continue }

    const { data: account } = await admin.from('email_accounts').select('id').eq('workspace_id', workspaceId).limit(1).maybeSingle()
    if (!account) { results.push({ workspaceId, status: 'no-email-account' }); continue }

    const [{ data: tasks }, { data: meetings }] = await Promise.all([
      admin.from('tasks').select('title, status').eq('workspace_id', workspaceId),
      admin.from('meetings').select('title, start_time').eq('workspace_id', workspaceId).gte('start_time', `${todayStr}T00:00:00Z`).lt('start_time', `${todayStr}T23:59:59Z`),
    ])
    const completedToday = (tasks ?? []).filter((t) => t.status === 'done').map((t) => t.title)
    const meetingTitles = (meetings ?? []).map((m) => m.title)

    const prompt = `Write a concise, professional daily work update email for ${todayStr}.\n`
      + `Completed tasks: ${completedToday.join(', ') || 'none'}\n`
      + `Meetings today: ${meetingTitles.join(', ') || 'none'}\n`
      + 'Keep it to 3-5 sentences, friendly but professional tone. Output only the email body.'

    let text: string
    try {
      const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: 'claude-sonnet-5', max_tokens: 500, messages: [{ role: 'user', content: prompt }] }),
      })
      if (!claudeRes.ok) { results.push({ workspaceId, status: 'claude-error' }); continue }
      const claudeData = await claudeRes.json()
      text = (claudeData.content as { text?: string }[] | undefined)?.map((b) => b.text ?? '').join('') ?? ''
    } catch {
      results.push({ workspaceId, status: 'claude-request-failed' })
      continue
    }

    const recipients = cfg.workUpdate.recipients.split(',').map((s) => s.trim()).filter(Boolean)
    const cc = cfg.workUpdate.cc ? cfg.workUpdate.cc.split(',').map((s) => s.trim()).filter(Boolean) : []

    const { error: insertError } = await admin.from('emails').insert({
      workspace_id: workspaceId, account_id: account.id, folder: 'drafts',
      sender: '', recipients, cc, subject,
      body_preview: text.slice(0, 80), body: text, is_read: true, has_attachments: false,
    })
    results.push({ workspaceId, status: insertError ? `insert-failed: ${insertError.message}` : 'drafted' })
  }

  res.status(200).json({ results })
}
