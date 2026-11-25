import { useEffect } from 'react'
import type { RefObject } from 'react'

/**
 * F-066: on the start screen, the result screens and the pause dialog the large yellow highlight
 * marks the selected choice: the arrow keys move it, Enter or Space chooses it. Choices are the
 * elements marked `data-choice` inside the container (in reading order); the highlight starts on
 * the one marked `data-choice-default`, otherwise the first. `guardMs`: right after a game ends,
 * Enter and Space count only after this time, and never a held (repeated) key (B-006, B-014).
 */
export function useChoiceKeys(container: RefObject<HTMLElement | null>, { guardMs = 0, active = true }: { guardMs?: number; active?: boolean } = {}) {
  useEffect(() => {
    const root = container.current
    if (!active || !root) return
    const openedAt = performance.now()
    // F-071: `data-choice` may give a number to order the loop differently from the page.
    const order = (el: HTMLElement) => Number(el.dataset.choice) || 0
    const choices = () => [...root.querySelectorAll<HTMLElement>('[data-choice]')].filter((el) => !(el as HTMLButtonElement).disabled).sort((a, b) => order(a) - order(b))
    const selected = () => choices().findIndex((el) => el.hasAttribute('data-selected'))
    const select = (index: number, focus: boolean) => {
      const list = choices()
      if (!list.length) return
      const target = list[(index + list.length) % list.length]
      for (const el of list) el.toggleAttribute('data-selected', el === target)
      if (focus) target.focus()
    }
    const initial = choices().findIndex((el) => el.hasAttribute('data-choice-default'))
    select(Math.max(0, initial), false)

    // Keys typed into another control (a switch, a field, a capture) keep their own meaning.
    const ours = (target: EventTarget | null) => {
      const el = target as HTMLElement | null
      return !el || el === document.body || el.matches('h1, h2, [role=dialog], main, section, [data-choice]') || !el.matches('input, select, textarea, button, a, [contenteditable]')
    }
    function onKeyDown(event: KeyboardEvent) {
      if (!root?.isConnected || !ours(event.target)) return
      const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0
      if (step) {
        event.preventDefault(); event.stopImmediatePropagation()
        select(Math.max(0, selected()) + step, true)
        return
      }
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault(); event.stopImmediatePropagation()
      if (event.repeat || performance.now() - openedAt < guardMs) return
      // Shift is passed on (F-070: Shift+Enter on Settings shows every setting).
      choices()[Math.max(0, selected())]?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: event.shiftKey }))
    }
    // A focused button would also act on Space when the key is released; that is handled above.
    function onKeyUp(event: KeyboardEvent) { if (event.key === ' ' && ours(event.target) && (event.target as HTMLElement | null)?.hasAttribute?.('data-choice')) event.preventDefault() }
    // Moving the focus with Tab (or a click) moves the highlight too, so Enter chooses what is focused.
    function onFocusIn(event: FocusEvent) {
      const index = choices().indexOf(event.target as HTMLElement)
      if (index >= 0) select(index, false)
    }
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    root.addEventListener('focusin', onFocusIn)
    return () => { window.removeEventListener('keydown', onKeyDown, true); window.removeEventListener('keyup', onKeyUp, true); root.removeEventListener('focusin', onFocusIn); for (const el of choices()) el.removeAttribute('data-selected') }
  }, [container, guardMs, active])
}
