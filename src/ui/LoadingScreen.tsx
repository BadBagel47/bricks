/** Web basics (punkt 1.6): while a screen loads, three bricks bounce in turn instead of a bare "Loading…". */
export function LoadingScreen() {
  return <main className="shell loading-screen">
    <span className="loading-tiles" aria-hidden="true">{[0, 1, 2].map(index => <span key={index} className="brand-tile" />)}</span>
    <p role="status">Loading…</p>
  </main>
}
