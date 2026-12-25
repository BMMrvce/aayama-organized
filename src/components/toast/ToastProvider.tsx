import {
  createContext, useCallback, useContext, useState, type ReactNode,
} from 'react'
import { cx } from '@/lib/utils'

type ToastVariant = 'info' | 'warning'
interface ToastItem { id: string; message: string; variant: ToastVariant }
interface Ctx { showToast: (message: string, variant?: ToastVariant) => void }

const ToastContext = createContext<Ctx | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

/** Replaces blocking window.alert() calls with a dismissable, non-blocking notification. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = crypto.randomUUID()
    setToasts((t) => [...t, { id, message, variant }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={cx(
              'max-w-sm rounded-md border px-3 py-2 text-sm shadow-lg',
              t.variant === 'warning'
                ? 'border-[var(--color-meeting)]/40 bg-[var(--color-meeting-bg)] text-[var(--color-meeting)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]',
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
