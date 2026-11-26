import { useEffect } from 'react'

/**
 * B-046: while a game is on screen the page itself does not scroll or bounce (a drag on the
 * game screen moved the whole page on phones). Adds `page-locked` to <html>; see App.css.
 */
export function usePageLock(active: boolean, doc: Document = document): void {
  useEffect(() => {
    if (!active) return
    const html = doc.documentElement
    html.classList.add('page-locked')
    return () => html.classList.remove('page-locked')
  }, [active, doc])
}
