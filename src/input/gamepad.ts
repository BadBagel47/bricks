import { INPUT_ACTIONS } from './keyboard.ts'
import type { InputAction } from './keyboard.ts'

export type GamepadBindings = Record<InputAction, number>
export interface GamepadSnapshot {
  readonly buttons: readonly { readonly pressed: boolean; readonly value?: number }[]
  readonly axes: readonly number[]
}

export const DEFAULT_GAMEPAD_BINDINGS: GamepadBindings = {
  moveLeft: 14,
  moveRight: 15,
  softDrop: 13,
  rotateCounterclockwise: 1,
  rotateClockwise: 0,
  hardDrop: 2,
  hold: 3,
  pause: 9,
}

export function parseGamepadBindings(serialized: string | null): GamepadBindings {
  try {
    const saved: unknown = JSON.parse(serialized ?? 'null')
    if (!saved || typeof saved !== 'object') return { ...DEFAULT_GAMEPAD_BINDINGS }
    const candidate = saved as Record<string, unknown>
    const result = { ...DEFAULT_GAMEPAD_BINDINGS }
    for (const action of INPUT_ACTIONS) {
      const button = candidate[action]
      if (typeof button === 'number' && Number.isInteger(button) && button >= 0 && button <= 31) result[action] = button
    }
    if (new Set(Object.values(result)).size !== INPUT_ACTIONS.length) return { ...DEFAULT_GAMEPAD_BINDINGS }
    return result
  } catch {
    return { ...DEFAULT_GAMEPAD_BINDINGS }
  }
}

export function remapGamepadButton(bindings: GamepadBindings, action: InputAction, button: number): GamepadBindings {
  if (!Number.isInteger(button) || button < 0 || button > 31) throw new RangeError('Choose a controller button from 1 to 32')
  const conflict = INPUT_ACTIONS.find((candidate) => candidate !== action && bindings[candidate] === button)
  if (conflict) throw new RangeError(`Button ${button + 1} is already assigned`)
  return { ...bindings, [action]: button }
}

export function gamepadActions(pad: GamepadSnapshot, bindings: GamepadBindings): Set<InputAction> {
  const active = new Set<InputAction>()
  for (const action of INPUT_ACTIONS) {
    const button = pad.buttons[bindings[action]]
    if (button && (button.pressed || (button.value ?? 0) >= 0.55)) active.add(action)
  }
  const horizontal = pad.axes[0] ?? 0
  const vertical = pad.axes[1] ?? 0
  if (horizontal <= -0.55) active.add('moveLeft')
  if (horizontal >= 0.55) active.add('moveRight')
  if (vertical >= 0.55) active.add('softDrop')
  return active
}

/** F-091: names of the standard controller layout (most controllers in browsers report it). */
const STANDARD_BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Left stick', 'Right stick', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home']
export function gamepadButtonLabel(button: number, standard = true): string {
  return (standard && STANDARD_BUTTONS[button]) || `Button ${button + 1}`
}
