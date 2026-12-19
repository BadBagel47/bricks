import type { ScreenSummary } from './format.ts'

/**
 * At most one summary a second (the receiver's limit, and INFRA's wish for the shared account), one every
 * 30 s while nothing changes, and a change of status (countdown, paused, over, left) at once.
 */
export const FEED_SPACING_MS = 1000
export const FEED_HEARTBEAT_MS = 30_000

export interface FeedClock { now(): number; setTimeout(fn: () => void, ms: number): unknown; clearTimeout(id: unknown): void }
const realClock: FeedClock = { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: id => clearTimeout(id as number) }

/** F-083: sends summaries to `<url>/feed/<token>`. Failures are ignored: the game never waits for the screen. */
export class ScreenFeed {
  private last = ''
  private lastSummary: ScreenSummary | null = null
  private sentStatus: ScreenSummary['status'] | null = null
  private sentAt = -Infinity
  private pending: ScreenSummary | null = null
  private timer: unknown = null
  private heartbeat: unknown = null
  private ended = false
  private readonly endpoint: string
  private readonly post: (body: string) => void
  private readonly clock: FeedClock

  /**
   * `onResult` hears how each send went: the receiver's HTTP status, or 0 when there was no answer
   * (no network, blocked, or a CORS refusal), so Settings can show where the summaries stop.
   */
  constructor(url: string, token: string, post?: (endpoint: string, body: string) => void, clock: FeedClock = realClock, onResult?: (status: number) => void) {
    this.endpoint = `${url.replace(/\/+$/, '')}/feed/${encodeURIComponent(token)}`
    const send = post ?? ((endpoint: string, body: string) => { void fetch(endpoint, { method: 'POST', body, keepalive: true, mode: 'cors', credentials: 'omit', headers: { 'content-type': 'application/json' } }).then(response => onResult?.(response.status), () => onResult?.(0)) })
    this.post = body => send(this.endpoint, body)
    this.clock = clock
  }

  /** The game's newest summary; sent when it changed, spaced out. A finished game is sent at once. */
  update(summary: ScreenSummary) {
    const text = JSON.stringify(summary)
    if (text === this.last && !this.ended) return
    this.ended = false
    this.lastSummary = summary
    if (summary.status !== this.sentStatus) { this.flush(summary); return }
    const wait = this.sentAt + FEED_SPACING_MS - this.clock.now()
    if (wait <= 0) { this.flush(summary); return }
    this.pending = summary
    if (this.timer === null) this.timer = this.clock.setTimeout(() => { this.timer = null; if (this.pending) this.flush(this.pending) }, wait)
  }

  /** The game was left: a last summary says so, then nothing more is sent. */
  end() {
    if (this.ended) return
    const last = this.lastSummary
    if (last && last.status !== 'over' && last.status !== 'left') this.flush({ ...last, status: 'left' })
    this.stop()
    this.ended = true
  }

  stop() {
    if (this.timer !== null) this.clock.clearTimeout(this.timer)
    if (this.heartbeat !== null) this.clock.clearTimeout(this.heartbeat)
    this.timer = this.heartbeat = null
    this.pending = null
  }

  private flush(summary: ScreenSummary) {
    this.pending = null
    if (this.timer !== null) { this.clock.clearTimeout(this.timer); this.timer = null }
    const text = JSON.stringify(summary)
    this.last = text
    this.sentStatus = summary.status
    this.sentAt = this.clock.now()
    this.post(JSON.stringify({ ...summary, at: this.sentAt }))
    if (this.heartbeat !== null) this.clock.clearTimeout(this.heartbeat)
    this.heartbeat = summary.status === 'over' || summary.status === 'left' ? null : this.clock.setTimeout(() => { this.heartbeat = null; if (this.lastSummary) this.flush(this.lastSummary) }, FEED_HEARTBEAT_MS)
  }
}
