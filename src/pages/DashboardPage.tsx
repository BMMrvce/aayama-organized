import { LayoutGrid, RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAppStore } from '@/data/store'
import { WidgetFrame } from '@/components/dashboard/WidgetFrame'
import { DailyTodoWidget } from '@/components/dashboard/DailyTodoWidget'
import { CompactCalendarWidget } from '@/components/dashboard/CompactCalendarWidget'
import { InboxWidget } from '@/components/dashboard/InboxWidget'
import { WeeklyOverviewWidget } from '@/components/dashboard/WeeklyOverviewWidget'
import { YouTubeWidget } from '@/components/dashboard/YouTubeWidget'
import { HabitMoodWidget } from '@/components/dashboard/HabitMoodWidget'
import { cx } from '@/lib/utils'

const PROFESSIONAL_WIDGETS: Record<string, { title: string; render: (ws: string) => ReactNode }> = {
  todo: { title: 'Daily To-do', render: (ws) => <DailyTodoWidget workspaceId={ws} /> },
  calendar: { title: 'Calendar', render: (ws) => <CompactCalendarWidget workspaceId={ws} /> },
  inbox: { title: 'Inbox', render: () => <InboxWidget /> },
  weekly: { title: 'Weekly Overview', render: (ws) => <WeeklyOverviewWidget workspaceId={ws} /> },
}

const PERSONAL_WIDGETS: Record<string, { title: string; render: (ws: string) => ReactNode }> = {
  todo: { title: 'Personal To-do', render: (ws) => <DailyTodoWidget workspaceId={ws} /> },
  calendar: { title: 'Personal Calendar', render: (ws) => <CompactCalendarWidget workspaceId={ws} /> },
  youtube: { title: 'YouTube Watch Later', render: () => <YouTubeWidget /> },
  // Key kept as "hydration" (not renamed) so existing persisted dashboardLayout
  // orders — demo localStorage or an already-bootstrapped Supabase account —
  // keep pointing at a real widget instead of silently losing this slot.
  hydration: { title: 'Habits, Mood & Wins', render: () => <HabitMoodWidget /> },
}

export function DashboardPage() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const dashboardLayout = useAppStore((s) => s.dashboardLayout)
  const setDashboardLayout = useAppStore((s) => s.setDashboardLayout)
  const resetDashboardLayout = useAppStore((s) => s.resetDashboardLayout)
  const [editing, setEditing] = useState(false)
  // Real (connected-mode) workspace ids are server-generated UUIDs, not the
  // demo-mode literal 'ws-personal' — derive the dashboard kind from the
  // workspace's actual type so this works in both modes.
  const activeWorkspaceType = useAppStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.type)
  const kind: 'professional' | 'personal' = activeWorkspaceType === 'personal' ? 'personal' : 'professional'
  const widgetMap = kind === 'personal' ? PERSONAL_WIDGETS : PROFESSIONAL_WIDGETS
  const order = dashboardLayout[kind]

  function move(index: number, dir: -1 | 1) {
    const next = [...order]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setDashboardLayout(kind, next)
  }

  return (
    <div className="flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{kind === 'personal' ? 'Personal Workspace' : 'Professional Workspace'}</h1>
          <p className="text-xs text-[var(--color-text-faint)]">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex gap-1.5">
          {editing && (
            <button onClick={() => resetDashboardLayout(kind)} className="flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface)]">
              <RotateCcw size={13} /> Restore default
            </button>
          )}
          <button
            onClick={() => setEditing((v) => !v)}
            className={cx('flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs', editing ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-surface)]' : 'border-[var(--color-border)] hover:bg-[var(--color-surface)]')}
          >
            <LayoutGrid size={13} /> {editing ? 'Done editing' : 'Edit Layout'}
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        {order.map((key, i) => {
          const widget = widgetMap[key]
          if (!widget) return null
          return (
            <WidgetFrame
              key={key}
              title={widget.title}
              editing={editing}
              onMoveLeft={() => move(i, -1)}
              onMoveRight={() => move(i, 1)}
            >
              {widget.render(activeWorkspaceId)}
            </WidgetFrame>
          )
        })}
      </div>
    </div>
  )
}
