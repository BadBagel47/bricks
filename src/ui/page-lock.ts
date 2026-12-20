import { useEffect, useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { viewportDip } from './viewport-dip.ts'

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
      const lock = !screen || screen.scrollHeight <= win.innerHeight + viewportDip() + 1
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

/**
 * B-059, B-060: every screen apart from the game is locked against scrolling and bouncing while its
 * content fits the window (class `page-fits` on <html>, see App.css), and can scroll when it does not.
 * The content's own bottom is measured, so empty padding below the last item does not make the page
 * scroll (High Scores did by 9 px). Checked before the first paint of every screen (`key` changes with
 * the screen), and again whenever the screen or its content changes size, so a screen that settles a moment after it appears is not left unlocked.
 */
/** An element shows on its own when it has no child elements, or paints a background, border or shadow. */
function visible(element: HTMLElement, win: Window): boolean {
  if (!element.firstElementChild) return true
  const style = win.getComputedStyle(element)
  const paints = (color: string) => color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color)
  return paints(style.backgroundColor) || style.backgroundImage !== 'none' || style.boxShadow !== 'none'
    || (parseFloat(style.borderBottomWidth) > 0 && paints(style.borderBottomColor))
}

export function useFitLock(active: boolean, screen: () => HTMLElement | null, key?: unknown, win: Window = window): void {
  useLayoutEffect(() => {
    if (!active) return
    const html = win.document.documentElement
    let frame = 0
    const check = () => {
      const element = screen()
      let bottom = 0
      // B-063: only what can be seen counts; an invisible wrapper's bottom padding (the High Scores card has 56 px) does not.
      if (element) for (const child of element.querySelectorAll<HTMLElement>('*')) {
        const rect = child.getBoundingClientRect()
        if (rect.height > 0 && visible(child, win)) bottom = Math.max(bottom, rect.bottom + win.scrollY)
      }
      const fits = Boolean(element) && bottom <= win.innerHeight + viewportDip() + 1
      html.classList.toggle('page-fits', fits)
      if (fits && win.scrollY) win.scrollTo(0, 0)
    }
    const later = () => { win.cancelAnimationFrame(frame); frame = win.requestAnimationFrame(check) }
    // B-066: a screen that loads later (2 Players, the viewer) first shows the loading view, which fits; the
    // screen is looked up again on every change, so the real one is measured and watched once it appears.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later)
    const observeChildren = () => {
      const element = screen()
      if (!sizes || !element) return
      sizes.disconnect(); sizes.observe(element); for (const child of element.children) sizes.observe(child)
    }
    const changes = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => { observeChildren(); later() })
    check()
    observeChildren()
    changes?.observe(win.document.body, { childList: true, subtree: true })
    win.addEventListener('resize', later)
    return () => { win.cancelAnimationFrame(frame); sizes?.disconnect(); changes?.disconnect(); win.removeEventListener('resize', later); html.classList.remove('page-fits') }
  }, [active, screen, key, win])
}
