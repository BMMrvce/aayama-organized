import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, RefreshCw } from 'lucide-react'
import { useAppStore, DEFAULT_SHORTCUTS, SHORTCUT_LABELS } from '@/data/store'
import { DEFAULT_MODULE_VISIBILITY } from '@/data/seed'
import { getCurrentSession, isSupabaseConfigured } from '@/lib/supabaseAuth'
import { isGoogleOAuthConfigured } from '@/lib/googleAuth'
import { connectYouTube, disconnectYouTubeAccount, finishYouTubeConnect } from '@/lib/youtubeConnect'
import { disconnectHostinger, syncHostingerInbox } from '@/lib/hostingerConnect'
import { HostingerConnectModal } from '@/components/settings/HostingerConnectModal'
import { useToast } from '@/components/toast/ToastProvider'
import { cx } from '@/lib/utils'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type Section = 'general' | 'schedule' | 'integrations' | 'automation' | 'shortcuts'

export function SettingsPage() {
  const [section, setSection] = useState<Section>('general')
  const {
    workingHours, updateWorkingHours, setModuleVisible,
    shortcuts, updateShortcut, resetShortcuts,
    workUpdateRecipients, workUpdateCc, updateWorkUpdateSettings, reportsEnabled, setReportsEnabled,
    youtubeConnection, emailAccounts,
  } = useAppStore()
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const activeWorkspace = useAppStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId))
  const moduleVisibility = useAppStore((s) => s.moduleVisibility[activeWorkspaceId]) ?? DEFAULT_MODULE_VISIBILITY
  const [connectingYouTube, setConnectingYouTube] = useState(false)
  const [hostingerModalOpen, setHostingerModalOpen] = useState(false)
  const [syncingHostinger, setSyncingHostinger] = useState(false)
  const hostingerAccount = emailAccounts.find((a) => a.provider === 'imap')
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  // Lands here after the Google consent redirect (api/oauth/google/callback.ts
  // always sends the browser back to /settings?youtube=connected|error).
  useEffect(() => {
    const result = searchParams.get('youtube')
    if (!result) return
    const reason = searchParams.get('reason')
    setSearchParams((params) => { params.delete('youtube'); params.delete('reason'); return params }, { replace: true })
    if (result === 'connected') {
      finishYouTubeConnect()
        .then(() => showToast('YouTube connected.'))
        .catch((err) => showToast(err instanceof Error ? err.message : 'Connected, but could not load your playlist.', 'warning'))
    } else {
      const messages: Record<string, string> = {
        denied: 'Google sign-in was cancelled.',
        'no-refresh-token': 'Google did not grant offline access — try disconnecting any prior access at myaccount.google.com/permissions and reconnecting.',
        'no-workspace': 'No workspace found for your account.',
        config: 'Google sign-in is not set up on this server.',
        expired: 'That sign-in attempt expired — try again.',
      }
      showToast(messages[reason ?? ''] ?? 'Could not connect YouTube.', 'warning')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  async function handleYouTubeDisconnect() {
    try {
      await disconnectYouTubeAccount()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not disconnect.', 'warning')
    }
  }

  async function handleHostingerSync() {
    setSyncingHostinger(true)
    try {
      const { imported } = await syncHostingerInbox()
      showToast(`Synced — ${imported} message${imported === 1 ? '' : 's'} imported.`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed.', 'warning')
    } finally {
      setSyncingHostinger(false)
    }
  }

  async function handleHostingerDisconnect() {
    try {
      await disconnectHostinger()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not disconnect.', 'warning')
    }
  }

  // Working hours is a professional-workspace concept — not relevant when
  // managing a personal to-do list, so hide the whole section elsewhere.
  const isProfessional = activeWorkspace?.type === 'professional'
  const SECTIONS: { key: Section; label: string }[] = [
    { key: 'general', label: 'General' },
    ...(isProfessional ? [{ key: 'schedule' as const, label: 'Working Hours' }] : []),
    { key: 'integrations', label: 'Integrations' },
    { key: 'automation', label: 'AI Automation & Reports' },
    { key: 'shortcuts', label: 'Keyboard Shortcuts' },
  ]

  // If the workspace changes out from under an open "Working Hours" tab
  // (which only exists for professional), fall back to General for render
  // purposes without reaching for an effect just to mirror derived state.
  const activeSection: Section = section === 'schedule' && !isProfessional ? 'general' : section

  const duplicateKeys = new Set(
    Object.entries(shortcuts).filter(([, k], _, all) => all.filter(([, k2]) => k2 === k).length > 1).map(([a]) => a),
  )

  return (
    <div className="flex h-full">
      <div className="w-56 shrink-0 border-r border-[var(--color-border)] p-3">
        <h1 className="mb-3 px-1 text-sm font-semibold">Settings</h1>
        <nav className="space-y-0.5">
          {SECTIONS.map((s) => (
            <button key={s.key} onClick={() => setSection(s.key)} className={cx('block w-full rounded-md px-2.5 py-1.5 text-left text-sm', activeSection === s.key ? 'bg-[var(--color-surface-sunken)] font-medium' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]')}>
              {s.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {activeSection === 'general' && (
          <div className="max-w-lg space-y-5">
            <h2 className="text-base font-semibold">Module visibility — {activeWorkspace?.name ?? 'this workspace'}</h2>
            <p className="text-xs text-[var(--color-text-faint)]">
              Hide modules you don't use from the sidebar. Set independently per workspace — switch workspaces above to edit another one. Dashboard and Settings are always visible.
            </p>
            <div className="space-y-1.5">
              {Object.keys(DEFAULT_MODULE_VISIBILITY).map((mod) => (
                <label key={mod} className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm capitalize">
                  {mod}
                  <input type="checkbox" checked={moduleVisibility[mod] ?? true} onChange={(e) => setModuleVisible(mod, e.target.checked)} />
                </label>
              ))}
            </div>
            <div>
              <h2 className="mb-1 text-base font-semibold">Backend</h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {isSupabaseConfigured
                  ? `Connected to Supabase as ${getCurrentSession()?.user.email ?? 'your account'} — data persists to your project.`
                  : 'Demo mode — data is stored only in this browser (localStorage). Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect a real Supabase project; run the migration in supabase/migrations/0001_init.sql.'}
              </p>
            </div>
          </div>
        )}

        {activeSection === 'schedule' && (
          <div className="max-w-lg space-y-4">
            <h2 className="text-base font-semibold">Working hours</h2>
            <div className="flex gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Start</label>
                <input type="time" value={workingHours.startTime} onChange={(e) => updateWorkingHours({ startTime: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">End</label>
                <input type="time" value={workingHours.endTime} onChange={(e) => updateWorkingHours({ endTime: e.target.value })} className="rounded-md border border-[var(--color-border)] px-2 py-1.5 text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Working days</label>
              <div className="flex gap-1.5">
                {DAY_LABELS.map((d, i) => (
                  <button
                    key={d}
                    onClick={() => updateWorkingHours({ workingDays: workingHours.workingDays.includes(i) ? workingHours.workingDays.filter((x) => x !== i) : [...workingHours.workingDays, i] })}
                    className={cx('h-8 w-8 rounded-md border text-xs', workingHours.workingDays.includes(i) ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-surface)]' : 'border-[var(--color-border)]')}
                  >{d[0]}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Breaks</label>
              {workingHours.breaks.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <input type="time" value={b.start} onChange={(e) => updateWorkingHours({ breaks: workingHours.breaks.map((x, idx) => idx === i ? { ...x, start: e.target.value } : x) })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-xs" />
                  <span>–</span>
                  <input type="time" value={b.end} onChange={(e) => updateWorkingHours({ breaks: workingHours.breaks.map((x, idx) => idx === i ? { ...x, end: e.target.value } : x) })} className="rounded-md border border-[var(--color-border)] px-2 py-1 text-xs" />
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--color-text-faint)]">Timezone: {workingHours.timezone}</p>
          </div>
        )}

        {activeSection === 'integrations' && (
          <div className="max-w-lg space-y-3">
            <h2 className="text-base font-semibold">Connected accounts</h2>
            <p className="text-xs text-[var(--color-text-faint)]">
              Gmail OAuth, OneDrive and Google Drive require server-side OAuth credentials that aren't configured on this
              deployment yet — their Connect buttons are disabled until then. Hostinger is real: it's a plain IMAP/SMTP
              mailbox, no OAuth app needed.
            </p>
            {['Gmail (OAuth)', 'OneDrive', 'Google Drive'].map((i) => (
              <div key={i} className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
                <div>
                  <p>{i}</p>
                  <p className="text-[11px] text-[var(--color-text-faint)]">Needs server-side OAuth credentials, not configured on this deployment yet.</p>
                </div>
                <button disabled title="Needs server-side OAuth credentials, not configured on this deployment yet." className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs opacity-50">Connect</button>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
              <div>
                <p>Hostinger (IMAP/SMTP)</p>
                {hostingerAccount?.connected && (
                  <p className="text-[11px] text-[var(--color-text-faint)]"><Check size={10} className="mr-0.5 inline text-[var(--color-completed)]" />{hostingerAccount.emailAddress}</p>
                )}
              </div>
              {hostingerAccount?.connected ? (
                <div className="flex gap-1.5">
                  <button onClick={handleHostingerSync} disabled={syncingHostinger} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50">
                    <RefreshCw size={12} className={cx(syncingHostinger && 'animate-spin')} /> {syncingHostinger ? 'Syncing…' : 'Sync now'}
                  </button>
                  <button onClick={handleHostingerDisconnect} className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">Disconnect</button>
                </div>
              ) : (
                <button onClick={() => setHostingerModalOpen(true)} className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">Connect</button>
              )}
            </div>
            {hostingerModalOpen && (
              <HostingerConnectModal onClose={() => setHostingerModalOpen(false)} onConnected={() => setHostingerModalOpen(false)} />
            )}
            <div className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
              <div>
                <p>YouTube (OAuth)</p>
                {youtubeConnection?.connected ? (
                  <p className="text-[11px] text-[var(--color-text-faint)]"><Check size={10} className="mr-0.5 inline text-[var(--color-completed)]" />{youtubeConnection.channelTitle ?? 'Connected'}</p>
                ) : !isGoogleOAuthConfigured && (
                  <p className="text-[11px] text-[var(--color-text-faint)]">Real authorization requires VITE_GOOGLE_CLIENT_ID, not configured on this deployment yet.</p>
                )}
              </div>
              {youtubeConnection?.connected ? (
                <button onClick={handleYouTubeDisconnect} className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">Disconnect</button>
              ) : (
                <button
                  onClick={async () => {
                    setConnectingYouTube(true)
                    try { await connectYouTube() } catch (err) { showToast(err instanceof Error ? err.message : 'Could not start Google sign-in.', 'warning') } finally { setConnectingYouTube(false) }
                  }}
                  disabled={connectingYouTube || !isGoogleOAuthConfigured}
                  className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50"
                >
                  {connectingYouTube ? 'Connecting…' : 'Connect'}
                </button>
              )}
            </div>
          </div>
        )}

        {activeSection === 'automation' && (
          <div className="max-w-lg space-y-5">
            <div>
              <h2 className="mb-1 text-base font-semibold">Claude API</h2>
              <p className="text-xs text-[var(--color-text-faint)]">Configured server-side via the ANTHROPIC_API_KEY environment variable on your Vercel project — never stored in the browser.</p>
            </div>
            <div>
              <h2 className="mb-2 text-base font-semibold">Daily Work Update</h2>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Recipients</label>
              <input value={workUpdateRecipients} onChange={(e) => updateWorkUpdateSettings({ recipients: e.target.value })} placeholder="manager@company.com" className="mb-2 w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm" />
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">CC</label>
              <input value={workUpdateCc} onChange={(e) => updateWorkUpdateSettings({ cc: e.target.value })} placeholder="team@company.com" className="w-full rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-sm" />
              <p className="mt-1 text-[11px] text-[var(--color-text-faint)]">Generated every day at 5:55 PM, saved to Drafts for your review — never sent automatically.</p>
            </div>
            <label className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
              Weekly (Sat 6 PM) & monthly reports
              <input type="checkbox" checked={reportsEnabled} onChange={(e) => setReportsEnabled(e.target.checked)} />
            </label>
          </div>
        )}

        {activeSection === 'shortcuts' && (
          <div className="max-w-lg space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Keyboard shortcuts</h2>
              <button onClick={resetShortcuts} className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs">Reset to defaults</button>
            </div>
            {Object.entries(DEFAULT_SHORTCUTS).map(([action]) => (
              <div key={action} className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
                {SHORTCUT_LABELS[action]}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--color-text-faint)]">Alt +</span>
                  <input
                    maxLength={1}
                    value={shortcuts[action]}
                    onChange={(e) => e.target.value && updateShortcut(action, e.target.value)}
                    className={cx('w-10 rounded-md border px-2 py-1 text-center text-xs uppercase', duplicateKeys.has(action) ? 'border-[var(--color-meeting)] text-[var(--color-meeting)]' : 'border-[var(--color-border)]')}
                  />
                </div>
              </div>
            ))}
            {duplicateKeys.size > 0 && <p className="text-xs text-[var(--color-meeting)]">Conflicting shortcuts — assign unique keys.</p>}
          </div>
        )}
      </div>
    </div>
  )
}
