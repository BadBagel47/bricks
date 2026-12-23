import { advanceGame, createGame, dispatch } from '../engine/index.ts'
import type { GameAction, GameState, Transition } from '../engine/index.ts'
import { BattleGame } from '../engine/battle.ts'
import { botRandom, botStyle, chooseTarget, nextStep } from '../engine/bot.ts'
import type { BotTarget } from '../engine/bot.ts'
import { snapshotContent } from '../multiplayer/game-snapshot.ts'
import { framedMode, matchOptions } from '../multiplayer/modes.ts'
import { presetRules } from '../play-rules.ts'
import { parseMessage } from './protocol.ts'
import type { BoardMessage, NetSettings } from './protocol.ts'
import type { KitMessage, KitPeer, KitRoom } from './kit-types.ts'

/**
 * F-098: a practice match against the computer. It stands in for the network room, so the 2 Players
 * match screen, Battle rows and results work unchanged; it runs on this device and needs no server.
 * The bot plays the same pieces (same seed) and sends what a second player would send.
 */
export const BOT_ID = 'computer'
export const PLAYER_ID = 'you'
const TICK_MS = 16
const BOARD_SPACING_MS = 100

export interface BotRound { readonly round: number; readonly seed: number; readonly startsAt: number; readonly settings: NetSettings }

export class BotRoom implements KitRoom {
  readonly code = 'PRACTICE'
  readonly me = PLAYER_ID
  readonly room = null
  readonly isHost = true
  readonly isOwner = true
  readonly players = []
  readonly status = 'open'
  readonly inviteKeys = null
  private readonly listeners = { message: new Set<(message: KitMessage) => void>(), peer: new Set<(peer: KitPeer) => void>() }
  private readonly round: BotRound
  private readonly style
  private readonly random
  private readonly battle: BattleGame | null
  private game: GameState
  private target: BotTarget | null = null
  private pieceIndex = -1
  private nextStepAt = 0
  private last: number | null = null
  private seq = 0
  private fingerprint = ''
  private sentAt = -Infinity
  private attacks = 0
  private done = false
  /** Score Duel: the player's final score once they are out; the bot stops as soon as it is ahead. */
  private playerScore: number | null = null
  private timer: ReturnType<typeof setInterval> | undefined
  /** F-100 Race: the player's lines when their game ended. */
  private playerLines: number | null = null
  /** The player's last board (encoded), as sent to the bot. */
  playerBoard: string | null = null
  private readonly clock: () => number

  readonly practiceLevel: number
  constructor(round: BotRound, level: number, options: { now?: () => number; autoRun?: boolean } = {}) {
    this.practiceLevel = level
    this.round = round
    this.style = botStyle(level)
    this.random = botRandom(round.seed ^ 0x5bd1e995)
    this.clock = options.now ?? Date.now
    this.game = createGame({ seed: round.seed, startLevel: round.settings.startLevel, holdEnabled: round.settings.rules === 'modern', hardDropEnabled: true, rules: presetRules(round.settings.rules) })
    // F-100: every mode but Score Duel is frame-clocked, with the mode's own options.
    this.battle = framedMode(round.settings.mode) ? new BattleGame(this.game, round.seed, 'host', matchOptions(round.settings)) : null
    if (options.autoRun !== false) this.timer = setInterval(() => this.tick(this.clock()), TICK_MS)
  }

  serverNow() { return this.clock() }
  /** The bot's game (tests). */
  get state() { return this.game }

  on(type: string, fn: (value: never) => void): () => void {
    const set = (this.listeners as Record<string, Set<(value: never) => void>>)[type]
    if (!set) return () => {}
    set.add(fn)
    return () => { set.delete(fn) }
  }

  send(data: unknown): boolean {
    const message = parseMessage(data)
    // F-099: the player's last board, for Evolve (how close a Battle winner came to the top).
    if (message?.t === 'board') this.playerBoard = message.board
    if (!message || this.done) return true
    const mode = this.round.settings.mode
    if (message.t === 'attack' && this.battle && mode === 'battle') this.battle.receive(message.total)
    else if (message.t === 'board' && message.status === 'gameOver') {
      if (this.battle) { this.battle.opponentEnded = true; this.playerLines = message.lines }
      if (mode === 'score-duel') this.playerScore = message.score
    } else if (message.t === 'finish' && this.battle && mode !== 'blitz') {
      // Battle and Rising: the player is out, so the bot has outlasted them; it stops at once (and after them).
      // Race: the player either reached the target first (the bot is beaten) or topped out (the bot outlasted them).
      const beaten = mode === 'race' && (this.playerLines ?? 0) >= this.round.settings.target
      this.apply(beaten ? this.battle.end('beaten', this.frame(this.clock())) : this.battle.stop(message.frame))
      this.finish(this.battle.endedFrame ?? this.frame(this.clock()))
    } else if (message.t === 'quit') this.stop()
    return true
  }

  setData() { return undefined }
  start() { return undefined }
  cancelStart() { return undefined }
  end() { return undefined }
  handover() { return undefined }
  leave() { this.stop() }
  disconnect() { this.stop() }
  stop() { this.done = true; clearInterval(this.timer) }

  private frame(now: number) { return Math.max(0, Math.floor((now - this.round.startsAt) * 60 / 1000)) }

  private emit(data: unknown) {
    for (const fn of [...this.listeners.message]) fn({ from: BOT_ID, data })
  }

  private sendBoard(final: boolean) {
    const content = snapshotContent(this.game)
    const message: BoardMessage = { t: 'board', round: this.round.round, seq: ++this.seq, ...content, ...(final ? { status: 'gameOver' as const } : {}) }
    this.fingerprint = JSON.stringify(content)
    this.emit(message)
  }

  /** The bot's game ends: its last board and, in Battle, its finish. */
  private finish(frame: number) {
    if (this.done) return
    this.sendAttacks()
    this.sendBoard(true)
    if (this.battle) {
      const b = this.battle
      this.emit({ t: 'finish', round: this.round.round, frame: b.endedFrame ?? frame, sent: b.produced, received: b.received, applied: b.applied, cancelled: b.cancelled })
    }
    this.stop()
  }

  private sendAttacks() {
    if (this.battle && this.battle.produced > this.attacks) {
      this.attacks = this.battle.produced
      this.emit({ t: 'attack', round: this.round.round, total: this.attacks })
    }
  }

  private apply(transition: Transition) { this.game = transition.state }

  private act(action: GameAction): boolean {
    const before = this.game
    this.apply(this.battle ? this.battle.action(action) : dispatch(this.game, action))
    return this.game !== before
  }

  /** One step of the bot's game up to `now`. */
  tick(now: number) {
    if (this.done || now < this.round.startsAt) return
    if (this.battle) this.apply(this.battle.advanceTo(this.frame(now)))
    else {
      if (this.last !== null) this.apply(advanceGame(this.game, now - this.last))
      this.last = now
    }
    if (this.game.status === 'playing' && this.game.active) {
      const index = this.game.randomizer.index
      if (index !== this.pieceIndex) {
        this.pieceIndex = index
        this.target = chooseTarget(this.game, this.style, this.random)
        this.nextStepAt = now + this.style.thinkMs
      }
      if (this.target && now >= this.nextStepAt) {
        const step = nextStep(this.game, this.target)
        if (step && !this.act(step)) this.target = chooseTarget(this.game, this.style, this.random)
        if (step === 'hold') this.pieceIndex = this.game.randomizer.index
        this.nextStepAt = now + this.style.stepMs
      }
    }
    this.sendAttacks()
    if (this.game.status === 'gameOver') { this.finish(this.frame(now)); return }
    if (this.playerScore !== null && this.game.score > this.playerScore) { this.finish(this.frame(now)); return }
    const fingerprint = JSON.stringify(snapshotContent(this.game))
    if (fingerprint !== this.fingerprint && now - this.sentAt >= BOARD_SPACING_MS) { this.sentAt = now; this.sendBoard(false) }
  }
}
