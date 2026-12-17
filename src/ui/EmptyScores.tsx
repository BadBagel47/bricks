import type { ReactNode } from 'react'

/** F-093: an empty high-score list keeps the shape of a list (three dimmed places), with what to do next. */
export function EmptyScores({ children }: { children?: ReactNode }) {
  return <div className="empty-scores">
    <ol className="empty-ranks" aria-hidden="true">{[1, 2, 3].map(rank => <li key={rank}><span className="empty-rank">{rank}</span><span className="empty-line" /></li>)}</ol>
    <p>No scores yet.</p>
    {children}
  </div>
}
