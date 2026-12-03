import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * F-080 (owner, 2026-11-30): the back gesture (or back button) goes back inside the game instead
 * of leaving the site. Every screen keeps one browser history entry per level below the start
 * screen (`depth`): Settings, High Scores, 2 Players and a game are one level, the layout editor
 * two. A back press takes one entry; `onBack` then decides what happens and returns true when the
 * screen stays (e.g. a game opens its pause menu), and the entry is put back. Leaving a screen with
 * its own buttons removes the extra entries again, so a later back press on the start screen
 * leaves the site as usual.
 */
const KEY = 'bricksDepth'
const depthOf = (state: unknown) => {
  const value = (state as Record<string, unknown> | null)?.[KEY]
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0
}

export function useBackNavigation(depth: number, onBack: () => boolean, win: Window = window): void {
  const handler = useRef(onBack)
  useLayoutEffect(() => { handler.current = onBack })
  const current = useRef(depthOf(win.history.state))
  const ignore = useRef(0)
  const wanted = useRef(depth)
  wanted.current = depth

  const settle = () => {
    const target = wanted.current
    if (target > current.current) {
      for (let level = current.current + 1; level <= target; level++) win.history.pushState({ ...(win.history.state ?? {}), [KEY]: level }, '', win.location.href)
      current.current = target
    } else if (target < current.current) {
      ignore.current++
      win.history.go(target - current.current)
      current.current = target
    }
  }

  // After a reload the current entry may carry a deeper level than the screen that opens (the
  // earlier entries belong to the old page). Going back across that reload would load the page
  // again, so the first check only relabels the current entry.
  const first = useRef(true)
  useEffect(() => {
    if (first.current && wanted.current < current.current) {
      win.history.replaceState({ ...(win.history.state ?? {}), [KEY]: wanted.current }, '', win.location.href)
      current.current = wanted.current
    }
    first.current = false
    settle()
  }, [depth]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const pop = (event: PopStateEvent) => {
      current.current = depthOf(event.state)
      if (ignore.current > 0) { ignore.current--; return }
      // The screen stays (e.g. a game opens its pause menu): put the entry back. Otherwise the
      // screen changes and the `depth` effect settles the history for the new screen.
      if (handler.current()) settle()
    }
    win.addEventListener('popstate', pop)
    return () => win.removeEventListener('popstate', pop)
    // `settle` reads only refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win])
}
