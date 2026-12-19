import { keyLabel } from '../input/keyboard.ts'

/**
 * WEB 4 (punkt 1.2): arrow keys and other symbols are drawn as small SVG icons centred on the text,
 * not as text characters, which sit at different heights in Android's, iPhone's and computers' fonts.
 */
const ARROWS: Record<string, string> = {
  ArrowLeft: 'M19 12H5M11 6l-6 6 6 6', ArrowRight: 'M5 12h14M13 6l6 6-6 6',
  ArrowUp: 'M12 19V5M6 11l6-6 6 6', ArrowDown: 'M12 5v14M6 13l6 6 6-6',
}

/** A key's name: an arrow icon for the arrow keys, otherwise the key's label (A, Space, Shift …). */
export function KeyName({ code }: { code: string }) {
  const path = ARROWS[code]
  return path ? <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg> : <>{keyLabel(code)}</>
}

/** Rotate symbols (↺ ↻) as icons, the same arcs as on the touch buttons. */
export function RotateIcon({ clockwise }: { clockwise: boolean }) {
  return <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true">{clockwise ? <><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v5h-5" /></> : <><path d="M4 12a8 8 0 1 0 2.6-5.9" /><path d="M4 4v5h5" /></>}</svg>
}

/** The × that removes something, as an icon. */
export function CrossIcon() {
  return <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
}
