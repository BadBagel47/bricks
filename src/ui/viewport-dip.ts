/**
 * B-064: on Android, the system bars that appear during an edge swipe (the back gesture) are drawn over
 * the page, yet the browser makes the page a little shorter while they show. The game screens are sized
 * from the window height, so the board shrank and the buttons moved up, and both came back when the
 * bars hid. A short, small drop in height is now held: `--app-dip` on <html> is how many pixels the
 * window is below its recent height, and the game screens add it back (App.css, live-game.css, watch.css).
 * A larger drop, a drop that lasts, or a change of width is followed as before.
 */

/** The largest drop that is held (Android's bars are about 24–56 px; split screen or a keyboard is far more). */
export const DIP_MAX_PX = 100
/** How long a drop is held before the screens follow it (Android hides its bars after a few seconds). */
export const DIP_HOLD_MS = 5000

export class ViewportDip {
  private width = -1
  private height = 0
  private since: number | null = null

  /** The window's current size; returns the pixels to add back (0 when nothing is held). */
  update(width: number, height: number, now: number): number {
    if (width !== this.width || height >= this.height) {
      this.width = width
      this.height = height
      this.since = null
      return 0
    }
    const dip = this.height - height
    if (dip > DIP_MAX_PX) return this.follow(height)
    this.since ??= now
    if (now - this.since >= DIP_HOLD_MS) return this.follow(height)
    return dip
  }

  /** Milliseconds until a held drop is let go, or null when nothing is held. */
  releaseIn(now: number): number | null {
    return this.since === null ? null : Math.max(0, DIP_HOLD_MS - (now - this.since))
  }

  private follow(height: number): number {
    this.height = height
    this.since = null
    return 0
  }
}

let current = 0

/** The pixels currently added back (also in the `--app-dip` CSS variable). */
export function viewportDip(): number {
  return current
}

/**
 * Follows the window's small-viewport height (`100svh`, which ignores the browser's own address bar) and
 * keeps `--app-dip` up to date. Returns a function that stops.
 */
export function trackViewportDip(win: Window = window): () => void {
  const doc = win.document
  const probe = doc.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none'
  doc.body.append(probe)
  const tracker = new ViewportDip()
  let timer: ReturnType<typeof setTimeout> | undefined
  const check = () => {
    const now = win.performance.now()
    const dip = tracker.update(win.innerWidth, probe.getBoundingClientRect().height, now)
    if (dip !== current) {
      current = dip
      if (dip) doc.documentElement.style.setProperty('--app-dip', `${dip}px`)
      else doc.documentElement.style.removeProperty('--app-dip')
    }
    clearTimeout(timer)
    const wait = tracker.releaseIn(now)
    if (wait !== null) timer = setTimeout(check, wait + 20)
  }
  check()
  win.addEventListener('resize', check)
  return () => { win.removeEventListener('resize', check); clearTimeout(timer); probe.remove(); doc.documentElement.style.removeProperty('--app-dip'); current = 0 }
}
