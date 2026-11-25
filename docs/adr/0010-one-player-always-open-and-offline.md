# 10. 1 Player always open, and playable offline

- Status: Accepted (2026-11-25, owner: "1 player [ska] inte kunna stängas av alls", "Kör A och B rek"; B-045, F-075). Changes part of [0003](0003-operating-controls-on-cloudflare-worker.md): the operating controls no longer cover 1 Player.

## Context

Every 1 Player start waited for an admission check on the admin Worker (a CORS preflight, a POST
and a D1 read), which the owner noticed as a delay. The spec already noted that the static single
player cannot be revoked securely, since the game runs in the browser. The owner also wanted 1
Player to work offline in the home-screen app (the app had a manifest but no service worker).

## Decision

- 1 Player cannot be closed. Operating controls apply only to 2 Players (networked play). The
  game no longer asks a server before 1 Player; `/api/play/solo` and the 1 Player control on
  Bricks' admin page are removed (saving the page keeps 1 Player on). No `solo` mode is needed in
  network-kit when the admin Worker is retired (T-009).
- A small own service worker (no plugin dependency): the build writes `sw.js` with the list of
  built files (`src/offline/precache.ts`, plugin in `vite.config.ts`, logic in
  `src/offline/sw-source.js`). The first online visit stores every file in a cache named after the
  version; the game then opens from that copy, also offline. Only same-origin game files are
  served from it; Firebase, the room server and the admin Worker are never cached.
- A new version installs in the background and is used the next time the app opens: at start-up
  the page asks a waiting worker to take over and reloads once (owner Q1). The admin Worker's
  `/play/` copy and development builds do not register the worker.
- Offline, 2 Players is dimmed and inactive with "Needs a connection" (owner Q2).

## Consequences

- 1 Player opens at once and works without a network once the game has been opened online.
- A published version reaches a player one start later than before.
- Because every file of a version stays stored until the next version takes over, an open page no
  longer loses its 2 Players files after a publish (the cause of B-040); B-040's reload fallback
  stays for browsers without service workers.
