# Sound effects: proposals and test page

Proposals for softer **move** and **rotate** sounds (owner, 2026-11-25, F-074), and a softer
**hard drop** for each (owner, 2026-11-26).
**None is wired into the game** until the owner picks one.

- `src/sfx-player/proposals.ts` — the proposals (Current, Muted original, Soft
  click, Wood, Felt, Bubble), written for the game's own voices
  (`src/audio/web-voices.ts`), so they sound exactly as they would in the game.
  Levels were balanced offline: each proposal is about 3–6 dB below today's
  sounds and uses a softer waveform (triangle, sine or filtered noise instead of
  a pulse wave); each hard drop is about 5.5–7.5 dB below today's, without its
  high whoosh.
- `player.html` — owner test page, **generated** by `npm run sfx:player`
  (source: `src/sfx-player/`, build script: `scripts/build-sfx-player.mjs`).
  Per proposal: Move, Rotate, Hard drop, Hold (a held arrow: first step, pause,
  quick repeats) and a play sequence that also has today's lock sound;
  volume on the game's Effects curve and an optional small pitch variation. The
  choice is stored in the browser (`bricks-sfx-pick`). A hosted copy is
  published for the owner as a Claude artifact.

Integration (after the owner's choice) replaces `move`, `rotate` and `hardDrop` in
`src/audio/effects.ts`; it is not music, so the music studio rule does not apply.
