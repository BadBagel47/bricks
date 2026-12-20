# 14. Practice against the computer runs on the device, behind the room interface

- Status: Accepted (2026-12-20, owner: "Alla rek"; F-098).

## Context

The owner wants to practise 2 Players (Battle and Score Duel) without a second person. Bricks keeps to
the free plans, and the 2 Players match screen is built around a network-kit room.

## Decision

- The computer opponent is a small module beside the engine (`src/engine/bot.ts`, no React): it tries
  every rotation and column of the current piece (and the held one) with the engine itself, scores each
  board (lines, holes, height, bumpiness) and steers the falling piece there step by step.
- A local stand-in room (`src/net/bot-room.ts`) implements the same room interface, so the match screen,
  Battle rows, results and Rematch are reused unchanged. It runs only on the player's device.
- Levels differ in speed and in how often a weaker placement is picked (F-098: Easy, Normal, Hard; since F-099 levels 1–10, with Evolve moving the level after each match).
- Practice opens from the 2 Players start screen, also offline and while 2 Players takes no new players;
  the operating controls are for networked play (AGENTS.md), and practice uses no server.
- A practice result is shown, not saved: no head to head, no 2 Players high scores.
- The bot stops as soon as the outcome is decided: in Battle when the player is out, in Score Duel when it
  has passed a player who is out.

## Consequences

- No server cost and no network traffic for practice; the room types moved to `src/net/kit-types.ts` so
  code without the network-kit client can use them.
- Changes to the 2 Players protocol must keep the stand-in room in step (unit tests check its messages
  with the same parser as real ones).
