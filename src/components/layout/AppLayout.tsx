import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { isSupabaseConfigured } from '@/lib/supabase'

export function AppLayout() {
  useKeyboardShortcuts()

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--color-surface-sunken)]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {!isSupabaseConfigured && (
          <div className="border-b border-[var(--color-border)] bg-[var(--color-task-bg)] px-4 py-1.5 text-center text-xs text-[var(--color-text-muted)]">
            Demo mode — data is stored locally in your browser. Connect Supabase in Settings → Integrations to persist to a real backend.
          </div>
        )}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
