export const INPUT_ACTIONS = [
  'moveLeft', 'moveRight', 'softDrop', 'rotateCounterclockwise',
  'rotateClockwise', 'hardDrop', 'hold', 'pause',
] as const

export type InputAction = (typeof INPUT_ACTIONS)[number]
/** F-065: an optional second key per action (null when none). */
export type SecondKeys = Record<InputAction, string | null>
/** The first key of each action, plus the second keys (F-065). */
export type KeyboardBindings = Record<InputAction, string> & { readonly second: SecondKeys }
export type KeySlot = 0 | 1

const NO_SECOND: SecondKeys = { moveLeft: null, moveRight: null, softDrop: null, rotateCounterclockwise: null, rotateClockwise: null, hardDrop: null, hold: null, pause: null }
/** F-065 (owner, 2026-11-21): ↑ also rotates clockwise and Shift also holds, as in most modern games. */
const DEFAULT_SECOND: SecondKeys = { ...NO_SECOND, rotateClockwise: 'ArrowUp', hold: 'ShiftLeft' }

export const DEFAULT_BINDINGS: KeyboardBindings = {
  moveLeft: 'ArrowLeft',
  moveRight: 'ArrowRight',
  softDrop: 'ArrowDown',
  rotateCounterclockwise: 'KeyZ',
  rotateClockwise: 'KeyX',
  hardDrop: 'Space',
  hold: 'KeyC',
  pause: 'KeyP',
  second: DEFAULT_SECOND,
}

/** The left and right Shift, Ctrl, Alt and Meta keys count as one key each. */
export function normalizeCode(code: string): string {
  const pairs: Record<string, string> = { ShiftRight: 'ShiftLeft', ControlRight: 'ControlLeft', AltRight: 'AltLeft', MetaRight: 'MetaLeft' }
  return pairs[code] ?? code
}

/** The key in a slot (0 = first, 1 = second). */
export function boundKey(bindings: KeyboardBindings, action: InputAction, slot: KeySlot): string | null {
  return slot === 0 ? bindings[action] : bindings.second[action]
}

export const ACTION_LABELS: Record<InputAction, string> = {
  moveLeft: 'Move left',
  moveRight: 'Move right',
  softDrop: 'Soft drop',
  rotateCounterclockwise: 'Rotate counterclockwise',
  rotateClockwise: 'Rotate clockwise',
  hardDrop: 'Hard drop',
  hold: 'Hold',
  pause: 'Pause',
}

export function actionForCode(bindings: KeyboardBindings, code: string): InputAction | undefined {
  const key = normalizeCode(code)
  return INPUT_ACTIONS.find((action) => bindings[action] === key) ?? INPUT_ACTIONS.find((action) => bindings.second?.[action] === key)
}

export function remapKey(bindings: KeyboardBindings, action: InputAction, code: string, slot: KeySlot = 0): KeyboardBindings {
  const key = normalizeCode(code)
  if (!key || key === 'Escape' || key === 'Tab') throw new RangeError('Choose a usable key')
  const taken = INPUT_ACTIONS.flatMap((other) => ([0, 1] as const).filter((s) => !(other === action && s === slot) && boundKey(bindings, other, s) === key).map(() => other))
  if (taken.length) throw new RangeError(`${keyLabel(key)} is already assigned to ${ACTION_LABELS[taken[0]].toLowerCase()}`)
  return slot === 0 ? { ...bindings, [action]: key } : { ...bindings, second: { ...bindings.second, [action]: key } }
}

/** F-065: removes an action's second key. */
export function clearSecondKey(bindings: KeyboardBindings, action: InputAction): KeyboardBindings {
  return { ...bindings, second: { ...bindings.second, [action]: null } }
}

export function parseBindings(serialized: string | null): KeyboardBindings {
  try {
    const saved: unknown = JSON.parse(serialized ?? 'null')
    if (!saved || typeof saved !== 'object') return { ...DEFAULT_BINDINGS }
    const candidate = saved as Record<string, unknown>
    const usable = (code: unknown): code is string => typeof code === 'string' && code !== '' && code !== 'Escape' && code !== 'Tab'
    const first = { ...DEFAULT_BINDINGS } as Record<InputAction, string>
    for (const action of INPUT_ACTIONS) {
      const code = candidate[action]
      if (usable(code)) first[action] = normalizeCode(code)
    }
    // Restore a complete usable map if corrupt/partial data assigns a key twice.
    if (new Set(INPUT_ACTIONS.map((action) => first[action])).size !== INPUT_ACTIONS.length) return { ...DEFAULT_BINDINGS }
    // F-065: saved second keys; keys saved before second keys existed get ↑ and Shift where those are free.
    const saved2 = candidate.second && typeof candidate.second === 'object' ? candidate.second as Record<string, unknown> : null
    const used = new Set(INPUT_ACTIONS.map((action) => first[action]))
    const second = { ...NO_SECOND }
    for (const action of INPUT_ACTIONS) {
      const code = saved2 ? saved2[action] : DEFAULT_SECOND[action]
      if (usable(code) && !used.has(normalizeCode(code))) { second[action] = normalizeCode(code); used.add(normalizeCode(code)) }
    }
    return { ...first, second }
  } catch {
    return { ...DEFAULT_BINDINGS }
  }
}

export function keyLabel(code: string): string {
  const arrows: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowDown: '↓', ArrowUp: '↑', Space: 'Space', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', MetaLeft: 'Meta' }
  if (arrows[code]) return arrows[code]
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return code
}

export function isRepeatable(action: InputAction): boolean {
  return action === 'moveLeft' || action === 'moveRight' || action === 'softDrop'
}
