import { useEffect } from 'react'
import type { RefObject } from 'react'

/** The parts of Settings that up and down move between; anything else focusable is a row on its own. */
const ROW = '.segmented, .toggle-row, .audio-volume, .stepper-row, .binding-row'

function visible(el: HTMLElement) { return el.offsetParent !== null || el.getClientRects().length > 0 }

/** Rows in reading order, each with the element that takes the focus when the row is reached. */
function rows(root: HTMLElement): { row: HTMLElement; entry: HTMLElement }[] {
  const seen = new Set<HTMLElement>(), list: { row: HTMLElement; entry: HTMLElement }[] = []
  for (const el of root.querySelectorAll<HTMLElement>('button:not(:disabled), input:not([type=hidden]):not(:disabled)')) {
    if (!visible(el)) continue
    const row = (el.closest(ROW) as HTMLElement | null) ?? el
    if (seen.has(row)) continue
    seen.add(row)
    const entry = row.querySelector<HTMLElement>('[role=radio][aria-checked=true]') ?? row.querySelector<HTMLElement>('input, button:not(:disabled)') ?? el
    list.push({ row, entry: row.matches('input, button') ? row : entry })
  }
  return list
}

/**
 * F-071: Settings with the arrow keys: up and down move between settings; left and right change
 * the one in focus (choices with two or three parts, switches off and on, the starting level,
 * volume) or move between the keys of an action. Enter and Space work as on any button.
 * `paused`: while a key or button is being chosen, every key belongs to that.
 */
export function useSettingsKeys(container: RefObject<HTMLElement | null>, { active, paused }: { active: boolean; paused: boolean }) {
  useEffect(() => {
    const root = container.current
    if (!active || paused || !root) return
    function onKeyDown(event: KeyboardEvent) {
      if (!root || event.altKey || event.ctrlKey || event.metaKey) return
      const focused = document.activeElement as HTMLElement | null
      if (focused && focused !== document.body && !root.contains(focused)) return
      const list = rows(root)
      if (!list.length) return
      const at = focused ? list.findIndex(({ row }) => row === focused || row.contains(focused)) : -1
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault(); event.stopImmediatePropagation()
        const next = at < 0 ? (event.key === 'ArrowDown' ? 0 : list.length - 1) : Math.min(list.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)))
        list[next].entry.focus()
        list[next].entry.scrollIntoView({ block: 'nearest' })
        return
      }
      if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || at < 0) return
      const row = list[at].row, right = event.key === 'ArrowRight'
      if (row.matches('.segmented') || (focused instanceof HTMLInputElement && (focused.type === 'range' || focused.type === 'text'))) return // they handle left and right themselves
      const toggle = row.querySelector<HTMLInputElement>('input[type=checkbox]')
      if (toggle) {
        event.preventDefault(); event.stopImmediatePropagation()
        if (toggle.checked !== right) toggle.click()
        toggle.focus()
        return
      }
      const buttons = [...row.querySelectorAll<HTMLButtonElement>('button')].filter(visible)
      if (row.matches('.stepper-row')) {
        event.preventDefault(); event.stopImmediatePropagation()
        const target = right ? buttons.at(-1) : buttons[0]
        if (target && !target.disabled) target.click()
        return
      }
      if (buttons.length > 1) {
        event.preventDefault(); event.stopImmediatePropagation()
        const index = buttons.indexOf(focused as HTMLButtonElement)
        buttons[Math.min(buttons.length - 1, Math.max(0, index + (right ? 1 : -1)))].focus()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [container, active, paused])
}
