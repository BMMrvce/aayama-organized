import {
  BookOpen, Calendar, FolderKanban, Inbox, LayoutDashboard, LogOut, Search, Settings,
  StickyNote, Wallet, CalendarDays, Smile,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { cx, workspaceColorClasses } from '@/lib/utils'
import { useGlobalSearch } from '@/components/search/GlobalSearchProvider'
import { getCurrentSession, isSupabaseConfigured, signOutUser } from '@/lib/supabaseAuth'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, moduleKey: null },
  { to: '/calendar', label: 'Calendar', icon: Calendar, moduleKey: 'calendar' },
  { to: '/planner', label: 'Weekly Planner', icon: CalendarDays, moduleKey: 'planner' },
  { to: '/projects', label: 'Projects', icon: FolderKanban, moduleKey: 'projects' },
  { to: '/mails', label: 'Mails', icon: Inbox, moduleKey: 'mails' },
  { to: '/notes', label: 'Notes', icon: StickyNote, moduleKey: 'notes' },
  { to: '/learning', label: 'Learning', icon: BookOpen, moduleKey: 'learning' },
  { to: '/money', label: 'Money', icon: Wallet, moduleKey: 'money' },
  { to: '/habits', label: 'Habits', icon: Smile, moduleKey: 'habits' },
] as const

const WORKSPACE_LABELS: Record<string, string> = {
  professional: 'Professional', personal: 'Personal', learning: 'Learning',
}

async function handleSignOut() {
  await signOutUser()
  useAppStore.persist.clearStorage()
}

export function Sidebar() {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId)
  const setActiveWorkspace = useAppStore((s) => s.setActiveWorkspace)
  const moduleVisibility = useAppStore((s) => s.moduleVisibility[s.activeWorkspaceId])
  const workspaces = useAppStore((s) => s.workspaces)
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId)
  const wc = workspaceColorClasses(activeWorkspace?.type ?? 'professional')
  const { open } = useGlobalSearch()
  const session = isSupabaseConfigured ? getCurrentSession() : null
  const userEmail = session?.user.email ?? 'bmmadhuchandra@cfoverseglobal.com'
  const userInitials = userEmail.slice(0, 2).toUpperCase()

  return (
    <aside className={cx('flex h-full w-60 shrink-0 flex-col border-r-4 bg-[var(--color-surface)] transition-colors', wc.border)}>
      <div className="flex items-center gap-2 px-4 py-4">
        <div className={cx('flex h-7 w-7 items-center justify-center rounded-md text-sm font-semibold text-[var(--color-text)] transition-colors', wc.accent)}>A</div>
        <span className="text-[15px] font-semibold tracking-tight">Aayama</span>
      </div>

      <div className="px-3 pb-2">
        <label className="px-1 text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Workspace</label>
        <select
          value={activeWorkspaceId}
          onChange={(e) => setActiveWorkspace(e.target.value)}
          className={cx('mt-1 w-full rounded-md border px-2 py-1.5 text-sm outline-none transition-colors', wc.border, wc.bg)}
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>{WORKSPACE_LABELS[w.type] ?? w.name}</option>
          ))}
        </select>
      </div>

      <button
        onClick={open}
        className="mx-3 mb-2 flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1.5 text-sm text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]"
      >
        <Search size={14} />
        <span className="flex-1 text-left">Search…</span>
        <kbd className="rounded border border-[var(--color-border)] px-1 text-[10px]">Alt+S</kbd>
      </button>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2">
        {NAV.filter((n) => !n.moduleKey || moduleVisibility?.[n.moduleKey] !== false).map((item) => {
          const Icon = item.icon
          const { to, label } = item
          return (
          <NavLink
            key={to}
            to={to}
            end={'end' in item ? item.end : false}
            className={({ isActive }) => cx(
              'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
              isActive
                ? cx(wc.bg, 'font-medium text-[var(--color-text)]')
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]',
            )}
          >
            <Icon size={16} strokeWidth={1.75} />
            {label}
          </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-[var(--color-border)] p-2">
        <NavLink
          to="/settings"
          className={({ isActive }) => cx(
            'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm',
            isActive ? 'bg-[var(--color-surface-sunken)] font-medium' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]',
          )}
        >
          <Settings size={16} strokeWidth={1.75} />
          Settings
        </NavLink>
        <div className="mt-1 flex items-center gap-2 rounded-md px-2.5 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-surface-sunken)] text-xs font-medium">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-tight">{session ? session.user.email : 'Madhuchandra'}</p>
            {session ? (
              <button onClick={handleSignOut} className="mt-0.5 flex items-center gap-1 text-[11px] leading-tight text-[var(--color-text-faint)] hover:text-[var(--color-text)]">
                <LogOut size={10} /> Sign out
              </button>
            ) : (
              <p className="truncate text-[11px] leading-tight text-[var(--color-text-faint)]">bmmadhuchandra@cfoverseglobal.com</p>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
