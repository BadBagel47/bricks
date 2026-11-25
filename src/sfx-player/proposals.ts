import { scheduleEffect } from '../audio/effects.ts'
import type { Voices } from '../audio/voices.ts'

/**
 * Proposals for softer move and rotate sounds (owner, 2026-11-25: "lite mer dämpade").
 * Not used by the game; the owner listens in docs/sfx/player.html and picks one.
 * `p` scales the pitch (the player's optional small variation per press).
 */
export interface SoundProposal {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly move: (v: Voices, t: number, p: number) => void
  readonly rotate: (v: Voices, t: number, p: number) => void
}

export const PROPOSALS: readonly SoundProposal[] = [
  {
    id: 'current', name: 'Nuvarande', description: 'Dagens ljud i spelet, för jämförelse.',
    move: (v, t) => scheduleEffect(v, 'move', t),
    rotate: (v, t) => scheduleEffect(v, 'rotate', t),
  },
  {
    id: 'muted', name: 'Dämpat original', description: 'Samma idé som i dag, men en mjukare ton (triangel), lägre och tystare.',
    move: (v, t, p) => v.tone({ t, dur: 0.03, f: 523 * p, wave: 'tri', vol: 0.07, a: 0.001, rel: 0.02 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.055, f: 370 * p, f2: 587 * p, wave: 'tri', vol: 0.065, a: 0.002 }),
  },
  {
    id: 'soft-click', name: 'Mjukt klick', description: 'Ren sinuston, kort och rund. Vridningen glider lite uppåt.',
    move: (v, t, p) => v.tone({ t, dur: 0.028, f: 620 * p, wave: 'sine', vol: 0.06, a: 0.001, rel: 0.018 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.045, f: 520 * p, f2: 700 * p, lin: true, wave: 'sine', vol: 0.06, a: 0.002, rel: 0.025 }),
  },
  {
    id: 'wood', name: 'Trä', description: 'Ett lågt, torrt knack som en träbit. Vridningen glider lite uppåt.',
    move(v, t, p) {
      v.tone({ t, dur: 0.024, f: 392 * p, wave: 'tri', vol: 0.11, a: 0.001, dec: 0.01, sus: 0.25, rel: 0.012 })
      v.noise({ t, dur: 0.016, type: 'lowpass', f: 1800, vol: 0.035 })
    },
    rotate(v, t, p) {
      v.tone({ t, dur: 0.03, f: 330 * p, f2: 440 * p, wave: 'tri', vol: 0.11, a: 0.001, dec: 0.012, sus: 0.3, rel: 0.012 })
      v.noise({ t, dur: 0.02, type: 'lowpass', f: 2200, vol: 0.035 })
    },
  },
  {
    id: 'felt', name: 'Filt', description: 'Ingen ton alls, bara en mjuk dunsning. Vridningen är ett kort svisch.',
    move: (v, t) => v.noise({ t, dur: 0.03, type: 'bandpass', f: 900, q: 2, vol: 0.75 }),
    rotate: (v, t) => v.noise({ t, dur: 0.055, type: 'bandpass', f: 700, f2: 1500, q: 3, vol: 0.8 }),
  },
  {
    id: 'bubble', name: 'Bubbla', description: 'Sinuston som droppar lite nedåt när biten flyttas och stiger när den vrids.',
    move: (v, t, p) => v.tone({ t, dur: 0.035, f: 700 * p, f2: 560 * p, wave: 'sine', vol: 0.055, a: 0.002, rel: 0.02 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.055, f: 480 * p, f2: 720 * p, wave: 'sine', vol: 0.06, a: 0.004, rel: 0.03 }),
  },
]
