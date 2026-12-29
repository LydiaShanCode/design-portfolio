import { useEffect } from 'react'

const SITE_TITLE = 'Lydia Shan — Product Designer'

export function usePageTitle(title) {
  useEffect(() => {
    if (!title) return
    document.title = `${title} — Lydia Shan`
    // Restore a constant, not the previous title: a post opened directly already loads with its own
    return () => { document.title = SITE_TITLE }
  }, [title])
}
