# Bricks progress

- **Phase:** 3 — Multiplayer (explicitly approved by the owner)
- **Milestone:** 3.13 — Integration and security review
- **Status:** Phase 3.13 review is documented in `docs/PHASE3_REVIEW.md`. Public gameplay remains at `09a7cb6`; the separately approved operating controls are live in a Worker preview on `feature/operating-controls`. See current checkpoint below and `HANDOFF.md` for verified setup and remaining live checks.
- **Phase 4 (parallel):** Public deployment (authorized by the owner 2026-11-10)
- **Target:** https://bricks.trythis.one on GitHub Pages with a custom domain (owner-approved deviation from Firebase Hosting for now). Firebase remains the backend. See `docs/DEPLOYMENT.md`.
- **Phase 4 status:** Documentation and maintenance instructions added; no application code changed. Waiting for owner DNS, GitHub Pages custom-domain/HTTPS, Firebase Authorized domains (and API-key referrer, if restricted). Live verification checklist not yet observed; this environment cannot reach the site.
- **Previous milestones:** Phases 1 and 2 were accepted by the owner when approving Phase 3. Line-clear scoring is approved; manual drops award no points. Interface copy must remain direct and functional.


## F-107 — 2026-12-24

Owner was confused that Zen's level rose while the speed stayed; options A (level stays), B (no level), C (as is); owner: "F med a". The engine keeps `level` at `startLevel` when `steadySpeed` is set (no level-up event, points per line stay the same). Checked: unit 195 (new: Zen clears keep the level), lint 18, build, browser 49, network 5.

## B-071, B-072 — 2026-12-23

Run C of the review. Names in the score cards are their own shrinking span; `survivalTime` and the new `survivalGap` and `elapsedText` live in `modes.ts` (tested); Rows sent / Cancelled and the High Scores rules tag stack on narrow phones; practice: `KitRoom.practiceLevel` (BotRoom) replaces the link and room chips; the match's `--chrome` follows the chosen controls (`controls-split` / `controls-row`), not the buttons shown, so the board no longer grows when they go; five mode tiles in a row from 600 px and smaller player cards up to 860 px tall (Start Practice at 1280×800 now on screen); a long Best uses a smaller font. B-072: High Scores resets its time and pace and opens on the last played mode; Risen shows `applied`; the net checkpoint keeps `ending` (old checkpoints without it still load); Race draw text; comment. Kept: "Score Duel" on two lines in the 360 px High Scores mode row. Checked: unit 194, lint 18, build, browser 49, network 5; screenshots at 360×740 and 1280×800.

## B-069, B-070 — 2026-12-23

Run B of the review. Measured before and after at 360×740, 1280×800 and 844×390 (practice Battle and Rising, 1 Player Rising, pause, game over, result, start screen). Match: Next and Hold boxes half as tall everywhere (spawn pieces are two cells tall), side by side from 901 px; the opponent's board is at most the board width minus 130 px on computers; Level and Lines give way to the Rising card; the meter is twice the board width tall; in landscape the own board had been squeezed to 250 px tall by the 1 Player rule and now keeps 1:2. 1 Player landscape with Split: board up to 340 px tall, Next and Hold side by side, Rising card as a short row. Short landscape: tighter dialogs, game over in two columns, sticky Rematch and Main Menu, a start screen without scrolling, mode names that never break. Checked: unit 192, lint 19, build, browser 49.

## B-067 — 2026-12-23

Owner: "Kör A, B och C rek" (run A). The time-up in `BattleGame` returned no events, so the match screen froze at 0:00; new `withTimeUp` (modes.ts) adds a game-over event when the time ends the game; the result guard waits for both finish messages in every frame-clocked mode, not only Battle; the board says "Time's up.". Checked: unit 192 (new: the time-up adds exactly one game-over), lint 19, build, browser 49 (practice Blitz to its end with a fake clock), network 5.

## Review — 2026-12-23

Owner: away, tokens to spend, "har du någon genomgång du vill göra?". Four read-only reviewers in parallel: 2 Players modes and practice, 1 Player modes and storage, a visual sweep (344 screenshots at 360×740, 412×855, 1280×800, 844×390 in `/tmp/sweep/`, not kept), and mixed versions and network data. Checked the main findings in the code and the screenshots myself. Results: B-067 (High: Blitz in 2 Players and practice never ends on screen; results can fail to save), B-068, B-069, B-070, B-071, B-072, T-023; nothing changed in code. Proposed as runs A–E.

## Music check-in — 2026-12-23

Owner: a repo and session for trythis-music exist; "gör en avstämning". The music session ("Musikproduktion", repos Bricks and trythis-music) had already taken the Zen request (trythis-music F-003: *Drift*, *Hammock*, *Stillwater* as data for the game's voices, preview https://claude.ai/artifact/Ty9gJtwzeyP1CJWTrS8QpH) and put docs-only changes for the new workflow on `claude/sweet-fermat-twrbf5` (AGENTS.md, HANDOFF.md, BACKLOG, `docs/music/`); merged into `main` (fast-forward, unit 191). Check-in message sent to the music session with the owner's permission.

## F-106 — 2026-12-23

Owner: Zen with a normal game over, no High Scores, zen music; "Kör A, ja på Q1". Engine option `steadySpeed` (gravity from the starting level); `SoloMode` 'zen' (listed modes exclude it, records never count); App: Zen in the mode row, no `setDanger`, game over with Played time and no list. The cycle symbol moved to the top right corner of its segment (it covered "Rising" on a 360 px phone with four modes). The music studio is a separate chat not reachable from here: request written to `docs/music/REQUESTS.md`, owner given a text to paste. Checked: unit 191 (steady speed, Zen saves nothing), lint 19, build, browser 48 (Zen flow), network 5.

## F-101 — 2026-12-22

Owner asked when the hole moves (after every sixth row, held-back rows counted), then: "Lägg till markeringen och kör tydligare räkning i Rising". New `RisingCard` (next row in seconds, five pips for the rows still sharing the hole, rows waiting for the next landing) beside the board in 1 Player and 2 Players; "Risen" instead of "Rows"; the lobby explains the pace. Zen mode recorded as an idea (F-106). Checked: unit 189, lint 19, build, browser 47 (the practice test reads the card), network 5; phone screenshots of 1 Player and practice.

## F-105 — 2026-12-22

Owner: Rising very hard even on Slow. Simulated with the practice bot (levels 3, 5, 7, three seeds, each pace); chose runs of six sharing a hole (`MatchOptions.holeRun`), clears cancelling waiting Rising rows (as in Battle) and a calmer schedule (12/8/5 s, floors 4/2.5/1.5 s, 1.5 % sooner per row). Level 5 on Slow went from about 130 s to about 265 s in the simulation. Owner: "Kör A rek" (old Rising High Scores kept). Checked: unit 189 (new: shared holes, clears hold rows back, new timings), lint 19, build, browser 47, network 5.

## F-104 — 2026-12-22

Owner: content moves when going to Settings and back. Measured frame by frame: the view transition slid both screens (old up 6 px, new up from 10 px) and the start screen buttons then rose 8 px one by one; High Scores rows the same. Owner: "Kör A rek". View transitions are opacity only (160 ms); `row-in` is a fade; the menu buttons and score rows have no entrance; the lobby tile and invite chip fade. New browser test tracks positions on every frame for Settings, back, High Scores, back and practice; it fails against the previous styles (the 1 Player button moved). Checked: unit 188, lint 19, build, browser 47, network 5.

## F-102, F-103 — 2026-12-22

Owner: "Kör B och C rek". F-102: `SinglePlayerSettings` gains `blitzMinutes` and `risingPace`; high score records an `option` (old ones "2" and "normal"), ten per list; `SoloModeRow` (radio group; the chosen Blitz or Rising cycles on a second tap, with a turning cycle symbol) and `SwapText` (old value slides out, new slides in; reduced motion fades) on the start screen; a pulse on the 1 Player button; High Scores has a time or pace row under Blitz and Rising. F-103: the unused `countdownTick` and `countdownGo` now play for the 2 Players start; new `countdownTickHigh` and `risingTick`; Blitz's last ten seconds and Rising's due rows tick in 1 and 2 Players. Checked: unit 188, lint 19, build, browser 46 (cycling, remembered choice, the list per time), network 5; screenshots of the start screen during and after a change. The owner's question about movement between screens is next.

## B-066 — 2026-12-20

Owner photo: the 2 Players lobby could not scroll. Reproduced with the practice setup at 412×855 (page 1110 px, `page-fits` on). Cause: `useFitLock` looked up the screen once; 2 Players first shows the loading view (it fits), and the observers stayed on that detached element, so the real screen was never measured. Now the screen is looked up on each change and the MutationObserver watches the whole body. Checked: unit 187, lint 19, browser 46 (the practice test checks that the long setup scrolls), network 5. Owner's Rising question answered; F-101 proposed (clearer counters).

## F-100 run B — 2026-12-20

Owner: "Kör b". 1 Player modes (persistence `SoloMode`, remembered in the 1 Player settings): Blitz (2 minutes) and Rising (Normal pace) run on a `BattleGame` with the play time as its clock (pauses excluded); Blitz's end adds a game-over event so it sounds and saves as before. High score records carry the mode (old ones are Endless) and Rising's frames; ten per mode, Rising ranked by time. High Scores: tabs 1 Player and 2 Players with a mode row; 2 Players tables for all five modes. Ten rows still fit a 412×855 phone (rows a little tighter on that page). The 1 Player button keeps the name "1 Player" and describes its mode. Checked: unit 187, lint 19, build, browser 46 (new 1 Player modes test; the start screen keys test reads names), network 5; phone screenshots of the menu, Blitz, Rising, game over and both High Scores tabs. CI then failed once in T-014's rematch path (Battle rows test): it still topped out the guest after B-065 had already ended the guest's game, so stray Space presses could press Rematch early and toggle Ready in the lobby; the test now tops out only the host (the rematch path passed locally when forced).

## F-100 run A — 2026-12-20

Owner: "Kör A rek" after the sketches (https://claude.ai/artifact/4aquuqRT7iTWpE6gMCQH4h). ADR 0015. `src/multiplayer/modes.ts` (labels, Rising schedule, Blitz length, outcomes, per-mode options, feed mapping); `BattleGame` options (no outgoing rows, line target, end frame, rising rows with shared holes and no cancelling) and `end(ending)`; settings gain target/minutes/pace (old rooms get defaults); results accept the new modes (Race keeps its goal); viewer outcome via the same rule; practice room plays them. The opponent-finished check moved from an effect into the game loop (no new lint warning). Checked: unit 186 (new: modes, practice room Race/Rising/Blitz, viewer Race, settings), lint 19 as before, build, browser 45 (new practice test for all three), network 5 (new Race test through a real room); phone screenshots of the lobby and each mode.

## F-099 — 2026-12-20

Owner: Easy a little too easy, Normal a little too hard; chose A (levels 1–10) and C (self-adjusting, "Evolve"), one step per match, a close match keeps the level, close = within 10 %. `botStyle(level)` interpolates speed and weak-move rate between fixed points (old Easy ≈ 3, Normal ≈ 7, Hard = 10); `src/multiplayer/evolve.ts` decides the next level. Found while building: since B-065 a Battle ends at the first top-out, so survival times are always almost equal; close in Battle is therefore the survivor's stack within the top 10 % of the board (18 of 20 rows), told to the owner. `BattleGame.stop` now also removes the falling piece. Checked: unit 179 (level scale, Evolve in both modes), lint, build, browser 44 (practice at level 10 with Evolve: a clear loss gives "Next: level 9", remembered), network 4 (the Battle test lets the guest place two pieces first); phone screenshot of the setup.

## B-065 — 2026-12-20

Owner: Battle against the computer went on after the computer was out; "Rätta endast Battle, och låt score duel vara som det är". `BattleGame.stop(opponentFrame)` ends the survivor's game without events at a frame after the opponent's and marks it `won`; the match screen calls it when the opponent's finish arrives, shows Winner on the board and no "Keep playing" in Battle. Checked: unit 176 (new stop test), lint, build, network 4 (the Battle test now tops out only the host; the guest wins at once and the viewer still shows Winner and Game over), browser 44.

## F-098 — 2026-12-20

Owner: "Alla rek" (Q1 Practice on the 2 Players start screen, offline too; Q2 Easy/Normal/Hard; Q3 results shown, not saved). ADR 0014. `src/engine/bot.ts` ranks placements with the engine's own `dispatch` (all rotations, columns and Hold) and a classic board score; `src/net/bot-room.ts` stands in for the network-kit room (same messages, checked by `parseMessage`); room types moved to `src/net/kit-types.ts`. The match screen now prevents the default of game keys while blocked (a Space during the countdown pressed the start button underneath). Offline the 2 Players screen skips the notice and last-room requests. Checked: unit 175 (four new: the hard bot clears over 150 lines in 400 Modern pieces and over 100 in 300 Classic pieces without losing; ranking; Battle and Score Duel stand-in room), lint, build, browser 44 (new practice test; the offline test now opens practice), network 4; phone screenshots of the start and practice screens. Owner question about Battle not ending recorded as B-065.

## F-097 — 2026-12-20

Owner: low contrast on a dim screen. Compared today, A (2 px frame, lighter empty cells), B (lighter board) and C (grid lines) at normal and simulated low brightness (local `previews/board-contrast.png`). Owner: "Kör a rek" (A, Q2 yes). New tokens `--frame` #4A5380 and `--edge` #343C62; empty cells #161B2F → #1C2340. Checked: unit 171, lint, build, browser 43, network 4; screenshot of 1 Player on a 412×855 phone.

## T-019 — 2026-12-20

Owner: "Kör uppdateringen av Cloudflare-verktyget". `npm install -D wrangler@latest` (4.158 → 4.176) also took the fixed `ws` and `semver`; `npm audit`: 0. `wrangler deploy --dry-run -c wrangler.rooms.jsonc` works. Checked: unit 171, lint, build, network 4 (local room server through the new wrangler), browser 43. The room Worker deploy (only triggered by room-server paths) was run once by hand from main and succeeded. Infra informed (owner's request) that other repos with wrangler 4.170 or older have the same advisories.

## B-064 — 2026-12-19

Owner photos from the layout editor: after a cancelled edge swipe the status and navigation bars show, the board is smaller and the buttons sit higher with an empty strip below; owner Q1: the size comes back about half a second before the bars hide. Android reports the bars as taking space although they are drawn over the page. New `src/ui/viewport-dip.ts`: `ViewportDip` holds a drop of at most 100 px (same width) for up to 5 s, measured on a `100svh` probe so the browser's address bar does not count; `--app-dip` is added to every `100svh` in App.css and live-game.css, to the viewer's `100dvh`, to the custom layout's `top` and subtracted from the fixed touch controls' `bottom` and the 2 Players screen's bottom edge; `usePageLock` and `useFitLock` count it. Checked: unit 171 (two new), lint, build, browser 43 (new: 412×855 → 831 keeps the board and the buttons, 780 for over 5 s is followed), network 4; layout editor checked the same way. Owner confirmed on the Pixel: "Nu funkar det, spelplanen krymper inte längre".

## F-096 — 2026-12-19

Owner photo of the home-screen icon (an orange circle). Android shows the middle two thirds of a maskable icon; the B-022 icons had the tile at 66 %, so only its face showed. Sketches A/B/C: https://claude.ai/artifact/CA3rRgKqRC7GeMTGpJMZHt ; owner: "Hela brickan rek". The maskable icons are the `icon-512.png` tile scaled to 368 px and centred on #0E1120 (the tile's corners sit inside the visible circle with about 20 px to spare). B-064 (board shrinks after a cancelled back swipe) recorded and proposed.

## B-063 — 2026-12-19

Owner photo: High Scores still scrolls on the Pixel 10 Pro in Brave. Measured at 412×855: the last row ends at 848 px, but `useFitLock` counted the `.settings-card` (56 px bottom padding, nothing painted) down to 904 px. The check now skips elements that have child elements and paint nothing. Checked: unit 169, lint, build, browser 42 (B-059 test at 412×855 with full rows), network 4.

## T-021 web basics — 2026-12-19

Owner: "Ja" to Q1 (resets ask first), then "Kör anpassning" for HANDOFF items 1.1–1.7. New `KeyName`, `RotateIcon`, `CrossIcon` (SVG) and `LoadingScreen`; body `font-variant-numeric:tabular-nums`; no-break spaces between numbers and labels; `text-box:trim-both cap alphabetic` on badges; `enterKeyHint`; 44 px targets; a global reduced-motion rule; a reset dialog in a portal (Cancel focused, Escape cancels). Browser test added to F-065 (Cancel keeps J, Reset restores the standard key). Checked: unit 169, lint (no new warnings), build, browser 42, network 4; screenshots of Settings keys, the reset dialog, the game hint and the loading view.

## B-062 — 2026-12-19

Owner photo of Prylen: one-colour pieces and the score close to the pieces above. "Kör A rek". `pieceColors(level, setting)` from `blockStyle`; `soloSummary(game, colors)` adds `colors` (about 300 bytes, a summary stays under the receiver's 1 kB, tested); match players get `color` from `tileColor`. Documented as optional v1 fields. Q1: sent to the Prylen session with the spacing and score-size notes (Prylen's 1 Player score drops from the 72 px font to 22 px at six digits; match names and scores can overlap). Checked: unit 169, lint, build, browser 42 (the feed test expects seven colours), network 4.

## F-083 confirmed — 2026-12-19

Owner: "Nu funkar det, Prylen visar spelet". The Prylen session had confirmed its Worker path and asked about `at` (epoch milliseconds from the phone, confirmed); the device only takes over from its face, Klocka or Orakel, and the owner had stayed in the menu after pairing. Prylen proposes a status line in "Om prylen" on its side.

## B-061 — 2026-12-19

Owner screenshot: the "Screen connected." notice looked out of place. "Kör A rek": `PairingConfirm` shows `lobby-state ready` with a check under the headline (inside `.hero-copy`, so it follows its alignment), fading after 4 s (`reducedMotion()` skips the fade). Q1: the Prylen findings were sent to the Prylen session (Settings said "Last summary: delivered"; the device shows nothing, so the fault is on Prylen's side). Checked: unit 168, lint, build, browser 42 (badge under and aligned with the headline, gone after the fade), network 4; screenshots at Pixel and desktop size.

## B-059, B-060 and the screen status line — 2026-12-19

Owner: "Ja, lägg till raden och kör A"; uses a Pixel 10 Pro with Brave (not an iPhone, as assumed; B-058's notes said iPhone too). B-059 reproduced at 412 × 915 with ten entries: the last row ended at 848 px but padding made the page 924 px. `useFitLock(active, screen, key)` replaces the start screen's `usePageLock(…, fits)` for every view but the game and the layout editor: class `page-fits`, content bottom from the elements themselves, checked in a layout effect per view and again on ResizeObserver/MutationObserver/resize; the first version kept the old screen's state when moving between two locked screens (fixed with the view as key). Screen status: `ScreenFeed` reports each send's HTTP status (0 for no answer); Settings shows `resultText`. Prylen: the owner paired on the latest version, but nothing showed; the line is to find where it stops. Checked: unit 168, lint, build, browser 42 (new B-059 test; the feed test expects "Last summary: delivered"), network 4.

## F-083 pairing confirmation — 2026-12-19

Regelkoll (rules v1.18): the security review required for changes that send user data found that a pairing link from someone else would connect silently; the owner chose a confirmation. `PairingConfirm` (dialog Connect / Cancel) replaces the notice; the token is kept in memory until Connect. Found on the way: the 1 Player hook read the token only when App mounted, so a screen connected after opening the page was ignored until a reload; the token is now read when a game starts. The owner added `SCREEN_FEED_URL`, so this publish includes the feed. Checked: unit 167, lint, build, browser 41 (Cancel stores nothing, Connect pairs), network 4.

## F-083 pacing — 2026-12-19

The Prylen session built and published Prylen's part (Durable Object receiver, CORS for bricks.trythis.one, one forwarded message a second, 20,000 a day per token; device app with "Koppla Bricks"). INFRA asked for one message a second; the owner said yes. `FEED_SPACING_MS` 1000; a change of status is sent at once. A check from this session got 403 from prylen.trythis.one: the Sweden block (this session's agent access covers only Bricks' two addresses). Checked: unit 167 (pacing test updated), build, browser 41.

## F-083 run 1 — 2026-12-19

Owner: "Kör prylen rek" (plan, ADR 0013), then "Kör 1 rek". `src/screen-feed/`: `format.ts` (v1 summaries, `stackHeight` up to the first empty row), `pairing.ts` (`#screen=` token, 16–128 URL-safe characters, localStorage), `sender.ts` (`ScreenFeed`: 250 ms spacing, 30 s heartbeat, immediate `over`, a `left` summary on leaving, failures ignored), `index.tsx` (exports that are no-ops when `__SCREEN_FEED_URL__` is empty). Hooked into `main.tsx`, `App.tsx` (1 Player, Settings, privacy, start-screen notice) and `NetLiveGame.tsx`. `pages.yml` passes `vars.SCREEN_FEED_URL`; setting the variable is refused for this session (GitHub Actions paths blocked), so the owner adds it. Vite 8.4's preview lock needed `--bypass-lock` for the test's second preview. Checked: unit 167 (4 new), lint, build, browser 41 (plain build has no feed code; a feed build with a stub receiver gets summaries, `left` on leaving, Remove works), network 4.

## B-058 — 2026-12-18

Owner: the board changes size at the start with buttons on. Not reproduced in Chromium (board measured every frame for 3 s: one size). With buttons the board's size is limited by the height formulas (`100dvh - 270px - touch size`), without buttons by the width, which matches "only with buttons"; `100dvh` follows the phone's browser bars. All board and touch-size formulas in `App.css` and `live-game.css` now use `100svh` (the fixed custom-layout positions and `min-height` keep `dvh`). Checked: build, browser 39, network 4; same board sizes in Chromium. Owner confirmed it on the phone. CI's network test then found the 320 px match bar 0.7 px too wide with a viewer chip (the ≤360 px padding was overridden by the later ≤480 px block); a ≤360 px block after it gives the bar room.

## F-095 — 2026-12-18

Owner (screenshot of Settings): wanted the version in Settings; asked whether the two switches under Show buttons should hide when it is off ("synligheten borde skiftas mellan on/off"). `vite.config.ts` defines `__APP_VERSION__` (GITHUB_SHA or git, short, plus the UTC build date); `.app-version` under Privacy; the Left-handed / Hide touch controls group renders only with buttons shown. The owner's earlier "not visible" was an old version on the phone (they confirmed they had missed it). Checked: unit 163, lint, build, browser 39 (the F-091 test covers both).

## Design runs D, B and E — 2026-12-17

Owner: "D, B och E rek". In branch `design-review`. D: tokens in `index.css` (`--text-sm`, `--r-sm/md/lg`, `--btn`, `--btn-lg`); a script swept 26 font sizes and the radii; button heights unified; `--display` without Space Grotesk. B: `@media (min-width:1100px) and (min-height:700px) and (hover:hover)` rules for `.shell.game-shell` (width cap lifted, board up to 560 px, `--side-w`) and `.multiplayer-game` (`--side` 62 % of the board, wider padding, clamp() text); first try clipped the right column at 1920 × 1080 because `.game-shell` had max-width 980 px. E: `settings-jump` nav, section ids, `usedKeyboard`/`usedController` stored in localStorage, `(any-pointer: fine)` shows them on laptops, conditional Save Name, `.reset-button` as `back-button`, 28 px `.key-clear`, `gamepadButtonLabel(button, standard)`. Checked: unit 163, lint, build, browser 39 (new F-091 test; the mappings test presses a key first), network 4; screenshots at phone, 1280 × 720, 1440 × 900 and 1920 × 1080.

## Design runs C, F and G — 2026-12-17

Owner: "Börja med C, F och G rek". In branch `design-review`. C: lobby order players → `match-settings` (visible Rules label) → actions → invite chip → `lobby-watch-row` → room actions; room heading focus without scrolling; `Rivalry` hidden until a match; Copy Invite Link primary while alone, Ready secondary; `mp-host-plain`; result cards show survival time or score with mode-specific meta, `result-compare` removed, head to head titled. F: `.mobile-pause-button` shown everywhere; controller line only when connected (`:empty` hidden); next-queue previews 74 % with flat 1 px rings; match `--side` 20vw and controls `margin:12px 0 0`; boxed `.side-stats`; outlined `.incoming-meter`; ring/square connection marks. G: `EmptyScores` (three dimmed places) in 1 Player and 2 Players High Scores; `.mp-start` and the viewer lobby centred; `.subpage-bar` 520 px wide. Checked: unit 163, lint, build, browser 38, network 4; screenshots of lobby (alone, ready), start screen, match, result, High Scores and the desktop game.

## Runs H, I and J — 2026-12-17

Owner: "Kör H, I och J rek". J (T-018) on `main`: Vite 8.4.4 for Dependabot alert 2 (development server only); published, alert marked fixed; `ws` (through wrangler) and `semver` advisories remain in development tools. H (B-057) and I (F-094) in branch `design-review` after merging `main`: `SwipeTracker` turns an upward start into a sideways swipe once sideways travel outweighs it, and an upward flick must be mostly upward; swiping is always on (Playfield `swipeMode`), never starting on `.touch-split` (the shown buttons); Settings → Show buttons (stored as `mobileControlMethod` 'dpad'/'swipe', so earlier Swipe players keep hidden buttons). Checked: unit 163 (new B-057 test), lint, build, browser 38 (the swipe test now runs with buttons shown; Show buttons switch), network 4; Settings screenshot on a phone.

## Design review and run A — 2026-12-09

Owner: "vad skulle du jobba med" for top-tier design, Fable allowed. 27 screenshots (phone and computer, 2 Players and the viewer against local rooms); an independent review by Fable plus own checks (contrast fine, about 40 font sizes of 11–13 px, small targets only in Settings' keyboard and controller lists, Settings about 3,700 px long on a phone); one Fable claim (few focus rings) was wrong, a global focus ring exists. Findings B-055, B-056, F-085–F-093, runs A–G. Owner: "Gör kommande ändringar i en egen gren. Kör a rek" and Vivid as default. Branch `design-review` from `main`: result buttons in the flow before the top 3; `PlayerTile` in lobby, match header, result and viewer; the viewer's result with the watched-match count, survival times or points and Winner / Game over notes; title-case buttons and sentence-case labels (tests updated); Vivid (`classic`) default, saved Retro kept. Checked: unit 162, lint, build, browser 38, network 4 (new viewer assertions); screenshots on phone and computer. Not on `main` yet, so not live.

## F-082 — 2026-12-03

Owner chose the arena layout (B) for computer and tv; "Kör A rek" (Q1 watch link plus Watch Game with the room code, Q2 up to four, Q3 players see the count, Q4 anonymous). Room options: `viewer` seats 4, player `sendsTo: 'all'` (ADR 0012). New `src/net/NetWatch.tsx` (view `watch`, opened by `#watch=CODE`, also without a player name), `watch-state.ts` (per-round streams and the result), `watch.css`; players resend board, totals and Ready to a viewer who arrives; Copy Watch Link and "N watching" in the lobby, an eye chip in the match bar. Fixed on the way: `main.tsx` stripped the watch link from the address; the viewer's countdown before the clock was read; the watching chip made the match bar too wide on a 320 px phone in CI (now compact on phones). Checked: unit 162, lint, build, browser 38, network 4 (viewer from the link before a Battle, pause and winner; a late viewer through Watch Game sees the guest's board), network-kit smoke test with Bricks' options; screenshots on a computer and a phone.

## B-054 and F-084 — 2026-12-03

Owner: the Battle card's text wraps when chosen; Battle to the left and the default. "Kör A rek" (Q1: Battle first in the High Scores tabs too). B-054 not reproduced in Chromium; the chosen card no longer changes border width (1 px border plus an inset ring), so its text area is identical in both states. `DEFAULT_NET_SETTINGS.mode` is `battle`; `MODES` and `SCORE_TABS` list Battle first; the net tests choose Score Duel explicitly. Checked: unit 158, lint, build, browser 38, network 4.

## CI test fix — 2026-12-03

The B-053/F-081 publish was stopped by the desktop-flow browser test: Save name returns to the start screen, which steps the browser history back (F-080), and the test's immediate reload raced that step (`ERR_ABORTED`). Not a player-facing problem; the test now waits for the start screen and the history step before reloading.

## B-053 and F-081 — 2026-12-03

Owner: the Waiting card as tall as the host's; better pictures for Battle (and Score Duel). Options page published as an artifact; owner chose Battle A and Score Duel A with a clearer three-point crown; "Kör A". `WaitingCard` gets a hidden `lobby-state placeholder` badge (both cards 175 px at 390 px wide); new SVGs in `MODES` in `src/net/NetLobby.tsx`. Checked: browser 38, network 4, unit, lint; lobby screenshot.

## T-016 steps 2–3 — 2026-12-03

trythis-infra: shared secret `TRYTHIS_COUNTRY_BYPASS`, header `x-trythis-country-bypass`; Origin irrelevant to the block. Owner added the secret. `wrangler.rooms.jsonc`: `workers_dev: false`, `preview_urls: false`; `rooms.yml` checks https://bricks-rooms.trythis.one/rooms with the header (secret never printed; missing secret fails the check with a clear message). Validated with `wrangler deploy --dry-run`.

## B-052 — 2026-12-03

The B-051 publish failed: the browser test's `page.reload` on Settings was aborted. Cause: F-080's hook found `bricksDepth` 1 in the reloaded entry and called `history.go(-1)`, which crosses the reload and loads the page again. Fix: on the first check after loading, a deeper entry is relabelled with `replaceState` instead. The F-080 test now reloads on Settings and checks that the navigation stays a single reload. Checked: browser 38 twice, unit.

## B-051 — 2026-12-03

Owner screenshot: the start screen shifted up and scrollable after a 1 Player game (iPhone home-screen app). Not reproduced in Chromium (page as tall as the window, scroll 0). "Kör A rek" (Q1 lock only when it fits). `usePageLock(active, fits)` locks the start screen while its `main` fits the window (re-checked on resize, scrolls to the top when locking); `useScrollTopOnChange(view)` resets the scroll position on every screen change. Checked: browser 38 (new test with a forced scroll during the game and a 300 px tall window), unit 158, lint.

## T-016 step 1 — 2026-12-03

From trythis-infra (F-013, owner's decision there): bricks.trythis.one behind Cloudflare with the Sweden block; bricks-rooms.trythis.one routed to the Worker `bricks`. Owner: "Kör A", Q2 close workers.dev right after, Q1 ask trythis-infra. `ROOMS_SERVER` default is now https://bricks-rooms.trythis.one (wss derived by network-kit); the retired admin origin removed from the room server's allowed origins. Asked trythis-infra how the deploy check passes the block. Checked: unit 158, browser 37, network 4, network-kit smoke test. The new address cannot be reached from this environment; checked after publishing.

## F-080 — 2026-11-30

Owner: "Går det att göra så att man kan backa (med swipe) från t ex settings…"; "Kör A" with Q1 and Q2 recommendations chosen. `src/ui/back-navigation.ts` (`useBackNavigation(depth, onBack)`: one history entry per level below the start screen, marked `bricksDepth`; a back press calls `onBack`, which returns true when the screen stays and the entry is put back; leaving with the screen's buttons removes the entries with `history.go`). App: depths and the back handler (game pause, layout → Settings, others → start screen); NetMultiplayer and NetLiveGame register 2 Players handlers; `replaceState` calls keep `history.state`. Checked: unit 158, browser 37 (new back test), network 4 (back in the lobby leaves the room, Rejoin Last Room returns), lint.

## T-009 follow-up — 2026-11-30

Owner confirmed the retired resources are deleted: Firebase project `bricks-8f56b`, Worker `bricks-operating` with its D1 database, and the `VITE_FIREBASE_*` and `VITE_OPERATING_ORIGIN` repository variables. Kept: Mailjet (sender `system@trythis.one`) and the shared `CLOUDFLARE_API_TOKEN` with its permissions. Both reported to the INFRA session.

## F-078 — 2026-11-27

Owner: the original sounds are sharp, the new ones very muted; sound sets to try out; "Kör rek a". `SOUND_SETS` in `src/audio/effects.ts` (original, muted, soft) for move, rotate and hard drop; `scheduleEffect(…, set)`; `BricksAudio` passes `soundSet` and has `previewSoundSet()`; `soundSet` in the personal settings (default original). Settings → Audio → Sound set (Segmented) with a sample. Test page and hosted copy mark the three sets in the game. Checked: unit 158 (sets differ, lock shared, default original), browser 36 (choice saved and restored).

## B-050 — 2026-11-27

Owner: ghost pieces in the piece's colour are hard to see for some pieces; "Kör A rek" (Q1 faint fill). Measured outline contrast against an empty cell: Retro down to 1.81:1, Tones 1.33:1, Vivid 2.65:1. `.board-cell.ghost` now: dashed border `color-mix(piece 55 %, white)`, background `color-mix(piece 18 %, transparent)`, no opacity (at least 5.5:1 everywhere). Comparison page published as an artifact; `docs/ghost-varianter.png`. Checked: browser 35 (new ghost style test), unit 157.

## T-009, T-015 and B-049 — 2026-11-27

Owner: "Kör a, b och c rek" (T-009 Q1 Transfer Host, Q2 owner deletes Firebase and the admin Worker, Q3 archive `feature/operating-controls`; T-015 Q1 all tests before publishing; B-049 Q1 Classic and Modern, Q2 also 2 Players).
- B-049: `rotatedPiece` gives I, S and Z two states (0 lying, 1 upright); engine and rules tests updated (the I wall-kick test now turns back to lying, kicked one column left).
- T-009: branch `restore-before-t009` pushed and listed with `feature/operating-controls` in `.github/archive-branches.txt` (the archive workflow tags and deletes them). Removed: Firebase client and screens in `src/multiplayer/` (kept: results, result views, snapshots, checkpoint validation, connection measurements, match clock, live options), `src/access/`, `modules/access-control/`, `server/operating/`, `wrangler.operating.jsonc`, `firebase/`, `firebase.json`, Firebase and operating tests, scripts and fixtures, `src/net/BackendChoice.tsx` (link check moved to `src/net/links.ts`), the `firebase`, `firebase-tools`, `@firebase/rules-unit-testing` and `miniflare` packages (about 670 packages). App opens `NetMultiplayer` directly; privacy text and Settings → Connection without Firebase; `ResultCollector` (Firebase only) removed from `results.ts`. Transfer Host (`room.handover`) in the lobby, covered by the two-player test. Docs: `AGENTS.md` rules, README, `docs/DEPLOYMENT.md` rewritten, Firebase and admin docs to `docs/archive/` with a notice, spec marked, ADR 0011 (0002 and 0003 superseded).
- T-015: `pages.yml` jobs `build` (lint, unit, build, artifact), `browser` (build, browser tests) and `deploy` (needs both); Firebase steps, the operating preview job and old branch triggers removed.
Checked: unit 157, browser 34, network 4, lint, build.

## B-048 — 2026-11-26

Owner: "Två gånger?", "Ja, gör så". `src/offline/register.ts`: `setUpdateSafe` (App: start screen, name screen, Settings, High Scores) and a waiting or newly installed worker is activated when safe, then one reload (at most one per 15 s); `registration.update()` when the page becomes visible. ADR 0010's "next time the app opens" now reads "as soon as it is downloaded and no game runs" (noted here, ADR unchanged as accepted record; this refines its consequence). Checked: simulated versions 2 and 3 (on the start screen: taken over by itself; during a game: not; back on the start screen: taken over); unit 229, browser 34.

## B-047 — 2026-11-26

Owner screenshots: the "+" hangs low; titles too close to the back button, once seen changing from thin to bold. `src/ui/TileIcons.tsx` (plus and hash as SVG, nudged up 4 % for the tile's darker bottom edge); `.subpage-bar` gap 16 px; `.subpage-title` gets the heading's bold display font itself, so the plain-text title in a room (SubpageBar `heading={false}`) matches. Checked: icon centres 0 px off the tile centre before the nudge; browser 34, network 4.

## F-074 Soft click in the game — 2026-11-26

Owner: "Låt oss prova med mjukt klick". `move`, `rotate` and `hardDrop` in `src/audio/effects.ts` replaced by the Soft click proposal (same specs as on the test page); lock and all other effects unchanged; no pitch variation. On the test page the old sounds are kept as "Tidigare" and Soft click carries "I spelet nu" (hosted copy updated with two text edits). Checked: unit 229, browser 34.

## F-074 hard drop proposals — 2026-11-26

Owner: "I vår ljudtest, kan du prova att även dämpa ljudet för en hårt släppt bit". Each proposal in `src/sfx-player/proposals.ts` got a `hardDrop`; the test page has a Hard drop button and the play sequence uses the proposal's hard drop (the lock sound stays today's). Measured offline: today's hard drop −20.8 dB, proposals −26.2 to −28.2 dB. Page rebuilt (`npm run sfx:player`) and the hosted copy republished. Nothing in the game changed.

## F-077 — 2026-11-26

Owner: "Vi tar bort det fallande bitarna i lobbyn. På startvyn provar vi att låta bitarna sväva lite i otakt". `FallingBricks` and its CSS removed; `tile-float` animation (translate and rotate, which add to each tile's own tilt) on `.menu-shell .brand-hero .brand-tile` with its own time, delay and tilt per tile; off with reduced motion. Checked: positions change over time, animation none with reduced motion; browser 34 (B-046 test waits for the menu before checking the unlock). T-009 proposed (Firebase-only features listed in the backlog).

## B-046 — 2026-11-26

Owner: the game page can be scrolled; stop it and let swipes work outside the board. `usePageLock` (`src/ui/page-lock.ts`) adds `page-locked` to <html> while a game is on screen (1 Player, both match screens): no overflow, no overscroll, no touch panning on the game screen. `Playfield` takes `swipeArea` (the game screen) and listens there with native pointer events, ignoring buttons and Hold. Measuring for cut-off content showed large phones in landscape (932 × 430, 926 × 428) up to 236 px too tall: the short-landscape media queries now also apply at `(max-height:500px) and (orientation:landscape)` (App.css and live-game.css), and the swipe instructions are compact there. Checked: 15 sizes × buttons/swipe fit; unit 229, browser 34 (touch test extended), network 4.

## F-076 — 2026-11-26

Owner: "Lägg modern före classic på ställen där man kan välja mellan dem". Order changed in `src/App.tsx` (Rules: Modern, Classic, Custom) and `src/net/NetMultiplayer.tsx` (Modern, Classic); the F-070/F-071 arrow-key test follows the new order. Checked: unit 229, browser 34, network 4.

## B-045 and F-075 — 2026-11-25

Owner: delay before the 1 Player screen; "1 player [ska] inte kunna stängas av alls"; "Kan 1 player då även alltid köras offline med pwa?"; F-075 Q1 rek, Q2 dimmed inactive button; "Rek på frågorna. Kör A och B rek". B-045: the admission check (`checkSolo`, CORS preflight + POST + D1 read) removed from `beginGame`; `/api/play/solo`, `controls.solo` and the admin page's 1 Player control removed (admin Worker deployed by merging `main` into `feature/operating-controls` with `[deploy operating]`). F-075: `src/offline/` (precache list, service worker source, registration, `useOnline`), build plugin in `vite.config.ts`, ADR 0010. Checked: unit 229, browser 34 (offline test new; B-040 test runs without a service worker), network 4, operating 3; a simulated new version is used on the second start; offline menu screenshot at 390 px.

## F-074 proposals — 2026-11-25

Owner: "Kan vi ta fram förslag på ljudeffekter när man flyttar och roterar bitarna som är lite mer dämpade?" Five proposals plus today's sounds in `src/sfx-player/proposals.ts`, played through the game's own voices on a generated test page (`npm run sfx:player` → `docs/sfx/player.html`, hosted as a Claude artifact). Levels measured offline in Chromium (rendered energy): today's move and rotate about −43 dB, the proposals −45 to −50 dB. Nothing in the game changed.

## F-073 and B-044 — 2026-11-24

Owner: "Kör A och B rek" (F-073 Q1 Cloudflare only, Q2 Ready replaces Guest approves settings and a settings change clears the guest's Ready, Q3 both not ready after a match; B-044 Q1 direction lock, Q2 one piece per swipe, Q3 swipe up hard drops, Q4 no hard drop by flick with Drop only). B-044: `src/input/swipe.ts` is now a `SwipeTracker` (move/end/stop) driven by pointer moves in `Playfield`; the game screens' `apply` returns whether the piece locked so the swipe stops. F-073: `src/net/NetLobby.tsx` (cards, record, mode cards, falling bricks), a `ready` message (round, settings revision) in `src/net/protocol.ts`, `headToHead` takes both modes. Checked: unit tests 227, browser suite 33, network two-player tests 4 (Ready, record, settings change clears Ready), screenshots at 390 and 320 px.

## F-072 — 2026-11-22

Owner: still trouble with Hard Drop on touch; "Kör A rek" (Q1 bar at the top when Hold is at the bottom or absent; Q2 only the both-drops pad). CSS: the first pad button spans the three columns, height `max(44px, 0.75 × button)`, icon sized by height; with Hold in the pad it spans the other two columns; with Hold at the top of the rotate buttons the pad's row gap is `1.1 × button + 8 px − Hold height`, so the pad is as tall as the rotate area and the bar lines up with Hold; the arrows own the whole gap. Settings preview follows. Measured at 320 × 568, 375 × 667 and 390 × 844 (top), Bottom, one rotate button, left-handed; layout tests now check the bar. Local: lint (no new warnings), unit 226, build, browser 33/33, `npm run test:net` 4/4. Firebase emulator suite: CI.

## B-043 — 2026-11-22

Owner: screenshots (narrow window: headline wider than the logo; wide side-by-side layout: two lines; middle size right), "Ta bort punkten också", "Kör A". The project ships no web font, so each device draws the headline in its own system font; `src/ui/fit-headline.ts` measures it on the device (at 100 px) and sets the size so it matches the logo's width (16–72 px), again when the logo changes size; `white-space: nowrap`. Headline without full stop; the project rule in `AGENTS.md` updated (owner's request). New browser tests at three sizes. Local: lint (no new warnings), unit 226, build, browser 33/33, `npm run test:net` 4/4. Firebase emulator suite: CI.

## B-042 — 2026-11-22

Owner: "Kör A". The name inputs are `player-name` / `settings-player-name` with `autocomplete="off"`, `data-1p-ignore`, `data-lpignore`, `data-bwignore`, `data-form-type="other"`; their forms are marked too. New browser test checks the markers. Not tried with a real password manager here. Local: lint (no new warnings), unit 226, build, browser 30/30, `npm run test:net` 4/4. Firebase emulator suite: CI.

## F-070, F-071 — 2026-11-21

Owner: Q1 only for that visit and changes saved; Q2 the loop 1 Player → 2 Players → High Scores → fullscreen → Settings; Q3 as recommended; "Kör A och B". `useChoiceKeys` orders choices by the number in `data-choice` and passes Shift on when Enter/Space choose; the whole start screen is the choice container. `showAllSettings` (set by a Shift-click on Settings, cleared when leaving) also shows the touch-only section with a note. `src/ui/settings-keys.ts` (`useSettingsKeys`): rows in reading order (segmented choices, switches, sliders, the stepper, key rows, single buttons and fields); up/down move, left/right change or move within a row; paused while a key or button is being chosen. Tests: new browser test (loop, Shift+Enter, rows, choice and switch by arrows, saved hidden setting, normal next visit); the F-066 test follows the longer loop. Local: lint (no new warnings), unit 226, build, browser 29/29, `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## F-069, F-060 decided — 2026-11-21

Owner: "Kör A rek. Vi behåller båda hold". Settings reordered (sections moved as whole blocks; the touch choices and the left-handed/controller switches now form a "Touch controls" section, shown only with a touch screen; Drop and repeat form "Controls"). F-060 closed: both Hold placements stay, Top first and by default. Local: lint (no new warnings), unit 226, build, browser 28/28, `npm run test:net` 4/4. Firebase emulator suite: CI.

## F-066, F-067, F-068, B-041 — 2026-11-21

Owner: "Kör alla rek" (Q1–Q6). `src/ui/choice-keys.ts` (`useChoiceKeys`): `data-choice` buttons in a container, `data-selected` drawn yellow, arrows move (wraps), focus moves the highlight too, Enter/Space click the selected choice unless typed into another control, never a repeat, and after a game ends only after 0.7 s; used on the start menu, the pause dialog (Resume last, default), 1 Player Game Over and `MatchResults`. F-067: `holdPlacement` default Top with `holdPlacementVersion: 2` (earlier saves move to Top once), Top listed first. F-068: CSS hides `.touch-controls` without `any-pointer: coarse`; `hasTouchScreen` hides the touch-only settings. B-041: Cancel above Reset, both on their own lines. Tests: new F-066 and F-068 browser tests; the B-014 test now expects a fresh Space after the guard to restart and a repeat not to. Local: lint (no new warnings), unit 226, build, browser 28/28, `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## F-065 — 2026-11-21

Owner: "Ja, lägg in att upp vrider också, och att skift är hold. Kan vi lägga in så att man kan lägga in ett extra val per funktion med tangentbordet?" and "Kör A rek". `KeyboardBindings` gains `second` (null or a key per action); `normalizeCode` treats left/right Shift, Ctrl, Alt and Meta as one key; `actionForCode` checks first then second keys; `remapKey(…, slot)` refuses any key in use (message names the action); `clearSecondKey`; `parseBindings` keeps saved second keys and gives saved maps from before ↑ and Shift only where free. Settings → Keyboard: two key buttons per action, + for an empty second key, × to remove one. Local: lint (no new warnings), unit 225, build, browser 26/26 (new: ↑ rotates, Shift holds, a second key is set, refused when taken, used in the game and removed), `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## F-057, F-058 — 2026-11-21

Owner: "Kör A och B rek" (Q1: the game ends when a piece locks with any part above the board or a new piece has no room above it; Q2: modern scoring in 1 Player only). Engine: `GameRules.spawnAbove` and `modernScoring`, `HIDDEN_ROWS`, `collides(board, piece, above)`, spawn one or two rows higher when blocked, lock-out ends the game, `modernClearPoints`, state `combo` / `backToBack` / `lastRotated`, `bonus` event; Battle garbage respects pieces above the board; views draw only visible cells; checkpoint validation updated (the Firebase checkpoint grows to about 1,020 characters, limit 8,192). Play rules: `above` (Modern) and `scoring` (never in a preset), labels in Custom, Modern summary text. Spec and `docs/ENGINE.md` updated. Local: lint (no new warnings), unit 223 (new: blocked top in Classic vs Modern, lock-out, checkpoint with a piece above the board; scoring table, T-spin double from a real rotation, plain double without), build, browser 25/25, `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## B-040 — 2026-11-21

Owner: "Kör A rek". `src/ui/reload-after-update.ts` wraps the two lazy 2 Players imports: a failed import reloads once (note in sessionStorage with the screen to reopen; no second reload within 60 s); `App` reopens 2 Players after such a reload; `LoadErrorBoundary` shows "Could not load 2 Players" with Try again and Main menu. Unit tests for the reload rules; browser test with the file missing once (reload, 2 Players opens) and permanently (message, Main menu works). Local: lint (no new warnings), unit 221, build, browser 25/25, `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## T-014 test fix — 2026-11-21

CI for F-061 failed in the T-014 test, not in F-061: the room chooses the piece seed and the simple planner finds a two-line clear for about 7 in 8 seeds (174 of 200 measured), so seed 965151569 had none. The test now plays out a round without a plan and starts a rematch with a new seed (up to six rounds). The rematch path was checked by forcing it once; `npm run test:net` 4/4 twice.

## F-061 — 2026-11-21

Owner: "Kör A och B rek" and "Den egna layouten behöver en funktion för återställning" (editor from Settings → Edit layout, Done and Reset at the top). `src/ui/custom-layout.ts` (model, parsing, keep-on-screen, resize, place from the drawn standard layout), `src/ui/LayoutEditor.tsx` (copy of the 1 Player screen with sample pieces, dashed frames with corner handles, keyboard nudging, board slider, Reset, Done; landscape asks to turn the device upright), `customLayout` in personal settings, `TouchControls` places the groups with `--x/--y/--s` (CSS only upright), 1 Player board via `--board-auto × --board-scale`. ADR 0009. Local: lint (no new warnings), unit 219, build, browser 24/24 (new: edit, use in the game with a working moved button, Reset back to the standard places), `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## F-059 — 2026-11-21

Owner: "Vi kan ta bort row. Den känns överflödig". `touchLayout`/`touchLayoutVersion` removed from personal settings (old values ignored), `TouchControls`/`TouchPreview` always Split for buttons, the Layout choice and all `.touch-row` CSS removed; browser layout tests now cover both Hold placements only, and the iPad landscape tests cover Buttons and Swipe. Local: lint (no new warnings), unit 217, build, browser 23/23.

## F-056 — 2026-11-21

Owner: "Kör A rek" (Q2: in Settings next to the touch-control choices, defaults as today). `src/input/repeat.ts` has `repeatTiming(delay, speed)` (delay 110 / 160 / 230 ms, sideways interval 80 / 48 / 28 ms, soft drop 65 ms) and `HeldInputs` takes the timing; personal settings `repeatDelay` and `repeatSpeed` ('normal' by default); `TouchButton` uses the same timing; 1 Player, Firebase and Cloudflare matches pass the player's choice. Local: lint (no new warnings), unit 217, build, browser 28/28, `npm run test:net` 4/4, operating 3/3. Firebase emulator suite: CI.

## B-039, B-036, T-014 — 2026-11-21

Owner: "Kör A–C rek" (Q1: touch controls whenever there is a touch screen and no mouse). B-039: `@media (min-width: 901px) and (hover: none) and (pointer: coarse)` shows `.touch-controls` and `.mobile-pause-button`, hides keyboard hints, puts Split in fixed bottom corners (`--touch-size` up to 64 px) in 1 Player and matches, and shrinks the board for Row/Swipe (1 Player playfield, match `--chrome: 314px`). Measured 1 Player at 1024 × 768, 1180 × 820, 1366 × 1024, 1024 × 1366 (Split and Row): no overlap with board or side columns, no scrolling; matches at 1024 × 768 and 1180 × 820; desktop without touch unchanged. New browser tests (iPad landscape Split and Row, mouse computer). B-036: Battle help text. T-014: `tests/net.e2e.mjs` plans a two-line clear from the host's kept seed (`tests/fixtures/plan-inputs.ts`, Classic rules) and checks Pending/Applied and nine grey cells per row on the guest. Local: lint (no new warnings), unit 216, build, browser 28/28, `npm run test:net` 4/4 (twice), operating 3/3. Firebase emulator suite: CI.

## B-037, B-038 — 2026-11-20

Owner: "Kör A och B rek" (Q5: Hard Drop a normal button again, gap kept; Q6: boards grow on tablets, top as wide as the boards, touch controls at the edges). B-037: B-035's `pointer-events: none` and 30 % strip removed; Hard Drop's touch area ends at its bottom edge, the row below owns the whole gap; real taps low and high on the button hard-drop. B-038: `live-game.css` sizes the own board through `--board` (phone formula unchanged; 480 px cap on portrait tablets from 600 px wide; 320 px cap above 900 px), and from 600 px wide `.match-bar` and `.score-row` are `--board + 8px + --side (+ 18 px with the Battle meter)` wide; landscape phones keep their grid. Measured with two local players at 768 × 1024, 810 × 1080, 820 × 1180, 1180 × 820, 1280 × 800 (also Battle), 390 × 844, 320 × 667 and 844 × 390: bar edges match the boards from 600 px, no scrolling. Found B-039 (no touch controls above 900 px, e.g. iPad landscape). Local: lint (no new warnings), unit 216, build, browser 25/25, `npm run test:net` 3/3, operating 3/3. Firebase emulator suite: CI.

## B-035 — 2026-11-20

Owner: "Kör A rek" (Q4: more space and the lower row owns the gap and the lowest part of Hard Drop). Two-row Split pad: `row-gap: max(8px, 25 % of a button)`; Hard Drop has `pointer-events: none` and answers through its `::after` area, which ends 30 % above its bottom edge; left, soft drop and right reach up through the gap to that line. Measured at 320 × 568, 375 × 667 and 390 × 844 (Hard Drop zone from 10 px above the button to 30 % above its bottom), real touch taps checked (low tap = soft drop, high tap = hard drop), match screens still fit at 320 × 568, 320 × 667, 375 × 667, 390 × 844 and 844 × 390. Local: lint (no new warnings), unit 216, build, browser 25/25, `npm run test:net` 3/3. Firebase emulator suite: CI.

## Second run A: B-030, B-033 — 2026-11-20

Owner: "Kör A". B-030: `live-game.css` phone rules (≤ 480 px: label hidden, chips 10 px padding and not shrinking, connection chip dot-only with the text visually hidden and as `title`; a first version kept the text down to 390 px, which CI's Chrome drew 10 px too wide), countdown chip reads Connected in `NetLiveGame`; `tests/net.e2e.mjs` checks the chip during the countdown and the bar at 320, 375 and 390 px, then waits for the countdown to end. B-033: Row touch size in short landscape capped to the height left below the board; half-height Next/Hold boxes below 340 px height. Local: lint (no new warnings), unit 216, build, browser 25/25, `npm run test:net` 3/3 (twice), operating 3/3; 1 Player measured in seven landscape sizes (Row and Split) and the match bar at six widths. Firebase emulator suite: CI.

## Run A: B-034, F-060, F-063, F-064 — 2026-11-20

Owner: "Kör A rek" (Q1: the logo may get smaller on smaller phones to fit over the board). B-034: match side column compacted on phones in portrait (later Next pieces side by side, half-height preview boxes via a `--shape` ratio on the preview grid, smaller opponent board below 600 px height, `.duel-boards` no longer shrinks under the controls); measured with two local Cloudflare players at 320 × 568, 320 × 667, 360 × 640, 375 × 667, 390 × 844, 412 × 915 and 844 × 390: level and lines above the controls, no scrolling. F-060: `holdPlacement` personal setting ('bottom' default, 'top'), Hold inside `.touch-rotate.with-hold` with its own touch areas, Settings choice and preview. F-063: phone portrait game layout and top bar share the columns `var(--board-w) 76px`. F-064: `runsAsInstalledApp` (display mode at page open, iPhone `navigator.standalone`). Local: lint (no new warnings), unit 216, build, browser 25/25 (layouts now with both Hold placements, no overlapping buttons, logo and Pause alignment), `npm run test:net` 3/3, operating 3/3. Firebase emulator suite: CI.

## F-062 — 2026-11-20

Owner: "Döp om till vivid". The Block colors label Modern → Vivid (stored value unchanged, so saved choices keep working). Local: lint, build, browser 20/20.

## CI fix after runs C and D — 2026-11-20

The Firebase emulator suite (CI only) failed for runs C and D: the match screen at 320 × 667 was 5 px taller than its box. Cause: run C set `overflow: clip` on `.multiplayer-game`, which is a fixed, scrolling screen (`overflow: auto`), so it no longer scrolled and the touch areas' extension below the last buttons counted as overflow. `.multiplayer-game` scrolls again and its touch areas stay inside its padding (at most 8 px below and 12 px to the sides). Its 20-odd px of sideways overflow on phones comes from the match top bar (B-030), not from this change. Local: lint, browser 20/20, `npm run test:net` 3/3; Cloudflare match measured at 320 × 667, 390 × 844 and 844 × 390 (height fits).

## Run D: Rules Classic / Modern / Custom (F-046, F-052 – F-055) — 2026-11-20

Owner approved ("Kör C och D rek": Q4 Cloudflare matches choose Classic or Modern, Firebase stays Classic; Q5 one high-score list with a label; Q7 Custom starts from the preset chosen before, with a one-line summary under Classic and Modern). Engine (`src/engine`): `GameRules` (bag, kicks, lockDelay, preview) in the state with `queue`, `lockFrames`, `lockResets`, `lowestY`; `drawPiece(randomizer, useBag)` deals shuffled bags with the same generator (Classic order unchanged); the orientation tables already were SRS, so `kickOffsets` adds the standard JLSTZ and I tables; lock delay 30 frames with 15 move/rotate restarts, given back on a new lowest row. `src/play-rules.ts` holds the presets, Custom and the score label. Checkpoint validation (1 Player, Firebase recovery, F-038) checks the rules, queue and lock state; Firebase's recovery payload stays under its 8 KB limit and its rules are unchanged. Cloudflare `NetSettings.hold` became `rules` (old and new clients cannot share a room). New tests `tests/rules.test.ts` (bag permutation and I gaps for four seeds, queue order, I kick at the wall, lock wait/restart/limit, checkpoint rules). Found and fixed during the run: the queue pieces had no width, and three next pieces made landscape phones scroll (side by side there now). Observation recorded as B-033 (older 5 px overflow at 667 × 375 Row). Local: lint, unit tests 215, build, browser 20/20, `npm run test:net` 3/3.

## Run C: B-032, F-047 – F-051 — 2026-11-20

Owner approved ("Kör C och D rek") and added a standing rule: every new or changed element follows Bricks' design and animations; ask when unsure (now in `AGENTS.md`). B-032: invisible `::after` touch areas under each button (half the gaps, the rotate buttons' corners, towards the edges; containers pass touches through), measured with an `elementFromPoint` sweep: Split 35 % → 89 %, Row 45 % → 90 %; `.game-shell` and `.multiplayer-game` clip them so they never make the page scroll. F-050: `TouchControls` and `TouchPreview` take `holdEnabled`/`holdAvailable`; asked the owner during the run: seven Row buttons do not fit at 44 px, so they may be drawn down to 36 px (chosen with the recommendation). F-048/F-049: settings removed (old saved values ignored), `crossFade` moved to `src/ui/motion.ts` and also used for the result screen and the return to the lobby. F-051: `--line` #2C3352 → #3A4268. Local: lint, unit tests 209, build, browser 20/20 (Row allows 36 px buttons), `npm run test:net` 3/3; Hold tapped in Split, Row, left-handed, one drop button, 320 px and landscape without page scrolling.

## Run B: B-031, F-043 – F-045 — 2026-11-19

Owner approved ("Kör B", Q1 with recommendation). B-031: the QR code's SVG now takes its height from its width (`height: auto`, square) instead of `height: 100%` in a box sized by `aspect-ratio`; WebKit could not be tested here (only Chromium), so the owner checks it on the iPad. F-043: `crossFade` in `App.tsx` is used for screen changes and the server switch (checked: two view transitions for two switches, choice saved). F-044: Copy Invite Link uses `back-button` in both lobbies. F-045: `--hero-tile` on the menu; measured equal logo and button widths at 320, 390, 430 (306 px on common phones), 768, 810 and 1024 px portrait. Short landscape phones scroll the start screen (464 px at 844 × 390) as before this run. Local: lint, unit tests 209, build, browser 20/20, `npm run test:net` 3/3.

## Run A: B-026 – B-029, F-040 – F-042 — 2026-11-19

Owner approved ("Kör A rek med First brick in", after design screenshots and an animated countdown proposal). B-028: `NetLiveGame` stops its game loop and music once the match is abandoned (quit message or the opponent gone); the end-to-end Battle test now checks that the board stays unchanged. B-029: `src/ui/StartCountdown.tsx` replaces "Starting in N…" (role status "First brick in N"; bricks drop with a CSS animation, off with Interface animations off or reduced motion). F-041: `touchLayoutVersion: 2` in the personal settings; a saved Row without it reads as Split once. Found by the browser layout test: Split did not fit on landscape phones (844 × 390 scrolled by 87 px), so short landscape screens put the Split buttons in the corners beside the board, and the landscape match column stacks the pad above the rotate buttons; the layout test now runs both layouts at five sizes (20 tests). F-040 needed the gap in all three button-size formulas (1 Player, phone portrait, match), or the match row reached the screen edges. Local: lint, unit tests 209, build, browser 20/20, `npm run test:net` 3/3; screenshots of iPad portrait, lobby, QR closing, countdown and matches in portrait and landscape.

## T-011, T-012, F-039 — 2026-11-19

Owner approved ("Kör A", then Q1 both versions, Q2 keep the caps). T-011: network-kit's update template as `.github/workflows/update-network-kit.yml` (Bricks' room options for the smoke test; lint, unit, build, browser and Cloudflare tests); a first manual run found no 0.15 fix and announced 0.17 with an issue. T-012: network-kit 0.17.0 vendored (no code changes needed; caps per room now 150,000 messages and 240 active minutes a day). F-039: `src/net/InviteQr.tsx` uses network-kit's `qrSvg`, in both lobbies. Local: kit smoke test, lint, unit tests, build, browser 15/15, `npm run test:net` 3/3; QR checked on an emulated phone. The room server's deploy check first saw the old 0.15.1 answering right after the upload; `rooms.yml` now waits until `/rooms` answers with the vendored version, and the redeploy confirmed 0.17.0.

## B-025 — 2026-11-19

Owner approved ("Kör a"). network-kit 0.13.4 → 0.15.1 vendored (changelog: Playtest is optional, nothing to change in Bricks; does not close live rooms). Local: kit smoke test with Bricks' options, lint, unit tests, build, browser 15/15, `npm run test:net` 2 of 2; local workerd answers the status preflight from https://bricks.trythis.one with `x-admin-pass` allowed.

## F-038 — 2026-11-19

Owner approved ("Kör A"). `src/net/checkpoint.ts` (save/read/validate the own game, Battle counters, own and opponent stream state, opponent's local id; reload catch-up capped at 3 s) with unit tests; `NetLiveGame` restores from it, saves every 500 ms and on `pagehide`, and sends its board, attack total and finish again when the opponent comes back; `NetMultiplayer` keeps `#room=CODE` in the address while in a room, continues the saved game for the same round, and sends the local player id again at each start (a race could store the opponent under the room id; found by the new reload test). New end-to-end test: reload mid-match, same board, both devices store the same match. Local: lint, unit tests, build, browser 15/15, `npm run test:net` 6 of 6 after the fix.

## F-028, F-036 — 2026-11-19

Owner approved ("Kör A rek"). Restore point tag `archive/restore-before-f028` made first. Room Worker `bricks` (network-kit 0.13.4 vendored; host-run relay, two player seats, `lateJoin: 'never'`, `ownerLeave: 'pass'`, 5 s countdown, auto pause after 2 s, 2 s heartbeat, admin game `bricks` mode `duo`, EU) deployed by `.github/workflows/rooms.yml` (first deploy needed a re-run: Cloudflare's "Worker does not exist" right after the first upload). Client `src/net/`: `protocol.ts` (message types, receiver checks, `OpponentStream`, shared match id, local player id) with unit tests; `NetMultiplayer.tsx` (host/join/links/lobby/settings with optimistic host edits/approval/start/rejoin/notices); `NetLiveGame.tsx` (engine and views as the Firebase match, boards every ≥100 ms newest-only, attacks and finishes reliable, pause, quit, results). `main.tsx` keeps Cloudflare links in the address. F-036: `connection-stats.ts` with tests, measured in both live views, `ConnectionComparison` in Settings. Tests: lint, unit tests, build, browser 15/15, `npm run test:net` and a new CI job `net-e2e` (not holding back deploys yet). The first CI runs failed in both multiplayer suites: the last player to finish goes straight to the result screen before the test sees "Game over" (B-021, B-024; a race in the tests, not the game); the helpers now accept the result screen.

## F-037 — 2026-11-18

Owner chose "as in NES" after a comparison with community analysis of NES Tetris (the game checks the sixth row from the top at each lock, no margin). `nextDangerState` now equals `isDangerStack` (top six rows); `SAFE_ROW` removed; test updated. Owner asked for this change in the Bricks chat, so it was made here rather than in the music studio chat. Local: lint, unit tests, build, browser integration 15/15.

## B-022, B-023 — 2026-11-18

Owner approved ("Kör A"). B-022: `icon-maskable-192/512.png` (dark background to the edges, tilted tile at 66 %) with `purpose: maskable` in the manifest; the existing icons are `purpose: any`. B-023: every `:hover` rule in `App.css` wrapped in `@media(hover:hover)`; on an emulated phone the fullscreen button keeps its normal border after hover. Local: lint, unit tests, build, browser integration 15/15.

## F-034, F-035, B-020, B-021 — 2026-11-18

Owner approved ("Kör alla"). F-034: `src/input/drop-mode.ts` (`DropMode`, `actionAllowed`, legacy parsing) with unit tests; `PersonalSettings.dropMode` with `hardDropEnabled` kept in step for the engine and checkpoints (no engine or rules change); both apply paths filter disabled drops; touch row/split and the Settings preview show one drop button as a centred row; swipe instructions and the keyboard hint follow the mode; browser test updated. F-035: favicon SVG and 192/512/180 px PNG icons with the tilted orange B tile on the dark background. B-020: hero tile size also limited by the width. B-021: robust `finish()` with diagnostics. Local: lint, unit tests, build, browser integration 15/15, the Score Duel emulator test passed 3/3 locally (the whole rooms file stops at 60 s locally, also on unchanged main; CI is the gate).

## F-033 — 2026-11-18

Owner approved ("Kör rek a"). `src/ui/fullscreen.ts` (support check, enter/exit with webkit fallbacks, remembered choice, restore on first input except on the button) with unit tests; icon button `data-fullscreen-toggle` in `.menu-tools` beside Settings, hidden without browser support; `public/manifest.webmanifest` (relative paths, `display: fullscreen`), 192/512 px icons and a 180 px Apple touch icon rendered from the favicon; Apple web app meta tags. Local: lint, unit tests, build, browser integration 15/15; emulated phone: button toggles fullscreen and the stored choice, manifest served; menu fits at 320 px (a pre-existing 1 px overflow from the hero logo recorded as B-020).

## F-032, B-019 — 2026-11-18

Owner approved ("Kör A"). F-032: logo tiles at most 34 px (`--logo-tile`), the brand lifted by 8 % of a tile (the tiles' average stagger); measured centre now equals the Pause button's centre at 320–430 px wide. B-019: Split width budget reserves 32 px between the pad and the rotate buttons (was 16); buttons 63 px instead of 66 px at 412×720. Board size unchanged. Local: lint, unit tests, browser integration 15/15.

## F-030, F-031 — 2026-11-18

Owner approved ("Kör A och B rek"). F-030: `user-select:none` and `-webkit-touch-callout:none` on `body` in `src/index.css`, text fields re-enabled. F-031: logo tiles up to 40 px; on portrait phones `--touch-size` follows the free height below the board (`--board-w`, `--controls-h`) and the width, capped at 84 px; the Settings slider is gone, the game passes 72 px (landscape/tablet cap) and the match screen 56 px. Local: lint, unit tests, build, browser integration 15/15 (after fixing a row overflow with Hold and a landscape logo overflow); board size unchanged at 320×568 – 430×860; full-page select-all selects no text. Needs the owner's check on a phone.

## B-018 — 2026-11-15

Owner approved ("Kör A"). `-webkit-tap-highlight-color: transparent` on `:root` in `src/index.css` (inherited by every button). Local: lint, unit tests, build; emulated Pixel 7 shows a transparent tap highlight on all menu buttons. Needs the owner's check on a real phone.

## T-006, T-007 — 2026-11-15

Owner approved ("Kör A"). T-006: *Privacy* section at the end of Settings (`App.tsx`, `.privacy-list`). T-007: searched player-facing text, assets and metadata for "Tetris"/"NES" (none; only code comments and the music test player's Swedish category names); Modern block colors were reassigned and then reverted at the owner's request (parked as F-027). Spec still says "tetrominoes" (generic shape name, left). Local: lint, 193 unit tests, build, browser integration 15/15.

## F-023, F-024, B-016 — 2026-11-12

Owner approved ("Kör"). Personal settings `rotateButtons` ('one' | 'two', default two), `touchLayout` ('row' | 'split') and block colors value `tones`; `TouchControls` renders row or split layouts, `TouchPreview` in Settings; `actionsForSwipe` takes board bounds for left/right-half taps; Tones palette computed in `level-palettes.ts` (HSL, short way round the hue circle). Touch buttons may shrink to 44 px so six fit at 320 px. Local: unit tests 176 pass (6 firebase/miniflare suites cannot run here), browser integration 15/15; screenshots of row/split at 390 and 320.

## F-021, F-022 — 2026-11-12

Owner request ("Titta på … animationer", "Kör en inställning för effekter"). New personal settings `interfaceAnimations` and `gameEffects` (default on). Board effects via `lineClearEffect` (unit-tested) and Web Animations in `Playfield`; CSS overlay for clearing rows; view transitions through `document.startViewTransition` except into the game. Local: unit tests 176 pass (6 firebase/miniflare suites cannot run here), browser integration 15/15; animation frames checked in a harness.

## Run 5: F-015 – F-020, B-004 – B-010 — 2026-11-12

Owner approved ("Vi kör A-C") after a full screen review (mockups R1–R6 in the design canvas). Group B: input-modality focus rings (`src/ui/input-modality.ts`), 700 ms Play Again guard, zero-point games dropped from high scores, bounding-box previews (`previewShape`), aligned top bars, admin `scrollbar-gutter`, new pause dialog and name entry, consistent outlines and room chip. Group A: `ResultViews.tsx`/`results.css` rewritten (player cards, Battle comparison, `headToHead`, `archiveOwner`, top 3, sticky actions); game over and High Scores use shared `score-cards` rows. Group C (B-004): snapshot writes spaced from their start (`SNAPSHOT_SPACING_MS` 250, poll 40 ms), rollback and retry of failed writes; rules unchanged. Local: unit tests 174 pass (6 firebase/miniflare suites cannot run here), browser integration 15/15; harness screenshots at 320, 390 and 844 wide. Emulator suites run in CI. B-004 still needs a two-device check by the owner.

## F-010, F-011 — 2026-11-12

Owner approved ("Kör A"). Match screen (`LiveGame.tsx`, `live-game.css`): Battle debug line visually hidden, opponent board heading visually hidden (name stays in the score row), level/lines in a new side-column block (`side-stats`), own stats row hidden, `--chrome` reduced so the board grows on short screens (320×667: 184 → 194 px). 2 Players start (`MultiplayerScreen.tsx`, `App.css`): Host/Join cards, tile-based room-code entry over a transparent real input (label "Room code" kept), `SubpageBar` gained `headingRef` and `aside` ("Playing as"). Local: unit tests unchanged (170 pass; 6 firebase/miniflare suites cannot run here); harness screenshots at 390×844, 320×667, 844×390, 1280×800 — no overflow, touch targets ≥ 48 px. Emulator suites run in CI.

## F-012, F-013, F-014, T-004 — 2026-11-11

Owner approved ("Kör b och c"). UI: new `SubpageBar` (back icon + title) on Settings, High Scores and 2 Players; High Scores tabs with empty-state actions (the match result screen keeps its own headings); menu "Playing as" opens settings and shows the best 1 Player score. Tests updated for the new accessible names ("Back to menu", score tabs). Local: browser suite 15/15; unit tests unchanged (firebase-dependent suites cannot run here); emulator suites run in CI. T-004: `HANDOVER.md` → `HANDOFF.md`, `AGENTS.md` reduced to a reference to the shared rules v1.0, Bricks rules moved to HANDOFF.md, backlog priorities High/Medium/Low, Done table, ADR 0007.

## T-002 / T-003 — public release on bricks.trythis.one — 2026-11-11

Owner completed: `VITE_OPERATING_ORIGIN` repository variable, Cloudflare CNAME (DNS only), GitHub Pages custom domain, Firebase authorized domain. Agent: Worker `GAME_URL` → https://bricks.trythis.one/ (deployed via `[deploy operating]`), `feature/visual-refresh` → `feature/operating-controls` → `main`. Publishing rule changed: push to `main`. Live checks are the owner's (this environment cannot reach the site).

## F-009 — shared music test player — 2026-11-11

Owner request. Merged `main`'s music proposals (`docs/music/`, owner stable-BPM rule in the HANDOFF.md project rules). New generated player `docs/music/player.html` (`npm run music:player`, source `src/music-player/`) in the game's style; *Bricks Theme* plays through the game's scheduler and the extracted `VoicePool` (`src/audio/web-voices.ts`), proposals through `docs/music/engine.js`. Local: audio unit tests 10/10; headless Chrome check at 390×844 and 1280×900 — playback starts, BPM 132→172 with danger, switching to Night Shift (120) and Troika (150) works, no console errors, no horizontal overflow. Open decision: whether Bricks Theme keeps its danger tempo rise (owner stable-BPM rule applies to new music).

## B-003 — faster opponent board — 2026-11-11

Owner approved ("Kör b3"). Snapshot interval 500 → 200 ms (`SNAPSHOT_INTERVAL_MS`), with matching rule changes for snapshots, recovery checkpoints and Battle attacks. Docs: ADR 0002, FIREBASE_QUOTA, MULTIPLAYER. Tests: gate unit tests and the rooms budget check use 200 ms. The owner published the rules on 2026-11-11; the client was then deployed to the Worker preview.

## B-002 — shared start in Score Duel — 2026-11-10

Owner approved ("Kör b2"). Cause: Score Duel gravity started at each client's mount, i.e. when the "ready" write arrived (host first). Fix: `startCatchUp` in `src/multiplayer/match-start.ts` advances a fresh round from the shared countdown end (capped 3 s); Battle unchanged (shared frame clock), restored games unchanged. Tests: unit test in `tests/match-start.test.ts`; `tests/firebase.rooms.mjs` (clock-skew test) now checks that both first pieces are within one row. Local: unit 170 pass (6 environment-only failures as before), browser 15/15.

## Run 2 — lobby, match screens and match sounds (F-002, F-004, F-005) — 2026-11-10

Owner approved ("Kör"). Lobby, two-player match and 1 Player screens follow the sketch; multiplayer sound effects are wired without engine changes (counter deltas in `LiveGame`, countdown in `MatchStartPanel`). Test updates in `tests/firebase.rooms.mjs`: Match mode is now a radio group, and Next/Hold (`.live-previews`) moved to the side column outside *Your game*. Local: browser integration 15/15, typecheck clean; a local harness (stubbed Firebase) confirmed the match screen fits without scrolling at 320×667, 390×844, 844×390, 800×600 and 1280×800 in both modes. Firebase emulator suites are not runnable here; CI is authoritative.

## Run 1 — admin page and settings (F-001, B-001, F-003) — 2026-11-10

Owner approved ("Kör"). Admin page and Settings now follow the sketch's structure and behavior; Revoke only for active unexpired invitations. Updated `tests/operating.browser.mjs` (segmented controls, tabs, new expired-invitation check) and `tests/browser.integration.mjs` (heading "Settings", stepper, Swipe radio). Local: operating browser 3/3, browser integration 15/15, typecheck clean; six unit tests that need `firebase`/`miniflare` cannot run in this sandbox (fail identically without the change), so CI is authoritative. Remaining sketch work: F-002, F-004, F-005 (run 2).

## Visual and audio refresh — 2026-11-10

Owner approved ("Kör") a refresh based on the Claude design sketch and sound test page. Built on `feature/visual-refresh` (from `feature/operating-controls`):

- New audio from scratch: original four-channel theme (pulse lead, pulse arpeggio, triangle bass, noise drums), look-ahead scheduling, danger tempo with hysteresis, 22 named effects. See `docs/AUDIO.md`.
- New visual design (spec section 5.0): navy theme, tile logo, five-button touch row, tappable Hold box, restyled menus, settings, lobby, match and results.
- New Personal Settings: Block colors (Change by level / Classic) and Ghost piece (off by default). Two-color NES-style level palettes.
- Admin page restyled with unchanged element IDs and behavior.
- Local checks with the available toolchain: unit tests, the 15 single-player Chromium tests and the 3 operating browser tests passed against a local build. Full CI (lint, build, Firebase emulator and two-session tests) runs on GitHub.

Open follow-up work is tracked in `docs/BACKLOG.md` (F-001 to F-008, B-001, T-001, T-002).

## Reusable operating controls — current checkpoint, 2026-11-10

The authoritative current setup, resources, failure diagnoses, next steps and
environment limits are in [HANDOFF.md](HANDOFF.md). Continue on
`feature/operating-controls`; public Pages activation remains pending.

- Worker application `498c293` passed complete CI, deployment and live admin,
  game-entry and policy checks:
  https://github.com/BadBagel47/bricks/actions/runs/42533876102 .
  Preview: https://bricks-operating.l8p1.workers.dev/admin/ .
- Owner confirmed first real Mailjet login reaches settings after browser-only
  subject generation, D1 insertion and the Firebase allowlist entry. Owner has
  no local Node and chose the local HTML helper. Private values were not shared.
- Owner provisioned the EU D1 database, DB binding, Worker secrets, GitHub
  deployment token, verified sender `system@trythis.one`, Firebase publisher
  key, initial On/On policy and operating-aware rules. Actual live policy reads
  pass. Six D1 tables were confirmed in Console; detailed remote schema/index
  verification and restored Google policy readback remain pending.
- The legacy key-creation constraint required a temporary Bricks-project
  exception; owner reports restoring inheritance. The managed constraint alone
  was not the blocker. See setup guide for the exact procedure and scope.
- Live access failures were repaired with manual redirect handling and unbound
  native fetch calls, tested in actual workerd. Private invitation Not found
  was repaired by avoiding Static Assets' index.html canonical redirect.
- Latest observed local checks: 181 unit/runtime/adapter tests, lint/build pass.
  Complete feature CI passed gameplay, operating/helper and Firebase suites;
  recorded suite counts: 15, 3 and 51 respectively. Emulator private play and
  post-revocation snapshots passed; an owner-completed production private match
  has not yet been confirmed.
- Next: fresh invitation in two browsers, start a match, then production
  closure/draining/session/revocation checks before Pages rollout. Do not reset
  existing policy or remove private-room protection.
- Mailjet replaced the earlier Resend plan. Links last 1 hour, sessions 8 hours;
  cap 90 attempts/project/day. Reported provider allowance 200/day, 6,000/month
  is shared with other projects. Ordinary quota protection remains a priority.
- Architecture/reuse: [OPERATING_CONTROLS.md](docs/OPERATING_CONTROLS.md).
  Private provisioning and staged rollout: [OPERATING_SETUP.md](docs/OPERATING_SETUP.md).
  Other projects need distinct secrets/database/origins and their own adapter and
  authorization tests. No paid plan or later Phase 4 work is authorized.
- Recommended model: GPT-6.1 Sol Medium; Terra High for difficult access/rules
  issues, Luna for copy-only tasks.

## Historical milestone record

The sections below preserve observations at their original checkpoint. Statements
such as “pending”, old test counts or “not deployed” are historical; use the current
checkpoint above and HANDOFF.md for present status.

## Milestone 3.11
- Owner confirmed rules published. Main `da4009e` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42403753502. App code matches tested `0ddf8c4`.
- Owner authorized rematches with consolidated manual review. Results now offer Rematch, returning to the same lobby/settings; both participants must enter that lobby before the current host can start the next countdown. A player reviewing results cannot be silently pulled into a new game.
- Added two bounded role slots for round readiness, tied to UID, exact live connection, role revision and previous match ID. Ready intent is idempotent and event-driven; results withdraw this connection's intent. Superseded async intent operations are aborted so old cleanup cannot delete a newer explicit consent.
- Fresh guest approval is bound to the previous match ID in addition to settings and role generations. Starting/cancelling an attempt consumes approval; host transfer also invalidates it. Active countdown approval remains bound to its frozen previous ID.
- New starts freeze roundVersion 1 and previousId. Server creation/readiness/approval checks block stale consent and legacy rematch bypass; readiness withdrawal cancels a countdown before gameplay. Legacy first/active matches remain supported/cancellable during rollout.
- Every new round has a different ID and seed (repeated RNG output is adjusted), with fresh engine/Battle/collector instances. Old snapshot, attack and finish records are ignored by match identity; both players' local result history remains intact. Countdown display refreshes time immediately for a subsequent attempt.
- Added unit and server tests for intent schema, exact connections/roles/rounds, approval consumption, fresh seed wrapping, stale/forged intents and protocol migration. Real two-session tests cover readiness while the peer reviews results, fresh approval, transfer between rounds, reused settings, new ID/seed, cleared Hold/board/score/penalties and preserved history. Full branch CI passed for `0ddf8c4`: https://github.com/BadBagel47/bricks/actions/runs/42402648129 . Includes real Battle rematch, one-sided readiness blocking, fresh approval, current-host handover, new ID/seed, retained defaults/history, zeroed play/Hold/attack state and all prior suites. Pages deployment was skipped as intended.

## Milestone 3.10
- Main `5744540` passed complete CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42327837605 . Includes both-device archives, quota-error retry, retained results after peer exit, reload/name-change persistence, focus/mobile width checks, Battle ranking/statistics and all existing suites. Live: https://badbagel47.github.io/bricks/?v=5744540 .
- Owner authorized full match results and local highscores, with consolidated manual review. Completed Score Duel/Battle now show a full results page with both historical names, scores/levels/lines, winner/draw, point difference, Battle survival/attack counters and the relevant local ranking.
- A per-match collector emits exactly once after own final acknowledgement and the opponent's current terminal data (plus both Battle finishes). It can finish after the game view unmounts if an acknowledgement is late. Frozen results stay visible when the other participant leaves; incomplete/disconnected matches do not create records.
- Version-1 local match archive stores both participant records atomically on each device, deduplicated by match ID (individual record IDs are match+UID). Web Locks serialize same-origin tab writes where supported. Storage errors are visible and retryable; corrupt/future envelopes and quota failures do not overwrite history. No Firebase result writes/listeners/rule changes.
- Score Duel top ten includes both participants, by points, then earlier match date and record ID. Battle aggregates by UID and ranks wins, win percentage (all completed games including draws), total points, then UID; historical names remain in per-match records, with latest recorded name used only as the aggregate label.
- Added mode-specific rankings to High Scores; solo highscores remain separate. Result navigation offers Return to lobby and Main Menu; dedicated rematch/readiness/approval coordination remains 3.11.
- Added seven unit tests for partial/stale/unacknowledged finals, delayed acknowledgements, frozen names, Battle draws, duplicate/concurrent persistence, storage failure protection and ranking identity/ties. Expanded two-session tests for both-device archives, retry after quota failure, retained results after peer exit, reload/rename persistence, results focus/mobile overflow and Battle statistics/ranking. Complete main CI passed for `5744540` (https://github.com/BadBagel47/bricks/actions/runs/42327837605); publication succeeded.

## Milestone 3.9
- Main `1eaa086` passed complete CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42323293594 . App code is unchanged from checked `8a90d27`. Live: https://badbagel47.github.io/bricks/?v=1eaa086 .
- Owner confirmed publication of the checked Battle rules on 2026-11-07. Proceeding with deployment of the unchanged tested client; no manual game review is required now.
- Owner authorized Battle penalties while retaining consolidated manual playtesting. Multi-clears generate 0/1/2/4 rows for 1/2/3/4 lines. Outgoing rows cancel the oldest queued incoming rows, then remaining incoming rows rise at the lock/clear boundary. No combo/T-spin/drop bonuses.
- Added pure Battle adapter over the existing engine: cumulative incoming-prefix deduplication, bounded numeric queues, overflow/collision Game Over, grey garbage with one independently seeded hole per row, and no piece-stream consumption. Inputs and gravity use a shared server-clock-anchored 60 Hz timeline; catch-up records the exact simulated elimination frame.
- Added bounded per-player attack prefixes and immutable finishes. Each row's unique identity is (match ID, sender UID, ordinal); overwritten cumulative prefixes recover skipped/coalesced updates without duplicate application or growing history. Attacks stop at the server once either participant is eliminated. Race with an opponent's final snapshot suppresses unsent rows rather than failing board synchronization.
- Both players continue to Game Over; confirmed elimination frames determine survival victory or a draw. A higher-scoring player can lose by finishing first. Basic queue/sent/applied/cancelled counters and survival outcome are shown; full result persistence/highscores/rematches remain later milestones.
- Battle protocol marker prevents old clients from silently starting Battle without penalties. Legacy starts remain cancellable and show a restart instruction in the new client. Score Duel retains its snapshot schema and existing rules; Battle allows the grey-cell encoding and adds two participant-only paths.
- Local lint/build, 119 unit tests and 15 production single-player Chromium checks passed. Complete branch CI passed for `8a90d27`: https://github.com/BadBagel47/bricks/actions/runs/42310387560 . Includes actual multi-row-clear attack emission, queued delivery, boundary application, duplicate suppression, terminal stability, survival victory despite lower score, protocol upgrade/cancellation, attack/finish authorization and all earlier suites. Pages deployment was skipped as intended. Stage on milestone-3.9; new reviewed rules must be installed before main activation. No administrator identity is attached.

## Milestone 3.8
- Main `a3db2c0` passed complete CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42296466728 . Includes two-session survivor continuation, victory by points despite earlier Game Over, acknowledged final states, stable terminal snapshots, reciprocal win/loss, zero draw, fresh-match reset and keyboard exit. Live: https://badbagel47.github.io/bricks/?v=a3db2c0 .
- Owner authorized Score Duel and consolidated manual playtesting. Implemented independent continuation after the first Game Over, a waiting/saving state and win/loss/draw once both final scores are confirmed. Highest points win; survival order has no effect. No penalty rows.
- Own final score becomes eligible only after the existing snapshot write is acknowledged; opponent final score must belong to the current match/selected connection. The existing terminal snapshot rules prevent subsequent score changes. Synchronization failure or leaving/disconnection cannot create a result.
- Outcome is derived from the two existing bounded snapshots. No new database paths, writes, listeners, credentials or Firebase rules. No owner rule-publication step is needed. Final senders now stop their local polling after acknowledgement.
- Completed players can return to the lobby directly; unfinished players get an explicit confirmation before cancelling both games. Tab/Space work on the completed-match action. No local highscore is written; full results/highscores/rematches remain later milestones.
- Added 3 unit tests for incomplete/unacknowledged finals, win/loss symmetry and zero/positive draws. Added two-session coverage for a higher-scoring player who finishes first, continued survivor control, stable final snapshots, reciprocal outcomes, stale-state reset, keyboard exit and a zero-score draw with the opposite finish order.
- Local lint/build, 112 unit tests and all 15 production single-player Chromium regression tests passed. Full Firebase/two-session CI and Pages publication passed for `a3db2c0` (https://github.com/BadBagel47/bricks/actions/runs/42296466728). Firebase rules are unchanged from published 3.7.

## Milestone 3.7
- Publication retry succeeded: main `ae0f5c8` passed all tests/build and deployed Pages in run https://github.com/BadBagel47/bricks/actions/runs/42293952072 . App code is unchanged from checked `a4d5641`. The first deploy service failure did not require code, credential or rules changes.
- Main `76cc92e` passed all build/test checks, but Pages run https://github.com/BadBagel47/bricks/actions/runs/42267746304 failed in the deploy job with “Deployment failed, try again later.” No application or rules failure was reported. Retrying publication without app-code changes; production status remains unverified until a deployment succeeds.
- Owner confirmed publication of the checked 3.7 snapshot rules. Proceeding with main deployment of the unchanged tested client; no manual playtest is required at this checkpoint.
- Owner asks to consolidate manual playtesting into larger playable checkpoints; 3.7 explicitly approved without manual 3.6 review. Later competitive rules/results milestones remain separate.
- Added locally simulated multiplayer with saved keyboard/gamepad/touch/swipe controls, audio, complete own/opponent boards, score/level/lines, Next/Hold, signed score difference and Game Over status. Pure engine remains independent; no multiplayer highscores/results or Battle penalties yet.
- Opponent display protocol packs the visible 200 cells into 200 characters; strict 11-field snapshots stay below 600 bytes in tests. Changed-only writes wait at least 500 ms after acknowledgement; listeners read only the opponent path. No per-frame/key traffic, heartbeats, growing match history or paid service.
- Snapshot rules bind writes to the current ready match, participant UID, frozen connection and presence; constrain schema/ranges, monotone sequence/counters, server timestamps, 500 ms minimum intervals and terminal Game Over. Snapshots are display-only and do not provide server-authoritative anti-cheat or full recovery.
- Extra tabs cannot control an already selected connection. Disconnect cancels the session as in 3.6; complete recovery is 3.12. Esc/the saved Pause key opens a leave confirmation while both games keep running; Tab stays on the game/dialog and boards remain unfocusable.
- Shared board/touch/preview components extracted with no single-player rule changes. Local lint/build, 109 unit tests and all 15 production Chromium single-player regression tests passed. Complete branch CI passed for `a4d5641`: https://github.com/BadBagel47/bricks/actions/runs/42261496444 . Includes actual line-clear score mirroring, independent keyboard/touch play, payload/rate budget, terminal Game Over, Tab/dialog focus, mobile portrait/landscape fit, countdown clock skew/cancellation and all server authorization/rate/replay checks. Pages deployment was skipped as intended. New rules must be published before activating the main client.

## Milestone 3.6
- Owner confirmed the reviewed countdown/lock rules published. Main commit `1d97208` passed complete CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42258240145 .
- Owner approved the countdown/seeded-start milestone. Added a server-timestamped five-second preparation, frozen settings/identities/role generation/connection IDs and common seed.
- Rules enforce current host authority, both selected connections, current optional approval, server deadline and immutable bundle; active preparations lock settings and room/host mutations. Stale cancellation cannot overwrite another start id.
- Fresh presence IDs after reconnect prevent old socket identities being reused. Participants cancel an interrupted preparation; explicit lobby exit cancels before leaving. Full recovery/active-control leases remain future work.
- Ready state derives identical engine initial state locally and shows opening piece/preview/score. No live multiplayer controls, snapshots, penalties or results are implemented yet.
- Lint/build and 106 unit tests passed locally. Emulator/browser tests include clock skew, approval/lock enforcement, five-second deadline, equal starts, disconnect cancellation and leave. Full branch CI passed for `7ace18f`: https://github.com/BadBagel47/bricks/actions/runs/42257292319 . Includes a guest clock skewed by two minutes, server deadline/authorization checks, equal initial state, disconnect cancellation, restart and explicit leave. Publish reviewed rules before client activation.

## Milestone 3.5
- Owner confirmed the updated editor-marker rules published. Main commit `96f40fe` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42139135333 .
- Owner approved the host-configuration waiting milestone. Added current-host/role/epoch-bound per-tab editor markers, onDisconnect cleanup and guest waiting status without draft exposure.
- Apply/Cancel/transfer/leave and disconnected host presence end the relevant waiting state. Multiple host editors are independent; waiting continues if another current host tab still edits.
- Added all 50 approved spec messages, local eight-second shuffle-bag rotation, session persistence and five-message cycle boundary exclusion. No timed Firebase writes.
- Fixed an initial admission race by starting participant-only settings/presence reads after membership confirmation, and clearing admission before retries. No read rules were broadened.
- Added rule impersonation/payload tests and two-browser waiting lifecycle coverage; 103 unit tests, lint and build passed locally. Full branch CI passed for `064528b`: https://github.com/BadBagel47/bricks/actions/runs/42135488117 . Includes waiting lifecycle, real eight-second text changes, host disconnect/reconnect, editing-tab close while another host tab remains, and Leave Lobby. Rules must be published before activating the client.

## Milestone 3.4
- Owner update 2026-11-06: remove the room-code editor entirely and generate four-character random codes. Preserve legacy room links and reservations; code allocation remains atomic with bounded retries. Local lint/build and 101 unit tests passed. Full branch CI passed for `b14e533`: https://github.com/BadBagel47/bricks/actions/runs/42128209110 . Owner confirmed the updated short-code rules published. Git writes initially failed with `fatal error in commit_refs_rules`, then a normal retry succeeded without credential or permission changes. Main commit `1dd23d3` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42130254615 . The underlying transient server failure was not independently diagnosed.
- Owner confirmed the new settings/approval rules published. Main commit `72da24e` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42097090846 .
- Owner approved proceeding after the published 15-second guest-cleanup correction.
- Implemented private host drafts, Apply/Cancel, revisioned Score Duel/Battle mode, level 00–19, Hold and optional guest approval. No-op publication does not write or invalidate approval.
- Added guest-only approval bound to settings revision, player identities and an incrementing host-role generation; transferring twice cannot revive old approval. Old rooms treat absent roleRevision as zero.
- Added model validation tests, server authorization/revision tests and two-browser UI coverage. Lint/build and 101 unit tests passed locally; full branch CI passed for `3a0b659`: https://github.com/BadBagel47/bricks/actions/runs/42061752873 . Final branch CI also passed with the explicit published-change approval assertion for `cdebc0c`: https://github.com/BadBagel47/bricks/actions/runs/42062286973 . Stage on milestone-3.4 until the owner publishes new rules; do not activate main beforehand.
- Next checkpoint after deployment/review is 3.5, dedicated host-configuration waiting screen. Recommend GPT-6.1 Sol Medium for synchronized status and permissions (Luna Medium for isolated UI polish).

## Milestone 3.3
- Follow-up: owner reported no replacement could join after a guest closes the tab/browser. Explicit Leave Lobby replacement passed branch CI (`daa1183`, run 42057152136). Added host-driven release after 15 seconds of guest absence, protected by server rules checking every guest presence connection. The owner confirmed the updated cleanup rules published. The 15-second version passed branch CI for `5c1f00a`, then main commit `a81a25d` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42058999029 . Live cleanup review remains pending. Local lint/build and 99 unit tests also passed.
- Owner confirmed the new database rules are published. Main commit `baa7b30` passed all CI gates and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42000586479 . Live two-browser lobby review remains pending.
- Rotation review found that I/S/Z collapsed after two states, causing a one-cell pivot snap. These pieces now retain all four geometric pivot positions; targeted engine tests verify half-turn offsets and full-turn return.
- Rotation pivot correction passed `npm run lint`, `npm run build`, `npm test` (99 passed) and `npm run test:browser` (15 passed). Main commit `3b5cce9` passed full CI and deployed Pages: https://github.com/BadBagel47/bricks/actions/runs/42034248905 .
- Added root `HANDOVER.md` as the current-session index for owner-approved goals, workflow, current checkpoint/model, deployment/access state, limitations and links to detailed sources. `AGENTS.md` now requires reading and maintaining it at new sessions/checkpoints.
- Access review: no Google outbound identity is attached, and current tools cannot provision one. Recommended future deployment is a dedicated GitHub Actions identity using Google Workload Identity Federation; setup and limitations are documented in `docs/FIREBASE_ACCESS.md`. No credentials, IAM roles or billing settings were changed.
- Owner approved lobby/host-role work with explicit free-tier quota optimization.
- Added atomic host transfer, automatic handover on host leave, and last-player close; immutable reservation ownership survives role changes.
- Added participant/epoch-scoped connection status via onDisconnect with no application heartbeats, bounded per-connection presence payloads and listener/socket cleanup on lobby exit or failed entry.
- Added malicious host-transfer/presence rules checks and two-browser UI coverage for disconnect/reconnect, transfers, host departure and socket release.
- Recorded the Spark budget, monitoring and retention constraints in `docs/FIREBASE_QUOTA.md`. Current official pricing could not be refreshed (cloud proxy 403); reference limits are explicitly marked as planning baselines.
- Full branch CI passed for `096240c`: https://github.com/BadBagel47/bricks/actions/runs/41942127658 . Includes rules/security tests and real browser rooms, presence, reconnect, transfer, host departure and connection release; Pages deployment was skipped by design. Local lint/build and 98 unit tests passed; the 15 single-player browser tests passed. Local emulator rules upload is still blocked by a cancelled loopback request despite the JAR download now succeeding.
- Final branch CI passed for `cc2c9bb`, including the same-identity multiple-tab presence check: https://github.com/BadBagel47/bricks/actions/runs/41942604689 . Pages deployment was skipped. Production remains on 3.2 until the owner publishes the reviewed rules. After that, record rule deployment in a normal commit and push to main to activate Pages.
- New rules must be published before activating the client. CI runs on `milestone-3.3` without deploying Pages; main retains the working 3.2 client until the owner installs the new rules.

## Completed
- React + TypeScript + Vite foundation, first-launch player name, main menu, personal-name settings, responsive base layout and original block/text mark.
- Owner's copy review: retained “Make room for one more.”; removed decorative subheadings, greetings, slogans, menu descriptions and footers.
- Standalone immutable TypeScript engine: 10 × 20 board, all seven pieces, anchored rotations without kicks, collision, movement, spawning and locking.
- Fixed 60 Hz gravity with fractional elapsed-time accumulation and single-player pause/resume.
- Soft Drop and optional personal Hard Drop (default ON) award no points; manual falling cannot be repeated to farm score.
- One- through four-row clears, classic-inspired scores, starting levels 0–19 and documented transition thresholds/gravity through level 29+.
- Optional Hold (default OFF), once per active piece; preview consumption, swap/reset and blocked-spawn Game Over.
- Seeded xorshift32 piece stream with a single repeat/sentinel reroll, serializable version-1 game state and transition events for later UI/audio integration.
- Developer-only board/level/piece scenarios in `src/dev/scenario.ts`; no developer controls in normal menus.
- Engine rules/API and reproducible seed vectors documented in `docs/ENGINE.md`.
- Node.js built-in test runner and strict TypeScript test checks added without new dependencies; Pages CI now includes `npm test`.
- Rendered the 10 × 20 playfield with active and locked pieces, level-dependent piece palettes, next-piece preview and score/level/line HUD.
- Added keyboard movement, timed key repeat, soft drop, rotations, hard drop, pause/resume (P or Escape), visibility pause and Game Over actions.
- Added persistent, conflict-checked keyboard remapping in Settings. Hold stays inactive in gameplay until enabled in 1 Player Settings.
- Added locally persisted Personal Settings for the player's name, keyboard bindings and Hard Drop preference.
- Added 1 Player Settings for the saved starting level (00–19) and Hold preference. New games use the saved values, and the HUD shows Hold only when enabled.
- Added a versioned local top-10 highscore store, sorted by score, with run-ID duplicate protection and immutable historical usernames.
- Added the High Scores page and a Game Over result screen with final score/level/lines, rank, new-record message, score table, Play Again and Main Menu.
- Added an original looping 8-bit-style melody synthesized with Web Audio; no external tracks or assets are used.
- Added Personal Settings for Music ON/OFF and volume, plus Sound Effects ON/OFF and volume. Both default ON with volume at 70%, and are saved locally.
- Added short original tones for rotation, Hold, locking, Hard Drop, line clears and Game Over.
- Accelerates the melody from 390 ms to 230 ms per note and raises it an octave when the locked stack occupies the top five rows.
- Initializes or resumes Web Audio from the player's Start/Resume gesture, and pauses/stops game music with pause, Game Over and return to menu.
- Added responsive virtual D-Pad and A/B-style rotation buttons, Hard Drop, optional Hold and Pause controls outside the playfield. Movement buttons repeat while held.
- Added the persisted Swipe alternative: tap to rotate, horizontal swipe to move, downward swipe to soft drop and upward swipe to hard drop.
- Added saved touch-button sizing, left-handed layout and the option to hide touch controls while a gamepad is connected.
- Added generic Gamepad API polling with standard face/D-pad buttons, analog movement, held-button repeat, hot connection status and clean disconnect fallback.
- Added persistent conflict-checked controller-button remapping and Reset to Defaults for both keyboard and controller mappings.

- Completed the Phase 1 integration review in `docs/PHASE1_REVIEW.md`, including preview/palette fixes, input lifecycle and timing regressions, accessible select labels and mobile viewport corrections.
- Added reproducible production-browser integration tests using system Chromium/Chrome and `playwright-core`; Pages CI now runs them before deploying.
- The owner accepted Phase 1 by confirming the published build works.
- Added screen-reader announcements for line clears, level changes, pause/resume and Game Over; the visual board is now announced as a 10 × 20 game board instead of exposing 200 decorative cells.
- Browser coverage verifies the board's accessible name and pause/resume/Game Over announcements.
- Added predictable keyboard focus when navigating between screens and into pause/Game Over dialogs.
- The game board is not focusable. Keyboard gameplay shortcuts work regardless of focus; Tab stays on the page without focusing the board or triggering a blur pause. The logo is plain branding with no link or tab stop, and there is no Main Menu action on the playing screen. Mobile touch controls remain keyboard reachable except the Pause button, which stays out of the Tab order. Dialogs keep their own focus cycles. Keyboard instructions are plain text; P/Escape and the mobile Pause button open the pause dialog.
- Browser coverage verifies that repeated Tab presses never focus the board or blur the page, shortcuts still work, the mobile Pause button opens the dialog, and dialog focus remains contained.
- Owner follow-up checks after removing board focus: `npm test` 90 passed; `npm run test:browser` 15 passed; `npm run build` and `npm run lint` passed.
- Marked pause and Game Over overlays as modal dialogs for assistive technology, moved them outside the game page, and made the page inert while a dialog is open. Tab/Shift+Tab remain inside each dialog.
- Browser coverage verifies dialog names, the inert background, focus wrapping in both directions, and repeated Tab presses.
- Initialized music and effects gain nodes at zero before ramping to the saved volume, preventing the initial full-volume transient.
- Browser audio instrumentation verifies both output gains begin their volume ramps at zero.
- Pause and returning to the menu cancel queued effect notes and fade active music/effects out over 8 ms, stopping their oscillators after 10 ms.
- New games reset the melody and danger tempo, and cancel leftover Game Over sounds. Resume continues the melody without reviving interrupted effects.
- Volume changes preserve the melody position; muting effects cancels their queued notes.
- Deterministic audio lifecycle tests cover pause, resume, rapid replay, menu exit, the complete Game Over sound, and volume changes.
- Raised touch-button minimums to 48 × 48 px and kept the responsive control sizing within narrow screens.
- Improved the readability of mobile gameplay instructions, swipe guidance, controller status and game-stat labels.
- Added a mobile/tablet Pause button that opens the pause dialog while staying out of the normal Tab order.
- Added an isolated Firebase client with persisted anonymous identity, concurrent sign-in deduplication, strict emulator/production configuration separation and player-safe errors. The single-player app initializes no Firebase services.
- Added immutable, identity-bound room-code reservation rules. Sessions and presence remain denied pending their feature milestones.
- Added local Auth/Realtime Database emulator scripts and real permission, concurrent reservation and two-browser anonymous-authentication tests. Their CI gate is active and passed before Pages publication.
- Documented the remaining room/session data model, transactions, host ownership, state transitions, synchronization, recovery and Spark limitations in `docs/MULTIPLAYER.md`.
- Added a lazily loaded 2 Players screen with Host Game, Join Game, original-code reopening and bounded room-code validation.
- Added atomic two-player membership with complete host/owner/epoch invariants, guest leave, host close and owner-only reopening. Code changes reserve a target and close the original only while empty.
- Invitation URLs retain the actual origin and path, survive username onboarding and reload, and remain in the address bar. Copy actions include exact-text fallback when clipboard permission is denied.
- Added readable missing/closed/full/invalid/expired room errors and safe unavailable status when no Web App configuration exists. Pages build wiring accepts the public Web App fields through repository Actions variables.
- Added concurrent guest-claim and malicious-payload rule tests plus actual UI tests for host, invited guest, third-player rejection, reload, close/reopen, clipboard denial and a 320 px layout.

## Validation
- `npm test`: 97 passed, 0 failed, 0 skipped. Includes room-code normalization, invitation paths, bounded room snapshots and guest claims as well as the previous suites.
- `npm run build`: passed (TypeScript and Vite).
- `npm run lint`: passed.
- `npm run test:browser`: 15 passed, 0 failed, 0 skipped in Chromium against the production build. Covers full run/results/rename/replay, keyboard focus navigation, saved settings, touch events, simulated gamepad lifecycle, real Web Audio initialization/muting, oscillator shutdown and Game Over menu exit, frame stalls and five viewports with largest touch controls.
- Phase 2.5 checks: `npm run build` and `npm run lint` passed. `npm run test:browser`: 15 passed, 0 failed, 0 skipped, including mobile pause/resume and complete playfield/largest touch-control fit at 320 × 667, 390 × 844, 844 × 390, and 800 × 600.
- Earlier local Firebase emulator downloads failed with proxy 403. During 3.3 the official JAR downloaded successfully, but the CLI upload to the loopback rules endpoint is cancelled in this environment, including with loopback NO_PROXY entries. No local full emulator pass is claimed; complete 3.2 and 3.3 suites passed in CI.
- `npm run test:firebase:auth`: 2 passed, 1 explicitly skipped. Chromium verified unconfigured invite onboarding, two distinct anonymous identities, deduplicated sign-in and identity persistence after reload; the database ownership check was skipped by this partial command.
- Reinstalled successfully with `npm ci --cache /tmp/bricks-npm-cache`. The environment draft also saves reproducible installation/startup instructions. It does not configure a real Firebase project.
- GitHub Git read/push access was restored. The complete workflow passed for `522f4a9`, including `npm run test:firebase`, the unit/browser suites, lint, build and Pages deployment: https://github.com/BadBagel47/bricks/actions/runs/39409758196 . CI results are distinct from the blocked local database-emulator startup and from live Firebase deployment.
- Milestone 3.2: full CI and Pages deployment passed for `38d492d`: https://github.com/BadBagel47/bricks/actions/runs/39471615039 . This includes the actual room UI in separate browser sessions and the expanded concurrency/permission suite. Firebase's unsupported name regex was replaced with validated string operations before this successful run.
- Owner reports the live Firebase Realtime Database rules are published, Anonymous Auth is enabled, and all five public Firebase Web App values are configured as GitHub Actions repository variables. A Pages rebuild is needed to put those values into the hosted client bundle; live room creation still needs verification after deployment.
- When the owner retried room creation after adding the GitHub Pages domain to Authorized domains, the generic unavailable message persisted. The UI now includes a sanitized Firebase error code when present; lint and production build pass. Use the next live retry to identify the remaining setup issue.
- The live Authentication signup response identified `API_KEY_INVALID`. The owner has replaced the GitHub Actions API-key variable by copying directly from Firebase. Rebuild Pages to include the corrected value, then verify room creation again; no key value is recorded here.

## GitHub Pages
- Owner approved GitHub Pages as temporary preview hosting and enabled it for this repository.
- `.github/workflows/pages.yml` publishes on pushes to `main`; relative build URLs support `/bricks/`.
- Preview: https://badbagel47.github.io/bricks/ . The owner confirmed the builds through 1.6. The 1.7 deployment starts on push and includes the new browser-test gate.
- Milestone 1.1 publication was verified through GitHub Actions. Direct site/API requests from this cloud instance were previously blocked by network policy; required domain additions were saved in the environment draft.

## Known limitations / remaining work
- Engine mechanics are NES-inspired and documented, not cycle-accurate NES emulation.
- Chromium desktop/mobile viewport, touch-event and simulated gamepad tests passed. Physical devices and subjective audio quality remain unverified here.
- Touch and gamepad behavior should be checked on the owner's physical devices.
- Live 3.2 room creation and two-player joining are confirmed by the owner. The owner reports updated 3.3 rules published and CI deployed the new client; live lobby review remains pending.
- Published 3.10 includes live multiplayer, Score Duel/Battle outcomes, full frozen results and local mode-specific rankings. Coordinated rematches, recovery and final integration/security review remain later milestones.
- Presence and host transfer are implemented. The host releases an absent lobby guest after 15 seconds; active interruptions currently cancel the session. Snapshot schema/ownership checks are in 3.7; coordinated recovery, robust active-control leases and Battle remain later milestones.
- The graphical style does not need to be finalized before gameplay integration.

## Next recommended task
- Phase 4: owner completes the domain setup in `docs/DEPLOYMENT.md`, then a consolidated live two-device playtest against its checklist; record observed results here.
- Review the findings in `docs/PHASE3_REVIEW.md` and decide the intended level of public access, abuse resistance and trusted competition before Phase 4. Continue consolidated manual playtesting.
- Recommended model: GPT-6.1 Sol Medium for focused quota and abuse mitigation planning; GPT-6.1 Terra High for server-authoritative competitive architecture.

## Git checkpoints
- `fea6aa4`: initial foundation and Pages deployment.
- `41766b9`: simplified interface copy; owner subsequently approved 1.1.
- `2b6c6c3`: Milestone 1.2 engine, documentation, tests and CI gate.
- `e2d0e23`: Milestone 1.3 playable single-player integration.
- `1679c3b`: Milestone 1.4 settings and local highscores.
- `a2e20db`: Milestone 1.5 original Web Audio soundtrack and effects.
- `0a67fac`: Milestone 1.6 touch and gamepad controls.
- The Milestone 1.7 checkpoint contains integration fixes, Chromium tests, CI gate and the Phase 1 review report.

- 3.12 is in progress, unpublished: the client captures a compact immutable checkpoint in the same atomic update as each display snapshot. Candidate rules restrict its size, owner and session; recovery candidates are checked against snapshot identity/content and Battle stream counters. Local lint, build, 143 unit tests and 15 browser tests passed. Full Firebase emulator and two-session checks passed for checkpoint commit `ce7ce0f`: https://github.com/BadBagel47/bricks/actions/runs/42424178579 . Local rules upload was cancelled. The atomic snapshot/checkpoint test does not establish that server rules require all clients to pair writes; restores must still validate pairing. A newer pausable Battle clock is integrated but not yet connected to interruption handling. Coordinated pause, durable handoff/leases, actual restoration and two-session recovery tests are unfinished.

- 3.12 control-lease candidate: the selected initial connection acquires a participant-owned lease, and candidate rules allow takeover only once the previous connection's presence is absent. Gameplay write rules reject an old connection when a same-match lease exists, with legacy fallback for matches with no lease. These rules and concurrent-takeover tests need Firebase CI. The actual game still uses frozen start connections and cancels on interruption; this does not implement reconnection. Local lint, build and 144 unit tests passed.

- 3.12 pause candidate: CI passed for the control-lease rules and integration at `68eac6f`: https://github.com/BadBagel47/bricks/actions/runs/42425943315 . New, not yet CI-verified work creates a server-timed shared pause on a missing selected connection, freezes local input/timing and gameplay writes, and abandons after 30 seconds without recording a result. The selected game cannot resume yet: connection handoff, checkpoint restoration and resume authorization remain outstanding. Local lint, build and 145 unit tests passed.

- 3.12 pause/abandon passed Firebase rules, two-session and complete CI at `03131f6`: https://github.com/BadBagel47/bricks/actions/runs/42426380149 . New readiness logic acquires a connection lease and validates the saved state, displayed snapshot and Battle stream prefixes before writing an identity-bound confirmation; rules bound it to the paused match and server deadline. The latest readiness and two-session reconnect changes still require CI. No automatic resume exists yet.

- Recovery readiness and two-browser reconnect/confirmation passed full CI at `5b83ee2`: https://github.com/BadBagel47/bricks/actions/runs/42426765152 . A publisher can now be initialized from a validated prior snapshot to continue its sequence while respecting the interval; this helper passes locally with 146 unit tests, lint and build but is not connected to actual resume. Match resumption remains unfinished and all 3.12 work stays on the test branch.

- New resumption candidate restores both saved boards after a server transaction checks the two readiness records, leases, active connections, deadline and equal Battle frame. Snapshot sequences and Battle counters continue from acknowledged values. Firebase security and real two-session tests are awaiting CI. Current candidate only resumes while both boards are still playing; it requires equal saved Battle frames and cancels on a later interruption. Do not deploy as completed 3.12 until these limitations and race cases are addressed and tested.

- First Score Duel resumption passed full CI at `547fc90`: https://github.com/BadBagel47/bricks/actions/runs/42431654868 . Later candidate work supports finished-player snapshots/finishes and brings Battle checkpoints up to the later saved frame before delivering newer attack prefixes, with server-enforced maximum skew for two active boards. Tests for Battle and terminal recovery await CI. A second interruption still cancels and must be addressed before publication. Local lint, build and 148 unit tests passed.

- CI for terminal/Battle candidate `22b1557` failed a post-resume movement assertion: https://github.com/BadBagel47/bricks/actions/runs/42432133401 . The test could interact before the paused view changed; a later candidate waits for both clients. It also supports repeated interruption cycles with fresh readiness records and server deadlines. These changes, Battle recovery and terminal results require full Firebase/browser CI; no publication yet.

- Repeat recovery, Battle queued attacks and finished-player results passed full CI at `3253fc4`: https://github.com/BadBagel47/bricks/actions/runs/42432663844 . Subsequent candidate changes improve recovery-clock startup with delayed local presence, bound Battle catch-up for active players, and test reload and guest controls during a second interruption. The local Firebase suite passed 41 tests; targeted two-browser reload/control and Battle terminal-recovery tests passed. With the emulator JAR cached, `env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy -u ALL_PROXY -u all_proxy npm run test:firebase` avoids this environment's loopback proxy cancellation. Final CI still needs verification. Do not publish until the latest changes pass full CI.

- A separate two-browser test also passed locally with the host disconnected and the guest coordinating recovery. The production client remains unchanged until checked rule publication and Pages deployment.

- Full CI passed for `ac4787f`: https://github.com/BadBagel47/bricks/actions/runs/42433459138 . A subsequent guard keeps a reconnecting tab paused until its selected connection is current; targeted host, guest/reload and Battle tests passed locally. A server test also confirms that resume after the deadline is denied. Final full CI for these changes is required before the owner publishes rules.

- Final 3.12 branch CI passed for `03d97ed`: https://github.com/BadBagel47/bricks/actions/runs/42433827743 . It covers two-session host/guest recovery, repeated interruptions and reload, Battle queued attacks, finished-player results, 30-second abandonment, stale control/consent, deadlines, and the previous automated suites. Owner must publish `firebase/database.rules.json` from that commit before main deployment. Checkpoints restore the latest acknowledged state; recent actions can be lost and inconsistent or unavailable state abandons without a result. No heartbeat or paid backend was added.

- Owner confirmed checked recovery rules published. Main `09a7cb6` passed complete CI and Pages deployment: https://github.com/BadBagel47/bricks/actions/runs/42434535645 . Source matches tested `03d97ed`. Direct live HTTP access is blocked by the environment proxy (403), so no live Firebase gameplay verification is claimed.
- Live `/api/access` returned 503. Renamed Worker API-key entry from VITE_FIREBASE_API_KEY to FIREBASE_API_KEY, but this did not resolve it. Read-only GitHub health checks and fixed public stage codes isolated GOOGLE_CONNECTION_FAILED. Official Cloudflare docs confirm Workers rejects Fetch redirect:error before sending; adapters now use manual and reject non-success responses. Added real workerd coverage for OAuth, database, Mailjet and player identity requests and refusal of 3xx responses. 179 local tests, lint and build pass; correction deployment/live verification pending.

## Handoff history (moved from HANDOFF.md, 2026-11-12)

Checkpoints and plans that `HANDOFF.md` carried before the shared rules v1.2/v1.3 adaptation. Kept unchanged for reference; some links and states are outdated.

### Phase 4 public deployment (parallel track)

- **Phase 4:** Public deployment (authorized by the owner 2026-11-10).
- **Target:** https://bricks.trythis.one via GitHub Pages custom domain (approved
  deviation from Firebase Hosting, "for now"). Firebase stays the auth/database
  backend. Setup, origin-change effects, checklist and maintenance:
  `docs/DEPLOYMENT.md`.
- **Current live build:** 3.12 at https://badbagel47.github.io/bricks/?v=09a7cb6 .
  No application code changed for Phase 4; the domain is a repository setting.
- **Waiting on owner:** DNS CNAME `bricks → badbagel47.github.io`; GitHub
  Settings → Pages custom domain + Enforce HTTPS; Firebase Authorized domains;
  API-key referrer list if restricted. Then a consolidated live two-device
  playtest against the checklist (this environment cannot reach the live site).
- **Open decisions from 3.13:** trusted competition, abuse resistance and
  retention (`docs/PHASE3_REVIEW.md`) remain unsolved; do not represent them as solved.
- **Next model:** GPT-6.1 Sol Medium for Phase 4 verification and any quota/abuse
  mitigation; Terra High only for server-authoritative competition; Luna for
  routine UI/doc changes.
- Relation to this branch: Phase 4 publishes `main` (3.12) on the custom
  domain. The visual refresh and operating controls reach the public site only
  through T-002. Owner steps are tracked as T-003 in `docs/BACKLOG.md`.

### Current checkpoint — 2026-11-11

Latest work (2026-11-12): F-023 touch rotation both ways, F-024 Retro/Tones/Modern block colors, B-016; before that F-021/F-022 animations and run 5. B-004 needs the owner's two-device check. Ideas F-006 – F-008 remain in `docs/BACKLOG.md`.

#### Earlier checkpoint — 2026-11-10

**Continue on `main` (since 2026-11-11; previously `feature/operating-controls`).** Work in the existing
checkout of your environment. Verify Git status and remote heads before editing;
preserve user changes. Everything is merged to `main`, which deploys https://bricks.trythis.one.
The admin Worker still deploys from `feature/operating-controls` with
`[deploy operating]` (see AGENTS publishing rule).

- Public game: https://badbagel47.github.io/bricks/?v=09a7cb6 .
  Last verified Pages application deployment is recovery Phase 3.12, `09a7cb6`:
  https://github.com/BadBagel47/bricks/actions/runs/42434535645 .
  Main subsequently reached documentation-only `07383d5`; that is not a new
  gameplay deployment.
- Worker preview: https://bricks-operating.l8p1.workers.dev/admin/ and
  https://bricks-operating.l8p1.workers.dev/play/ .
  Latest verified deployed application commit: `498c293`.
  Complete CI, Worker deployment and live read-only checks passed:
  https://github.com/BadBagel47/bricks/actions/runs/42533876102 .
- Owner confirmed actual Mailjet email-link login reaches the settings page.
  First administrator exists in D1 and the Firebase subject allowlist.
  Both public modes were initialized On; owner confirmed publication of the
  checked operating-aware Firebase rules. Live policy reads passed from GitHub.
- **A real private two-player match has not yet been confirmed by the owner.**
  Public Pages operating-origin activation and rollout remain pending.
  Do not mistake local/emulator success or owner setup reports for independently
  verified production behavior.

### Visual and audio refresh (2026-11-10)

Merged into `feature/operating-controls` as `89b856c` and deployed to the Worker
preview; full CI and the live preview check passed:
https://github.com/BadBagel47/bricks/actions/runs/42838139082 .
Details in `PROGRESS.md` and `CHANGELOG.md`; design rules in spec section 5.0
and ADR 0005; audio in `docs/AUDIO.md`. The owner then approved reworking admin,
lobby, settings and match screens to the sketch's behavior (backlog F-001 to
F-005, B-001). Runs 1 and 2 are done (see `PROGRESS.md`). B-002 (match start
timing) is fixed. B-003 (200 ms opponent updates) is done: the owner published the
rules on 2026-11-11, then the client was deployed to the Worker preview.

### Next session: finish the playable preview

1. Create a **fresh** private invitation and open its complete link in two
   browsers/devices with distinct anonymous identities. Earlier links may expire.
   The first redeemer becomes host and the second becomes guest automatically;
   enter a player name if requested. Do not separately select Host Game.
2. Once both connect, host chooses Start Match. Close the configuration editor
   with Apply/Cancel and obtain guest approval if required. If blocked, record
   the exact stage and visible error before changing configuration.
3. Check public On/Off/Until, administrator bypass, private play while public is
   Off, admitted-game draining and denial of new starts/rematches after expiry
   or revocation. Keep public modes On outside deliberate checks.
4. Verify production logout, one-use/expiry and revocation, D1 schema/indexes,
   actual usage/retention and the restored Google organization-policy status.
   Consolidate manual checks; automate what can be reproduced locally.
5. Only after those checks, follow the setup guide's controlled Pages activation
   (`VITE_OPERATING_ORIGIN`), publish the checked main build and change GAME_URL
   to the public Pages game. Never simply merge and assume rollout is complete.

The owner's earlier “citaten” message meant **chatten** (ChatGPT not updating);
there is no established quote feature bug. The last gameplay report was inability
to start an invited game, before successful end-to-end confirmation.

### Known failures already repaired

- Worker returned `Service temporarily unavailable`: workerd rejects
  `redirect: 'error'`, and native fetch failed when called through a class
  receiver. Adapters now use manual redirects, reject 3xx and call an unbound
  local fetch function. Actual workerd regression tests cover the adapters.
  The corrected FIREBASE_API_KEY name alone did not resolve this failure.
- Invitation opened Worker root and showed Not found: requesting internal
  `/index.html` caused Static Assets to redirect to root. `498c293` requests
  internal `/` for game HTML and redirects legacy root links to `/play/`,
  preserving query and browser-inherited fragment. The live check now requests
  `/play/?room=ABCD` without following redirects. Owner retry remains pending.
- Mobile admin overflow was repaired in `7fa6133`. Do not repeat earlier failed
  CI conclusions as the current status. Git history retains the investigation.

#### Project rules before the 2026-11-12 adaptation

These are Bricks-specific. The shared agent rules (see `AGENTS.md`) apply on top;
where Bricks has an explicit exception it is stated here.

- Documentation map: [HANDOVER.md](HANDOVER.md) (start here), [docs/BACKLOG.md](docs/BACKLOG.md) (open work with `F-`/`B-`/`T-` IDs), [PROGRESS.md](PROGRESS.md) (done work), [CHANGELOG.md](CHANGELOG.md) (Keep a Changelog), [docs/adr/](docs/adr/) (decisions). At the end of every run update the backlog status, the changelog's *Unreleased* section, PROGRESS and the handover checkpoint; add an ADR for any significant new decision.
- Treat [BRICKS_SPEC.md](BRICKS_SPEC.md) as the product source of truth. Keep player-facing text in English and communicate with the owner in Swedish.
- At a new work session or milestone, read [HANDOVER.md](HANDOVER.md) first, then verify current facts in `PROGRESS.md` and follow its links to the relevant phase docs. Update the handover at each milestone checkpoint; keep durable requirements in the spec/AGENTS, not only in the handover.
- Keep gameplay rules independent from React, rendering, input, audio, persistence, and multiplayer. Prefer small, testable modules and avoid unnecessary dependencies or rewrites.
- Run relevant existing checks after meaningful changes and report only results actually observed. Keep `PROGRESS.md` current at milestone boundaries.
- Work in the existing checkout; do not create a worktree. Preserve user changes and make only changes required by the approved milestone.
- Recommend the economical suitable model at each milestone. Escalate difficult gameplay engineering only when justified; wait for approval before starting a stronger-model task if the specification requires a model switch.
- Owner update 2026-11-06: proceed with 3.7 without requiring manual review of 3.6; consolidate owner playtesting into larger playable checkpoints and use automated two-session checks between steps. This authorizes 3.7, not all later milestones.
- Owner subsequently authorized 3.8 Score Duel. Continue consolidating manual playtesting; no manual review is required before its checked deployment. Later milestones still require authorization.
- Owner authorized 3.9 Battle penalties. Consolidate manual playtesting; stage rule changes and complete automated two-session/security validation before requesting owner publication of the checked rules. No later milestone is authorized by this step.
- Owner authorized 3.10 match results and local highscores. Continue automated checks and checked publication without requiring a manual game review. Dedicated rematch coordination remains 3.11.
- Owner authorized 3.11 rematches. Keep manual testing consolidated; stage and verify new readiness/approval rules before requesting owner rule publication. Later recovery work still requires authorization.
- Owner authorized Phase 4 public deployment on 2026-11-10: publish at `https://bricks.trythis.one` using GitHub Pages with a custom domain for now (approved deviation from the spec's Firebase Hosting). Firebase remains the auth/database backend. See `docs/DEPLOYMENT.md`.
- Stop at milestone review checkpoints unless the owner has waived the relevant review. Do not begin multiplayer/Firebase or a later phase without explicit approval.
- Keep interface copy direct and functional. Retain the approved “Make room for one more.” headline; avoid decorative subheadings, slogans, menu descriptions, and footers. Keep necessary instructions, validation, and availability status.

- Owner preference: include GPT-6.1 Terra alongside Sol and Luna when recommending a model and reasoning level at each checkpoint.
- Owner direction 2026-11-08: Bricks is a hobby game for casual play with friends. Prioritize Firebase Spark quota efficiency and simple operation; advanced anti-cheat/server-authoritative competition is not a project priority. Keep normal identity and database authorization protections.

- Owner approved operating controls: separate public singleplayer/multiplayer on/off/timers, administrator play while closed, and shared private room invitations that bypass public closure but remain private when public play is on. Initialize both public modes On. Existing games finish; deny new starts/rematches after closure. Stage and test the server, rules and client before a focused Terra High review and private external setup; no paid service or billing upgrade is authorized.

- Owner approved 2026-11-10: visual refresh per spec section 5.0, new generated audio, optional Ghost piece (off by default) and Classic block colors. Keep player-facing text English.

- Owner rule 2026-11-11: new music must keep a stable BPM; express danger urgency through intensity, not tempo. Exception (owner decision 2026-11-11, T-005): the game theme *Bricks Theme* keeps its danger tempo rise (132 → 172 BPM). Music proposals and the shared test player live in `docs/music/`.

##### Owner working rules

- **Replies:** Keep replies to the owner fairly short without omitting important information. Leave out technical detail the owner does not need.
- **Documentation:** Keep handoff, goals, working method, features and bugs documented and current. Follow established technical and naming standards where they exist. Documentation must be usable by any AI agent, not tied to one tool.
- **IDs:** Use the `F-`/`B-`/`T-` IDs defined in `docs/BACKLOG.md` (approved 2026-11-10).
- **Batching:** Register every requested feature or fix in `docs/BACKLOG.md` and wait for approval. Collect approved items for a joint run and start only on the owner's explicit go-ahead (e.g. “Kör”).
- **Publishing (owner decision 2026-11-11):** Unless the owner explicitly says otherwise, publish after every run by pushing to `main`; CI deploys GitHub Pages at https://bricks.trythis.one (the owner is the only tester, so temporary breakage is acceptable). When `server/operating/` or `wrangler.operating.jsonc` changes, also merge into `feature/operating-controls` with `[deploy operating]` in the merge message to deploy the admin Worker. Firebase rule changes still need owner publication before the client that depends on them.
- **Model choice:** Before every run, recommend a suitable model and reasoning level. Conserve quota without sacrificing quality; speed is not a priority unless stated. Suggest priorities and group items by suitable model and level.
- **Language:** Write documentation on GitHub and other external services in English. Communicate with the owner in Swedish. If external text exists in Swedish, ask whether it should be translated.
- **Sensitive data:** Publish personal or otherwise sensitive data only with the owner's explicit approval, stating why it is needed and the risks.
- **Workstreams (owner decision 2026-11-11):** Music is composed in a separate Claude chat (the "music studio"), which also integrates approved tracks into `src/audio/` and docs (F-006). Other agents must not change `src/audio/music.ts` or music behavior unless the owner asks. Only one agent works in the repository at a time; before starting, fetch and continue from `main` (the integration branch since 2026-11-11), never from old `feature/*` or `ccr-*` branches.
- **Owner actions:** When the owner must do something the agent cannot, provide everything needed: direct links, text to copy, exact steps. Suggest integrations that remove manual steps and flag integrations likely to be needed later.

##### Differences from the shared rules (owner-approved)

Recorded under *Decisions* at the top of this file.
