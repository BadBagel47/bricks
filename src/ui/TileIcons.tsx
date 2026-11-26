/**
 * B-047: symbols drawn inside letter tiles. The "+" and "#" characters sit low in their font
 * (on the maths axis, below the middle of capitals), so the tiles draw them as centred icons.
 */
export function PlusIcon() {
  return <svg className="tile-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
}

export function HashIcon() {
  return <svg className="tile-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4.5 7.5 19.5M16.5 4.5l-2 15M5 9h15M4 15h15" /></svg>
}
