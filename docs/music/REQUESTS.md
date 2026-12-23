# Music requests for the music studio

Requests from the owner for the music studio chat (F-006 workstream). The studio composes, the owner
approves, and the studio integrates approved tracks into `src/audio/` and the docs.

## Zen track (2026-12-23, F-106)

- **For:** Zen, the calm fourth 1 Player mode (steady falling speed, no timer, the game ends as usual
  when the board is full, no High Scores).
- **Owner:** "Någon form av zen music vore najs".
- **Character:** calm and relaxing, unhurried; a stable tempo (no danger tempo rise and no danger
  intensity, since Zen has no danger build-up); soft voices; loops without a noticeable seam over long
  play; original composition, as all Bricks music.
- **Until it exists:** Zen plays the normal game music without the danger build-up (the game does not
  call `setDanger` in Zen).
- **Hook for integration:** the 1 Player mode is `soloModeRef.current === 'zen'` in `src/App.tsx`
  (`beginGame`); the studio decides how the track is chosen in `src/audio/`.
