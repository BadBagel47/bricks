import { useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'

/**
 * F-102 (owner, 2026-12-22): 1 Player's modes on the start screen. The chosen Blitz or Rising shows a
 * small cycle symbol on the right (its name stays centred); tapping it again steps through its choices
 * (time or pace). Switching to a mode keeps its last choice.
 */
export interface SoloModeChoice<T extends string> {
  readonly value: T
  readonly label: string
  /** Blitz and Rising: the current choice, e.g. "3 min" (read out with the name). */
  readonly choice?: string
}

export function SoloModeRow<T extends string>({ value, options, onSelect, onCycle }: { value: T; options: readonly SoloModeChoice<T>[]; onSelect: (value: T) => void; onCycle: (value: T) => void }) {
  // The symbol turns a quarter for every step, so a change is seen as well as read.
  const [turns, setTurns] = useState(0)
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    onSelect(options[next].value)
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=radio]')[next]?.focus()
  }
  const selected = Math.max(0, options.findIndex(option => option.value === value))
  return <div className="segmented solo-modes" role="radiogroup" aria-label="1 Player mode" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, '--n': options.length, '--i': selected } as CSSProperties}>
    <span className="seg-thumb" aria-hidden="true" />
    {options.map((option, index) => {
      const chosen = option.value === value
      return <button key={option.value} type="button" role="radio" aria-checked={chosen} tabIndex={chosen ? 0 : -1}
        aria-label={option.choice ? `${option.label}, ${option.choice}` : option.label}
        onClick={() => { if (chosen && option.choice) { onCycle(option.value); setTurns(value => value + 1) } else onSelect(option.value) }}
        onKeyDown={(event) => move(event, index)}>
        {option.label}
        {chosen && option.choice && <svg className="cycle-icon" viewBox="0 0 24 24" aria-hidden="true" style={{ '--turns': turns } as CSSProperties}><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></svg>}
      </button>
    })}
  </div>
}

/** F-102: a text that slides the old value up and out and the new one in from below when it changes. */
export function SwapText({ text, id }: { text: string; id?: string }) {
  // The previous value is kept while it slides out (derived during render, React's pattern for it).
  const [shown, setShown] = useState({ text, previous: null as string | null, key: 0 })
  if (shown.text !== text) setShown({ text, previous: shown.text, key: shown.key + 1 })
  return <span className="swap-text" id={id}>
    {shown.previous !== null && <span key={`old-${shown.key}`} className="swap-old" aria-hidden="true">{shown.previous}</span>}
    <span key={`new-${shown.key}`} className={shown.key ? 'swap-new' : undefined}>{text}</span>
  </span>
}
