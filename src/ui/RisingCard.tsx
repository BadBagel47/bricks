/**
 * F-101 (owner, 2026-12-22): Rising's next row in seconds, how many more rows keep the hole where it is
 * (F-105: rows come in runs sharing a hole), and rows waiting for the next landing; beside the board in
 * 1 Player and 2 Players.
 */
export function RisingCard({ seconds, risen, run, waiting }: { seconds: number; risen: number; run: number; waiting: number }) {
  // The next row is number risen + 1; rows still to come with the current hole (0: the next row has a new hole).
  const same = risen === 0 ? 0 : (run - (risen % run)) % run
  return <div className="rising-card">
    <span className="rising-label">Next row</span>
    <strong>{seconds}{'\u00a0'}s</strong>
    <span className="hole-pips" role="img" aria-label={same ? `Same hole for ${same} more ${same === 1 ? 'row' : 'rows'}` : 'New hole with the next row'}>
      {Array.from({ length: run - 1 }, (_, index) => <i key={index} className={index < same ? 'on' : undefined} />)}
    </span>
    <span className="rising-hole" aria-hidden="true">{same ? 'Same hole' : 'New hole next'}</span>
    {waiting > 0 && <span className="rising-waiting">+{waiting} next landing</span>}
  </div>
}
