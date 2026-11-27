import { scheduleEffect } from '../audio/effects.ts'
import type { Voices } from '../audio/voices.ts'
import { VoicePool } from '../audio/web-voices.ts'
import { PROPOSALS } from './proposals.ts'
import type { SoundProposal } from './proposals.ts'

/** Owner test page for softer move and rotate sounds (docs/sfx/player.html). */
let context: AudioContext | null = null
let pool: VoicePool | null = null
let gain: GainNode | null = null
const volume = document.querySelector<HTMLInputElement>('#volume')!
const variation = document.querySelector<HTMLButtonElement>('#variation')!
const PICK_KEY = 'bricks-sfx-pick'
/** F-078: the sets the game offers under Settings → Sound set. */
const IN_GAME = new Set(['current', 'muted', 'soft-click'])

function audio(): { voices: Voices; now: number } | null {
  if (!context) {
    context = new AudioContext()
    const compressor = context.createDynamicsCompressor()
    compressor.threshold.value = -12; compressor.knee.value = 12; compressor.ratio.value = 3; compressor.attack.value = 0.003; compressor.release.value = 0.2
    compressor.connect(context.destination)
    gain = context.createGain(); gain.connect(compressor)
    pool = new VoicePool(context)
  }
  void context.resume()
  // The same curve as the game's Effects volume.
  gain!.gain.value = (Number(volume.value) / 100) ** 2 * 0.9
  const g = gain!, p = pool!
  return { voices: { tone: spec => p.tone(spec, g), noise: spec => p.noise(spec, g) }, now: context.currentTime + 0.03 }
}

const pitch = () => variation.getAttribute('aria-checked') === 'true' ? 1 + (Math.random() - 0.5) * 0.06 : 1

type Step = readonly [number, 'move' | 'rotate' | 'lock' | 'hardDrop']
/** A few seconds of play: moves, rotations, a lock (today's sound) and the proposal's hard drop. */
const SEQUENCE: readonly Step[] = [[0, 'move'], [0.13, 'move'], [0.26, 'move'], [0.5, 'rotate'], [0.75, 'move'], [0.88, 'move'], [1.15, 'rotate'], [1.32, 'rotate'], [1.7, 'lock'],
  [2.2, 'rotate'], [2.45, 'move'], [2.53, 'move'], [2.61, 'move'], [2.69, 'move'], [2.77, 'move'], [3.05, 'rotate'], [3.3, 'hardDrop']]
/** Holding a move button: the first step, a pause, then quick repeats. */
const HELD: readonly Step[] = [[0, 'move'], ...Array.from({ length: 9 }, (_, i) => [0.17 + i * 0.05, 'move'] as const)]

function play(proposal: SoundProposal, steps: readonly Step[]) {
  const a = audio(); if (!a) return
  for (const [at, kind] of steps) {
    if (kind === 'move' || kind === 'rotate') proposal[kind](a.voices, a.now + at, pitch())
    else if (kind === 'hardDrop') proposal.hardDrop(a.voices, a.now + at)
    else scheduleEffect(a.voices, kind, a.now + at)
  }
}

const list = document.querySelector('#proposals')!
const status = document.querySelector('#picked')!
function renderPick() {
  const pick = localStorage.getItem(PICK_KEY)
  for (const card of list.querySelectorAll<HTMLElement>('.sound')) {
    const on = card.dataset.id === pick
    card.classList.toggle('picked', on)
    const button = card.querySelector('.pick')!
    button.setAttribute('aria-pressed', String(on))
    button.textContent = on ? 'Valt' : 'Välj'
  }
  const proposal = PROPOSALS.find(p => p.id === pick)
  status.textContent = proposal ? `Ditt val: ${proposal.name}` : ''
}
for (const proposal of PROPOSALS) {
  const card = document.createElement('section')
  card.className = 'sound card'
  card.dataset.id = proposal.id
  card.setAttribute('aria-labelledby', `name-${proposal.id}`)
  card.innerHTML = `<div class="head"><h3 id="name-${proposal.id}"></h3>${IN_GAME.has(proposal.id) ? '<span class="chip">I spelet</span>' : ''}</div><p></p>
    <div class="buttons"><button type="button" data-play="move">Flytta</button><button type="button" data-play="rotate">Vrid</button><button type="button" data-play="drop">Hård drop</button><button type="button" data-play="held">Håll in</button><button type="button" data-play="sequence" class="primary">Spelsekvens</button></div>
    <button type="button" class="pick" aria-pressed="false">Välj</button>`
  card.querySelector('h3')!.textContent = proposal.name
  card.querySelector('p')!.textContent = proposal.description
  card.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest('button')
    if (!button) return
    if (button.classList.contains('pick')) { localStorage.setItem(PICK_KEY, proposal.id); renderPick(); return }
    const kind = button.dataset.play
    if (kind === 'move') play(proposal, [[0, 'move']])
    else if (kind === 'rotate') play(proposal, [[0, 'rotate']])
    else if (kind === 'drop') play(proposal, [[0, 'hardDrop']])
    else if (kind === 'held') play(proposal, HELD)
    else play(proposal, SEQUENCE)
  })
  list.append(card)
}
variation.addEventListener('click', () => variation.setAttribute('aria-checked', String(variation.getAttribute('aria-checked') !== 'true')))
renderPick()
