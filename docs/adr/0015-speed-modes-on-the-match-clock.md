# 15. Race, Blitz and Rising run on the shared match clock

- Status: Accepted (2026-12-20, owner: "Kör A rek"; F-100, sketches https://claude.ai/artifact/4aquuqRT7iTWpE6gMCQH4h).

## Context

The owner wanted 2 Players modes where speed gives the edge, and liked all three proposals: Race (first to
clear a line target), Blitz (most points in a fixed time) and Rising (grey rows rise for both, faster over
time). Battle already runs on a shared 60 Hz frame clock (the same frame numbers on both devices), and
since B-065 ends at the first top-out.

## Decision

- All modes except Score Duel run on the frame clock, with the Battle game class given per-mode options:
  Race a line target (the game finishes at the lock that reaches it), Blitz an end frame, Rising a row
  schedule (the same rows and holes for both players, applied at the next lock; since F-105 in runs of six
  sharing a hole, and clears of 2+ lines cancel waiting rows). Only Battle sends rows to the opponent.
- Each player's own device decides its own ending and sends its final board and finish frame, as in Battle;
  no new messages. The room settings gain three keys (Race lines 20/40, Blitz 2/3/5 minutes, Rising pace);
  rooms without them get the defaults.
- Outcomes: Race, the one who reached the target wins (earlier frame if both did; if neither, the one who
  lasted); Blitz by points; Rising by survival, ending for both at the first top-out like Battle.
- The lobby shows five small mode tiles, the chosen mode's rule and only its own setting; the match shows
  one deciding number in the middle of the score row (lines target, time left, rows risen).
- Practice against the computer plays all five modes.

## Consequences

- Saved results accept the new modes (Race stores its target); since run B every mode has its High Scores, and 1 Player plays Blitz and Rising on the same clock (its play time).
- The external-screen feed (format v1) knows only Battle and Score Duel, so Race and Rising are sent as
  Battle and Blitz as Score Duel until the format names them.
