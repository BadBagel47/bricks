# 12. Viewers in 2 Players rooms

- Status: Accepted (2026-12-03, owner: arena layout B for computer and tv, "Kör A rek"; F-082).

## Context

The owner wanted a viewer for 2 Players on a computer or tv. network-kit already has a viewer
role (does not play, cannot send, cannot host or pause). Bricks' rooms only had two player seats,
and in host-run rooms the guest's messages went to the host alone, so a viewer would only have
seen the host's game.

## Decision

- Rooms have up to four viewer seats (Q2, network-kit's default). In an open room a viewer needs
  no key: the watch link `#watch=CODE` or the room code with Watch Game is enough (Q1).
- The player role sends to everyone (`sendsTo: 'all'`), so the guest's board, garbage totals and
  finish reach viewers as well as the host. The host already sent to everyone.
- A viewer is anonymous ("Viewer", Q4) and joins with its own identity per tab (slot `watch`), so
  watching on a player's own device does not take over their seat.
- Players send their current board, totals and Ready again to a viewer who arrives, to that
  viewer only. The players see how many are watching in the lobby and in the match (Q3).
- The viewer works out the result itself from both players' messages (the same rules as the
  players: the higher score in Score Duel, survival frames in Battle). It does not save results
  and shows no head to head (results are kept on each player's own device).

## Consequences

- Each viewer receives every board update of both players, which counts towards the room's daily
  message allowance on Cloudflare's free tier; four viewers are well within it for an evening.
- The room server update (`server/rooms/rooms-options.js`) deploys itself from `main`; until it is
  live a viewer sees only the host's board.
