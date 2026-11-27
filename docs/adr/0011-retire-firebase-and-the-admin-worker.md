# 11. Retire Firebase 2 Players and Bricks' own admin Worker

- Status: Accepted (2026-11-27, owner: "Jag tror även vi är redo att plocka bort firebase", "Kör a, b och c rek"; T-009). Supersedes [0002](0002-firebase-realtime-database-on-spark.md) and [0003](0003-operating-controls-on-cloudflare-worker.md).

## Context

Since F-028 (ADR 0008) 2 Players ran on both Firebase and network-kit (Cloudflare), chosen with a
Server switch. The Cloudflare version had caught up (new lobby F-073, reload recovery F-038), 1
Player no longer has an admission check (ADR 0010), and the Firebase emulator checks took about 4
of the 6.5 minutes every publish took.

## Decision

- The last version with Firebase is kept as the tag `archive/restore-before-t009` (made by the
  archive workflow). To try it again: `git push origin archive/restore-before-t009:refs/heads/<branch>`
  and build that branch (it needs the Firebase project and its repository variables).
- 2 Players opens the Cloudflare version directly; the Server switch, the Firebase client, rules,
  emulator checks and packages, Bricks' admin Worker code (`server/operating/`,
  `modules/access-control/`, `wrangler.operating.jsonc`) and the `feature/operating-controls`
  branch (archived as a tag) are removed. Firebase and admin docs moved to `docs/archive/`.
- 2 Players is controlled only on network-kit's admin page (game `bricks`, mode `duo`).
- Transfer Host, which only the Firebase lobby had, is added to the Cloudflare lobby (owner Q1).
- The owner deletes the Firebase project and the admin Worker with its D1 database (owner Q2).

## Consequences

- One 2 Players implementation, about 670 fewer npm packages, a smaller game and faster publishing.
- Features only the Firebase version had, and that stay gone: reopening a closed room later
  (Rejoin Last Room works while network-kit keeps the room, 24 h after the last player left), the
  "controlled by another tab" guard, server-side format checks of game data (the receiving browser
  checks instead), and the comparison of two servers in Settings → Connection.
- Old saved Firebase results and connection measurements on a device stay readable; new ones are
  Cloudflare only.
