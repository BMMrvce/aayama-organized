import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGlobalSearch } from '@/components/search/GlobalSearchProvider'
import { useQuickCreate } from '@/components/quick-create/QuickCreateProvider'
import { useAppStore } from '@/data/store'

/**
 * Global shortcuts, all Alt + <key>. Bindings are read live from the store
 * (customized / reset in Settings → Keyboard Shortcuts) so remapping there
 * takes effect immediately without a reload.
 */
export function useKeyboardShortcuts() {
  const navigate = useNavigate()
  const { open: openSearch } = useGlobalSearch()
  const { openTask, openMeeting } = useQuickCreate()
  const shortcuts = useAppStore((s) => s.shortcuts)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!e.altKey) return
      const target = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA'].includes(target?.tagName) || target?.isContentEditable) return

      const key = e.key.toLowerCase()
      if (key === shortcuts.newTask) { e.preventDefault(); openTask(); return }
      if (key === shortcuts.newMeeting) { e.preventDefault(); openMeeting(); return }
      if (key === shortcuts.openInbox) { e.preventDefault(); navigate('/mails'); return }
      if (key === shortcuts.composeEmail) { e.preventDefault(); navigate('/mails?compose=1'); return }
      if (key === shortcuts.globalSearch) { e.preventDefault(); openSearch(); return }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, openSearch, openTask, openMeeting, shortcuts])
}
