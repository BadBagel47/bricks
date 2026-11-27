import type { Voices } from '../audio/voices.ts'

/**
 * Proposals for softer move and rotate sounds (owner, 2026-11-25: "lite mer dämpade"), and since
 * 2026-11-26 a softer hard drop for each ("prova att även dämpa ljudet för en hårt släppt bit").
 * Not used by the game; the owner listens in docs/sfx/player.html and picks one.
 * `p` scales the pitch (the player's optional small variation per press).
 */
export interface SoundProposal {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly move: (v: Voices, t: number, p: number) => void
  readonly rotate: (v: Voices, t: number, p: number) => void
  readonly hardDrop: (v: Voices, t: number) => void
}

export const PROPOSALS: readonly SoundProposal[] = [
  {
    // The sounds the game had before Soft click went in (2026-11-26), kept for comparison.
    id: 'current', name: 'Original', description: 'Spelets första ljud. I spelet: Sound set → Original.',
    move: (v, t) => v.tone({ t, dur: 0.035, f: 1046, wave: 'p50', vol: 0.08, a: 0.001, rel: 0.02 }),
    rotate: (v, t) => v.tone({ t, dur: 0.065, f: 740, f2: 1175, wave: 'p25', vol: 0.1, a: 0.002 }),
    hardDrop(v, t) {
      v.noise({ t, dur: 0.09, f: 3500, f2: 400, q: 1.2, vol: 0.2 })
      v.tone({ t: t + 0.07, dur: 0.18, f: 170, f2: 42, wave: 'tri', vol: 0.5, a: 0.001, dec: 0.04 })
      v.noise({ t: t + 0.07, dur: 0.14, type: 'lowpass', f: 700, vol: 0.22 })
    },
  },
  {
    id: 'muted', name: 'Dämpat original', description: 'I spelet: Sound set → Muted. Samma idé som originalet, men en mjukare ton (triangel), lägre och tystare. Hård drop: samma duns utan det höga suset.',
    move: (v, t, p) => v.tone({ t, dur: 0.03, f: 523 * p, wave: 'tri', vol: 0.07, a: 0.001, rel: 0.02 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.055, f: 370 * p, f2: 587 * p, wave: 'tri', vol: 0.065, a: 0.002 }),
    // Today's drop without the high whoosh: a shorter, lower and quieter thud.
    hardDrop(v, t) {
      v.noise({ t, dur: 0.05, type: 'lowpass', f: 1400, f2: 400, vol: 0.06 })
      v.tone({ t: t + 0.03, dur: 0.14, f: 150, f2: 50, wave: 'tri', vol: 0.3, a: 0.001, dec: 0.04 })
      v.noise({ t: t + 0.03, dur: 0.1, type: 'lowpass', f: 500, vol: 0.1 })
    },
  },
  {
    id: 'soft-click', name: 'Mjukt klick', description: 'I spelet: Sound set → Soft. Ren sinuston, kort och rund. Vridningen glider lite uppåt. Hård drop: en rund, låg duns.',
    move: (v, t, p) => v.tone({ t, dur: 0.028, f: 620 * p, wave: 'sine', vol: 0.06, a: 0.001, rel: 0.018 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.045, f: 520 * p, f2: 700 * p, lin: true, wave: 'sine', vol: 0.06, a: 0.002, rel: 0.025 }),
    // A round, low sine thump with a faint swish before it.
    hardDrop(v, t) {
      v.noise({ t, dur: 0.05, type: 'bandpass', f: 1200, f2: 350, q: 1.5, vol: 0.08 })
      v.tone({ t: t + 0.035, dur: 0.15, f: 140, f2: 55, wave: 'sine', vol: 0.24, a: 0.002, dec: 0.05 })
    },
  },
  {
    id: 'wood', name: 'Trä', description: 'Ett lågt, torrt knack som en träbit. Vridningen glider lite uppåt. Hård drop: ett dovt knack, som en träkloss mot ett bord.',
    move(v, t, p) {
      v.tone({ t, dur: 0.024, f: 392 * p, wave: 'tri', vol: 0.11, a: 0.001, dec: 0.01, sus: 0.25, rel: 0.012 })
      v.noise({ t, dur: 0.016, type: 'lowpass', f: 1800, vol: 0.035 })
    },
    rotate(v, t, p) {
      v.tone({ t, dur: 0.03, f: 330 * p, f2: 440 * p, wave: 'tri', vol: 0.11, a: 0.001, dec: 0.012, sus: 0.3, rel: 0.012 })
      v.noise({ t, dur: 0.02, type: 'lowpass', f: 2200, vol: 0.035 })
    },
    // A dull knock, like a wooden block set down on a table.
    hardDrop(v, t) {
      v.tone({ t, dur: 0.14, f: 196, f2: 110, wave: 'tri', vol: 0.45, a: 0.001, dec: 0.03, sus: 0.35, rel: 0.05 })
      v.noise({ t, dur: 0.035, type: 'lowpass', f: 900, vol: 0.1 })
    },
  },
  {
    id: 'felt', name: 'Filt', description: 'Ingen ton alls, bara en mjuk dunsning. Vridningen är ett kort svisch. Hård drop: en mjuk landning, nästan bara luft.',
    move: (v, t) => v.noise({ t, dur: 0.03, type: 'bandpass', f: 900, q: 2, vol: 0.75 }),
    rotate: (v, t) => v.noise({ t, dur: 0.055, type: 'bandpass', f: 700, f2: 1500, q: 3, vol: 0.8 }),
    // A soft landing on cloth: muffled noise and a faint low thud.
    hardDrop(v, t) {
      v.noise({ t, dur: 0.14, type: 'lowpass', f: 600, f2: 150, vol: 0.35 })
      v.tone({ t, dur: 0.12, f: 90, f2: 45, wave: 'sine', vol: 0.2, a: 0.003 })
    },
  },
  {
    id: 'bubble', name: 'Bubbla', description: 'Sinuston som droppar lite nedåt när biten flyttas och stiger när den vrids. Hård drop: en ton som faller och slutar i ett mjukt plopp.',
    move: (v, t, p) => v.tone({ t, dur: 0.035, f: 700 * p, f2: 560 * p, wave: 'sine', vol: 0.055, a: 0.002, rel: 0.02 }),
    rotate: (v, t, p) => v.tone({ t, dur: 0.055, f: 480 * p, f2: 720 * p, wave: 'sine', vol: 0.06, a: 0.004, rel: 0.03 }),
    // A falling bubble tone that ends in a soft low plop.
    hardDrop(v, t) {
      v.tone({ t, dur: 0.08, f: 520, f2: 160, wave: 'sine', vol: 0.07, a: 0.003 })
      v.tone({ t: t + 0.06, dur: 0.12, f: 120, f2: 55, wave: 'sine', vol: 0.26, a: 0.002, dec: 0.04 })
    },
  },
]
