import type { GameAction } from '../engine/types.ts'

export interface SwipePoint {
  readonly x: number
  readonly y: number
}

/** The board's left edge and width on screen: a column is a tenth of it. */
export interface SwipeBoard {
  readonly left: number
  readonly width: number
}

/** Finger travel (px) under which a touch is a tap that rotates (F-023: left half ↺, right half ↻). */
export const TAP_TRAVEL = 20
/** Finger speed (px/ms) at release that counts as a flick (B-044): the piece goes all the way. */
export const FLICK_SPEED = 0.75
/** An upward swipe this long (px) hard drops, as before B-044. */
export const UP_SWIPE = 68
const FLICK_WINDOW_MS = 90
/** A step happens when the finger has gone this share of a cell past the previous step's start. */
const STEP_LEAD = 0.4

type Axis = 'sideways' | 'down' | 'up'
interface Sample { readonly x: number; readonly y: number; readonly t: number }

/**
 * B-044: a swipe that moves the piece while the finger moves. The first clear direction locks the
 * swipe to sideways or down (Q1); the piece then follows the finger one column or row per cell of
 * travel. At release a flick sends it all the way (down: hard drop; sideways: as far as it goes),
 * an upward swipe hard drops, and a touch that barely moved rotates. Once the piece has locked the
 * swipe does nothing more until the finger is lifted (Q2). Pure: the caller applies the actions.
 */
export class SwipeTracker {
  private readonly start: Sample
  private readonly board: SwipeBoard
  private readonly cell: number
  private readonly samples: Sample[]
  private axis: Axis | null = null
  private columns = 0
  private rows = 0
  private travel = 0
  private stopped = false

  constructor(start: SwipePoint, time: number, board: SwipeBoard) {
    this.start = { ...start, t: time }
    this.board = board
    this.cell = Math.max(1, board.width / 10)
    this.samples = [this.start]
  }

  /** The piece this swipe acts on has locked or been replaced: ignore the rest of the swipe. */
  stop() { this.stopped = true }
  get done() { return this.stopped }

  /** Actions to apply now that the finger is at `point`. */
  move(point: SwipePoint, time: number): GameAction[] {
    this.samples.push({ ...point, t: time })
    while (this.samples.length > 2 && time - this.samples[1].t > FLICK_WINDOW_MS) this.samples.shift()
    const dx = point.x - this.start.x
    const dy = point.y - this.start.y
    this.travel = Math.max(this.travel, Math.abs(dx), Math.abs(dy))
    if (this.stopped) return []
    if (!this.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.min(TAP_TRAVEL, this.cell * 0.6)) return []
      this.axis = Math.abs(dx) > Math.abs(dy) ? 'sideways' : dy > 0 ? 'down' : 'up'
    }
    // B-057: an upward start does nothing until the finger lifts, so a swipe whose sideways travel
    // then outweighs its upward travel becomes a sideways swipe (a quick thumb often arcs up first).
    if (this.axis === 'up' && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= Math.min(TAP_TRAVEL, this.cell * 0.6)) this.axis = 'sideways'
    if (this.axis === 'sideways') {
      const target = Math.sign(dx) * Math.floor(Math.abs(dx) / this.cell + STEP_LEAD)
      const step = target - this.columns
      this.columns = target
      return Array<GameAction>(Math.abs(step)).fill(step < 0 ? 'moveLeft' : 'moveRight')
    }
    if (this.axis === 'down') {
      const target = Math.max(0, Math.floor(dy / this.cell + STEP_LEAD))
      const step = target - this.rows
      if (step <= 0) return []
      this.rows = target
      return Array<GameAction>(step).fill('softDrop')
    }
    return []
  }

  /** Actions to apply when the finger lifts at `point`. */
  end(point: SwipePoint, time: number): GameAction[] {
    const actions = this.move(point, time)
    if (this.stopped) return actions
    this.stopped = true
    if (this.travel < TAP_TRAVEL && this.axis === null) return [this.start.x < this.board.left + this.board.width / 2 ? 'rotateCounterclockwise' : 'rotateClockwise']
    const { vx, vy } = this.velocity()
    // B-057: only a mostly upward flick hard drops, not a sideways one that also rises.
    if (this.axis === 'up') return point.y - this.start.y < -UP_SWIPE || (-vy > FLICK_SPEED && -vy > Math.abs(vx)) ? [...actions, 'hardDrop'] : actions
    if (this.axis === 'down' && vy > FLICK_SPEED) return [...actions, 'hardDrop']
    if (this.axis === 'sideways' && Math.abs(vx) > FLICK_SPEED) return [...actions, ...Array<GameAction>(10).fill(vx < 0 ? 'moveLeft' : 'moveRight')]
    return actions
  }

  /** Finger speed over the last moments before release (px/ms). */
  private velocity() {
    const last = this.samples[this.samples.length - 1]
    const first = this.samples.find(sample => last.t - sample.t <= FLICK_WINDOW_MS) ?? last
    const dt = last.t - first.t
    if (dt < 8) return { vx: 0, vy: 0 }
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt }
  }
}
