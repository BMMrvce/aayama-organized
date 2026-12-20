import { isSameDay, subDays } from 'date-fns'
import { Droplet } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'

export function HydrationWidget() {
  const { hydrationLogs, logHydration, hydrationIntervalMinutes, hydrationEnabled, setHydrationSettings } = useAppStore()
  const [showReminder, setShowReminder] = useState(false)
  const [snoozedUntil, setSnoozedUntil] = useState<number | null>(null)

  useEffect(() => {
    if (!hydrationEnabled) return
    const id = window.setInterval(() => {
      if (snoozedUntil && Date.now() < snoozedUntil) return
      setShowReminder(true)
    }, hydrationIntervalMinutes * 60 * 1000)
    return () => window.clearInterval(id)
  }, [hydrationEnabled, hydrationIntervalMinutes, snoozedUntil])

  const today = new Date()
  const todayCount = hydrationLogs.filter((l) => isSameDay(new Date(l.loggedAt), today)).length

  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = subDays(today, 6 - i)
    return { date: d, count: hydrationLogs.filter((l) => isSameDay(new Date(l.loggedAt), d)).length }
  }), [hydrationLogs]) // eslint-disable-line react-hooks/exhaustive-deps

  const streak = useMemo(() => {
    let s = 0
    for (let i = 0; i < 365; i++) {
      const d = subDays(today, i)
      const has = hydrationLogs.some((l) => isSameDay(new Date(l.loggedAt), d))
      if (!has) break
      s++
    }
    return s
  }, [hydrationLogs]) // eslint-disable-line react-hooks/exhaustive-deps

  function confirmDrink() {
    logHydration()
    setShowReminder(false)
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Droplet size={16} className="text-[var(--color-task)]" />
          <span className="text-2xl font-semibold">{todayCount}</span>
          <span className="text-xs text-[var(--color-text-muted)]">today</span>
        </div>
        <span className="text-xs text-[var(--color-text-muted)]">{streak}-day streak</span>
      </div>

      <div className="flex items-end gap-1">
        {last7.map((d) => (
          <div key={d.date.toISOString()} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-10 w-full items-end overflow-hidden rounded bg-[var(--color-surface-sunken)]">
              <div className="w-full bg-[var(--color-task)]" style={{ height: `${Math.min(100, d.count * 20)}%` }} />
            </div>
            <span className="text-[9px] text-[var(--color-text-faint)]">{d.date.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
          </div>
        ))}
      </div>

      <button onClick={confirmDrink} className="rounded-md bg-[var(--color-task)] py-1.5 text-xs font-medium text-white hover:opacity-90">
        Log a glass of water
      </button>

      <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={hydrationEnabled} onChange={(e) => setHydrationSettings({ enabled: e.target.checked })} />
          Reminders every
        </label>
        <select
          value={hydrationIntervalMinutes}
          onChange={(e) => setHydrationSettings({ intervalMinutes: Number(e.target.value) })}
          className="rounded border border-[var(--color-border)] px-1 py-0.5"
        >
          {[15, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
        </select>
      </div>

      {showReminder && (
        <div className={cx('absolute inset-x-3 bottom-3 rounded-md border border-[var(--color-task)]/40 bg-[var(--color-task-bg)] p-2.5 shadow')}>
          <p className="text-xs font-medium">Time for a water break 💧</p>
          <div className="mt-1.5 flex gap-1.5">
            <button onClick={confirmDrink} className="flex-1 rounded bg-[var(--color-task)] py-1 text-xs text-white">I drank water</button>
            <button onClick={() => { setSnoozedUntil(Date.now() + 5 * 60000); setShowReminder(false) }} className="flex-1 rounded border border-[var(--color-border)] py-1 text-xs">Snooze 5m</button>
          </div>
        </div>
      )}
    </div>
  )
}
