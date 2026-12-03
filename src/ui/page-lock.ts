import { useEffect } from 'react'
import type { RefObject } from 'react'

/**
 * B-046: while a game is on screen the page itself does not scroll or bounce (a drag on the
 * game screen moved the whole page on phones). Adds `page-locked` to <html>; see App.css.
 *
 * B-051: with `fits`, the lock applies only while that screen fits the window (the start screen:
 * a very small or landscape screen can still scroll to reach every button), checked again when
 * the window changes size.
 */
export function usePageLock(active: boolean, fits?: RefObject<HTMLElement | null>, win: Window = window): void {
  useEffect(() => {
    if (!active) return
    const html = win.document.documentElement
    const update = () => {
      const screen = fits?.current
      const lock = !screen || screen.scrollHeight <= win.innerHeight + 1
      html.classList.toggle('page-locked', lock)
      if (lock) win.scrollTo(0, 0)
    }
    update()
    win.addEventListener('resize', update)
    return () => { win.removeEventListener('resize', update); html.classList.remove('page-locked') }
  }, [active, fits, win])
}

/** B-051: every screen change starts at the top, so no scroll position is carried over. */
export function useScrollTopOnChange(key: unknown, win: Window = window): void {
  useEffect(() => { win.scrollTo(0, 0) }, [key, win])
}
