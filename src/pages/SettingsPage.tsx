import { useState } from 'react'
import { Check } from 'lucide-react'
import { useAppStore, DEFAULT_SHORTCUTS, SHORTCUT_LABELS } from '@/data/store'
import { isSupabaseConfigured } from '@/lib/supabase'
import { isGoogleOAuthConfigured } from '@/lib/googleAuth'
import { connectYouTube } from '@/lib/youtubeConnect'
import { cx } from '@/lib/utils'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type Section = 'general' | 'schedule' | 'integrations' | 'automation' | 'shortcuts'

export function SettingsPage() {
  const [section, setSection] = useState<Section>('general')
  const {
    workingHours, updateWorkingHours, moduleVisibility, setModuleVisible,
    shortcuts, updateShortcut, resetShortcuts,
    workUpdateRecipients, workUpdateCc, updateWorkUpdateSettings, reportsEnabled, setReportsEnabled,
    youtubeConnection, disconnectYouTube,
  } = useAppStore()
  const [connectingYouTube, setConnectingYouTube] = useState(false)

  const SECTIONS: { key: Section; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'schedule', label: 'Working Hours' },
    { key: 'integrations', label: 'Integrations' },
    { key: 'automation', label: 'AI Automation & Reports' },
    { key: 'shortcuts', label: 'Keyboard Shortcuts' },
  ]

  const duplicateKeys = new Set(
    Object.entries(shortcuts).filter(([, k], _, all) => all.filter(([, k2]) => k2 === k).length > 1).map(([a]) => a),
  )

  return (
    <div className="flex h-full">
      <div className="w-56 shrink-0 border-r border-[var(--color-border)] p-3">
        <h1 className="mb-3 px-1 text-sm font-semibold">Settings</h1>
        <nav className="space-y-0.5">
          {SECTIONS.map((s) => (
            <button key={s.key} onClick={() => setSection(s.key)} className={cx('block w-full rounded-md px-2.5 py-1.5 text-left text-sm', section === s.key ? 'bg-[var(--color-surface-sunken)] font-medium' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]')}>
              {s.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {section === 'general' && (
          <div className="max-w-lg space-y-5">
            <h2 className="text-base font-semibold">Module visibility</h2>
            <p className="text-xs text-[var(--color-text-faint)]">Hide modules you don't use from the sidebar. Dashboard and Settings are always visible.</p>
            <div className="space-y-1.5">
              {Object.entries(moduleVisibility).map(([mod, visible]) => (
                <label key={mod} className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm capitalize">
                  {mod}
                  <input type="checkbox" checked={visible} onChange={(e) => setModuleVisible(mod, e.target.checked)} />
                </label>
              ))}
            </div>
            <div>
              <h2 className="mb-1 text-base font-semibold">Backend</h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {isSupabaseConfigured
                  ? 'Connected to Supabase — data persists to your project.'
                  : 'Demo mode — data is stored only in this browser (localStorage). Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect a real Supabase project; run the migration in supabase/migrations/0001_init.sql.'}
              </p>
            </div>
          </div>
        )}

        {section === 'schedule' && (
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

        {section === 'integrations' && (
          <div className="max-w-lg space-y-3">
            <h2 className="text-base font-semibold">Connected accounts</h2>
            <p className="text-xs text-[var(--color-text-faint)]">
              Gmail OAuth, Hostinger IMAP/SMTP, OneDrive and Google Drive integrations are simulated in this build — real
              authorization requires server-side OAuth credentials, which aren't configured on this deployment yet.
            </p>
            {['Gmail (OAuth)', 'Hostinger (IMAP/SMTP)', 'OneDrive', 'Google Drive'].map((i) => (
              <div key={i} className="flex items-center justify-between rounded-md border border-[var(--color-border)] px-3 py-2 text-sm">
                {i}
                <button className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">Connect</button>
              </div>
            ))}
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
                <button onClick={disconnectYouTube} className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)]">Disconnect</button>
              ) : (
                <button
                  onClick={async () => { setConnectingYouTube(true); try { await connectYouTube() } catch { /* surfaced in Learning/Dashboard widgets */ } finally { setConnectingYouTube(false) } }}
                  disabled={connectingYouTube || !isGoogleOAuthConfigured}
                  className="rounded-md border border-[var(--color-border)] px-2.5 py-1 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50"
                >
                  {connectingYouTube ? 'Connecting…' : 'Connect'}
                </button>
              )}
            </div>
          </div>
        )}

        {section === 'automation' && (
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

        {section === 'shortcuts' && (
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
