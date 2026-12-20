import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'

export function WidgetFrame({
  title, action, editing, onMoveLeft, onMoveRight, children,
}: {
  title: string
  action?: ReactNode
  editing: boolean
  onMoveLeft?: () => void
  onMoveRight?: () => void
  children: ReactNode
}) {
  return (
    <section className="flex h-full flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          {editing && (
            <div className="flex gap-0.5">
              <button onClick={onMoveLeft} className="rounded p-0.5 text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]"><ArrowLeft size={13} /></button>
              <button onClick={onMoveRight} className="rounded p-0.5 text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]"><ArrowRight size={13} /></button>
            </div>
          )}
          <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>
        </div>
        {action}
      </header>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
    </section>
  )
}
