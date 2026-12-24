# Bricks handoff

Read this first, then `AGENTS.md` (shared rules), `BRICKS_SPEC.md` and the relevant linked
guides. Owner instructions and the specification take precedence.

## Shared rules and inventory

- **Shared rules version:** v1.18 (2026-12-16), https://raw.githubusercontent.com/BadBagel47/agent-rules/main/AGENTS.md . Adapted to v1.18 on 2026-12-19 ("Regelkoll"): v1.15 security review before publishing changes to access rules or user data, security alerts read at session start, shared infrastructure owned by trythis-infra, Swedish always; v1.16–1.17 manual steps start with a direct link and every value to copy gets its own code block, every question gets a Q label, no filler, work branches use the tool's prefix, shared design owned by trythis-design; v1.18 look values up before asking, token economy. Security settings checked 2026-12-19: Dependabot alerts and updates, secret scanning with push protection and CodeQL default setup are on (the repository is public). The WEB.md changes of v1.13–v1.18 were adapted on 2026-12-19 (T-021). Earlier: adapted to v1.14 on 2026-11-20.
- Inventory: 2026-11-12
  - Redone because the 2026-11-11 inventory missed branches (the cloud checkout fetched only `feature/operating-controls`). Remote branches now: `main` (integration, deploys Pages) and `feature/operating-controls` (kept: admin Worker deploy trigger). Eleven older branches were archived as `archive/<branch>` tags and deleted on 2026-11-12: `ccr-308e5bf5-5nte3w`, `ccr-63fd355a-1ucin4` (its one commit, an early wording of the owner working rules, is superseded by the rules in `main`), `feature/visual-refresh`, `milestone-3.3` – `milestone-3.7`, `milestone-3.9`, `milestone-3.11`, `milestone-3.12`. No open pull requests or issues.
  - Sensitive information: git history on all branches scanned for keys, tokens and personal e-mail addresses; only test fixtures with fake service-account keys were found. The Firebase web config is public by design and protected by database rules. The repo is public.
  - Laws and regulations: brief review done; findings T-006 and T-007 in `docs/BACKLOG.md`.
- **network-kit updates:** `.github/workflows/update-network-kit.yml` (T-011) proposes network-kit fix versions daily on a branch `network-kit/vX.Y.Z` with an issue; the agent merges it after checking. New minor versions are only announced.
- **Publishing method:** GitHub Pages from `main` via `.github/workflows/pages.yml`, custom domain https://bricks.trythis.one ; Cloudflare room Worker `bricks` (https://bricks.l8p1.workers.dev) from `main` via `.github/workflows/rooms.yml`.
- **Project language:** English for all player-facing text and the README; chat with the owner in Swedish.
- **Environment (2026-11-18):** a Bricks session can message the network-kit session (cross-session messages) and read `BadBagel47/network-kit` when it is added to the session; the network-kit agent answers questions and records needs on its own (its Decisions). Pushes that go beyond what the owner asked for in the current message may be stopped by the session's safety check; the owner then confirms in chat. The Firebase emulator suite can run locally with proxies unset (database emulator jar downloaded to `.firebase/`), but `tests/firebase.rooms.mjs` alone stops after 60 s for the whole file here, so CI is the gate for it.
- **Environment (checked 2026-11-12):** agents can push to `main` and `feature/operating-controls`; GitHub REST works through `gh api`, GraphQL (`gh pr list`, `gh issue list`) is blocked in Claude cloud sessions; setting repository variables via `gh` is blocked (owner sets them); pushing tags and writing refs through the REST API are blocked, so tags are created by `.github/workflows/archive-branches.yml` (list branches in `.github/archive-branches.txt`; it tags, verifies, then deletes). A fresh cloud checkout may fetch only one branch: run `git fetch origin '+refs/heads/*:refs/remotes/origin/*'` before comparing branches.

## Decisions

- **Screen changes (2026-12-22, F-104):** a plain cross-fade; content does not slide or rise in on each visit; motion is kept for things that appear (dialogs, result card, room code, countdown, game effects); the logo tiles keep floating (owner).
- **1 Player modes and High Scores (2026-12-20, F-100 run B; F-102 2026-12-22):** Endless, Blitz and Rising under the 1 Player button; Blitz's time and Rising's pace change by tapping the chosen mode again (owner), each with its own list; High Scores has 1 Player and 2 Players tabs with a mode row each (one tab per mode does not fit a phone).
- **Next queue look (2026-12-20, owner "Rek på alla"):** Hold and the first Next keep the board's shaded cells; Next 2 and 3 stay flat with a thin ring (F-092), so they read clearly when small.
- **Practice levels and Evolve (2026-12-20, F-099):** levels 1–10; Evolve moves one step per match, not after a close one (within 10 %: points in Score Duel, the survivor's stack height in Battle, since Battle ends at the first top-out).
- **Battle ends at the first top-out (2026-12-20, B-065):** the survivor's game stops and wins at once; Score Duel keeps going until both are out (owner: "Rätta endast Battle, och låt score duel vara som det är").
- **Practice against the computer (2026-12-20, F-098, ADR 0014):** on the 2 Players start screen, runs on the device, also offline and while 2 Players takes no new players (it is not networked play); results are shown, not saved.
- **Web basics (2026-12-19, T-021):** Bricks follows WEB.md. It keeps its own design (spec 5.0) and uses no shared base design or theme (WEB 3, WEB 9). Resetting keyboard or controller keys asks first ("Reset keyboard controls?", Reset and Cancel, Cancel focused; owner Q1 yes). Bricks has no dropdown menus, so WEB 2 has nothing to apply to.
- **Design branch (2026-12-09):** the owner asked for upcoming design changes in their own branch: they went to `design-review` (not `main`, so not live) until the owner said to merge (published 2026-12-18). From 2026-12-18 new work goes straight to `main` again (owner: "Gör nya ändringar direkt på main som tidigare"). New players start with the Vivid block colours (owner, same day).
- **Viewer layouts (2026-12-03, F-082, F-083):** computer/tv uses the arena layout (boards at the edges, numbers in the middle); Prylen shows the match scoreboard in 2 Players and Hold plus next pieces in 1 Player. Options page: https://claude.ai/artifact/S99avRgby4zQqggC481Nk6
- **Mode order (2026-12-03, F-084, Q1 with recommendation):** Battle is the default 2 Players mode and comes before Score Duel everywhere (lobby cards and High Scores tabs).
Owner decisions that adjust the shared rules for this repo. Older product decisions are in `docs/adr/` and *Project rules* below.

- **IDs (2026-11-10):** Bricks keeps `F-`/`B-`/`T-` (T = operational/owner task) instead of `D-`.
- **Publishing (2026-11-11):** push to `main` after every run (temporary breakage is acceptable, the owner is the only tester); no `auto-merge.yml` is needed because agents can push to `main`. (Until 2026-11-27 the admin Worker was deployed from `feature/operating-controls` and Firebase rules were published by the owner; both retired in T-009.)
- **`CLAUDE.md`:** kept as a one-line import of `AGENTS.md`; no rules live in it.
- **Workstreams (2026-12-23, replaces 2026-11-11):** music is made in the private repo `BadBagel47/trythis-music`; Bricks integrates approved songs itself, when one arrives in the backlog.
- **Music tempo (2026-11-11, T-005):** new music keeps a stable BPM; *Bricks Theme* keeps its danger tempo rise (132 → 172 BPM).
- **Opponent board (2026-11-12, B-004):** fix shipped; the owner checks it on two devices.
- **Modern block colors (2026-11-15, T-007):** keep the current per-piece colors; a guideline-avoiding assignment is parked as F-027.
- **Admin after the move to network-kit (2026-11-18, F-007):** Bricks will use network-kit's admin page and its sign-in as they are; Bricks' own admin Worker is retired then. Gaps recorded in network-kit: network-kit F-057 (separate 1 Player On/Off/Until) and network-kit F-058 (administrators playing while closed).
- **Timing of the move (2026-11-18, T-008):** Bricks may move before network-kit is proven in another game, once network-kit has network-kit F-057 (1 Player On/Off/Until) and network-kit F-058 (administrators play while closed), both in v0.9.0, and network-kit F-059 (admin-issued invitations, not built), and has been tested more.
- **Icon (2026-11-18, F-035):** the logo's B tile in orange, tilted like in the logo, on the dark background. On Android (2026-12-19, F-096, option A) the whole tile shows inside the circle.
- **Drop choice (2026-11-18, F-034):** Drop / Hard Drop / Both, default Both, for every kind of control; with one drop button the three buttons form one row, centred vertically beside the rotate buttons in the Split layout.
- **Fullscreen (2026-11-18, F-033):** button next to the Settings button on the main menu; the choice is remembered and the game returns to fullscreen at the first tap next time (recommendation approved); the game can be added to the home screen as an app (recommendation approved).
- **Touch button size (2026-11-18, F-031, Q1 with recommendation):** the Settings *Button size* slider is removed; on phones the touch controls are as large as fits below the board.
- **Room codes after the move (2026-11-18, T-008):** 6 characters, network-kit's default, from the move to network-kit; until then Bricks keeps 4.
- **Move to network-kit (2026-11-19, F-028/F-036, "Kör A rek"):** Rejoin last room replaces Reopen Previous Room (while network-kit keeps the room); Bricks' room server is a new Worker on the same Cloudflare account, deployed from GitHub; the operating-controls project rule is rewritten when F-028 is published; anti-cheat later as its own item; Firebase and Cloudflare side by side with a switch on the 2 Players screen (Firebase first); measurements on the result screen and under Connection in Settings.
- **Restore point before F-028 (2026-11-18):** tag `archive/restore-before-f028` marks the published game before the move to network-kit (made by the archive workflow; restore with `git push origin archive/restore-before-f028:refs/heads/<branch>` or revert `main` to it).
- **Danger music (2026-11-18, F-037):** as in NES Tetris: fast music while a locked block is in the top six rows, normal music as soon as they are empty (no margin).
- **network-kit feedback (2026-11-19):** improvements for network-kit found while working in Bricks are raised with the owner as they come up, recorded as `T-` items in the backlog, and sent to the network-kit session only after the owner's yes (project rule in `AGENTS.md`).
- **Room caps (2026-11-19, T-012):** Bricks keeps network-kit's default caps per room and day (from 0.16: about 4 hours with activity, 150,000 messages).
- **Invitation QR code (2026-11-19, F-039):** a QR Code button next to Copy Invite Link in both 2 Players versions; it closes when the lobby is full (F-042).
- **Touch layout default (2026-11-19, F-041, Q3 with recommendation):** Split is the default and listed first; everyone who had Row saved moves to Split once and can choose Row again.
- **Start countdown (2026-11-19, B-029):** in Cloudflare matches, "First brick in" with bricks dropping onto a pile (logo colours and tilts, 5 blue … 1 purple) over the dimmed match screen; the 5 s countdown is kept. Same countdown for Firebase is an idea, not planned.
- **Abandoned match (2026-11-19, B-028, Q1 with recommendation):** the remaining player's board freezes with the note and Return to lobby; the music stops.
- **Tablet start screen (2026-11-19, B-026, Q2 with recommendation):** every portrait screen stacks the start screen as on phones.
- **Start screen widths (2026-11-19, F-045):** logo and menu buttons equally wide: on phones the buttons follow the logo, on tablets in portrait the logo grows to the buttons' width.
- **Rules (2026-11-20, F-046, F-052 – F-055):** Classic / Modern / Custom in Settings → 1 Player, Modern by default; Modern = 7-bag, SRS wall kicks, lock delay, 3 next pieces, Hold, ghost piece; Custom shows the switches only when chosen and starts from the preset chosen before (Q7 a); one high-score list with a Classic/Modern/Custom label (Q5); Cloudflare matches choose Classic or Modern, Firebase stays Classic (Q4). Modern scoring (T-spins, combos) parked as F-058.
- **Design and animations (2026-11-20, standing):** every new or changed element follows Bricks' design and animations; ask the owner when unsure (project rule in `AGENTS.md`).
- **Settings removed (2026-11-20, F-048, F-049):** no Game effects or Interface animations setting; only the system's reduced-motion choice turns animations off.
- **Touch controls only where usable (2026-11-21, F-068, owner):** hide the touch controls on devices where they cannot be used.
- **Runs A–D of 2026-11-21 ("Kör alla rek"):** F-067: everyone with Bottom saved moves to Top once (Q4) and Bottom stays available (Q5, F-060 not decided); F-066: both result screens (1 Player Game Over and the 2 Players result) (Q1), Space chooses only when pressed anew after the screen has been open a moment (Q2), the highlight starts on the first choice and the arrows move between the large choices only (Q3); F-068: on devices without a touch screen the touch-only choices in Settings are hidden too, Drop and repeat stay (Q6).
- **Shift-click shows all settings (2026-11-21, F-070, owner)** and **arrow keys reach Settings/fullscreen and work in Settings, left/right change multi-part choices (2026-11-21, F-071, owner).**
- **Hard Drop as a wide bar (2026-11-22, F-072, owner; Q1, Q2 with recommendation):** with both drops, Hard Drop is a bar as low as the Hold button, as wide as the three buttons below and level with Hold; with Hold at the bottom or no Hold it sits at the top of the pad; the one-drop row is unchanged.
- **Sweden-only and room address (2026-12-03, trythis-infra F-013, T-016, owner):** bricks.trythis.one and bricks-rooms.trythis.one go through Cloudflare with the Sweden block; Bricks sets no routes or custom domains itself; workers.dev is closed right after the switch (Q2); how deploy checks pass the block is asked of trythis-infra (Q1).
- **Mode pictures (2026-12-03, F-081, owner):** Battle: garbage sent to the opponent's board; Score Duel: the taller stack with a three-point crown.
- **Start screen lock (2026-12-03, B-051, owner):** the start screen is locked only while it fits the window (Q1).
- **Back gesture (2026-11-30, F-080, owner):** back goes back inside the game; in a game it opens the pause menu and does nothing while paused (Q1); in 2 Players it does what the screen's buttons do (Q2).
- **Swipe as default (2026-11-30, F-079, owner):** "Vänta"; not built.
- **Sound sets (2026-11-27, F-078, owner):** Original, Muted and Soft for move, rotate and hard drop, chosen in Settings; Original by default (replaces F-074's switch to Soft for everyone).
- **Ghost piece (2026-11-27, B-050, owner):** the piece's colour lightened with white, dashed, with a faint fill (Q1).
- **Firebase retired (2026-11-27, T-009, "Kör a, b och c rek"; ADR 0011):** saved as tag `archive/restore-before-t009`; 2 Players only on Cloudflare; Transfer Host added to the Cloudflare lobby (Q1); the owner deletes the Firebase project and the admin Worker with D1 (Q2); `feature/operating-controls` archived as a tag (Q3).
- **Faster publishing (2026-11-27, T-015, owner):** all tests still run before a publish (Q1); browser tests in their own job beside the build.
- **Rotation (2026-11-27, B-049, owner):** I, S and Z have two positions in Classic and Modern (Q1) and in 2 Players (Q2).
- **Sound effects (2026-11-26, F-074, owner):** "Låt oss prova med mjukt klick": Soft click for move, rotate and hard drop, as a try; the lock sound stays.
- **Lobby and start screen motion (2026-11-26, F-077, owner):** no falling bricks in the lobby (F-073 idea 7 dropped); the start-screen logo tiles float out of step (a try).
- **Rules order (2026-11-26, F-076, owner):** Modern comes before Classic wherever the rules are chosen.
- **Offline 1 Player (2026-11-25, F-075, owner; ADR 0010):** own service worker; a new version is used the next time the app opens (Q1; since B-048, 2026-11-26, owner: as soon as it is downloaded and the player is on a screen without a game); offline 2 Players is dimmed and inactive with "Needs a connection" (Q2, recommendation for the text line approved).
- **1 Player always open (2026-11-25, B-045, owner):** "1 player [ska] inte kunna stängas av alls": operating controls apply only to 2 Players (networked play); the 1 Player admission check goes, and no `solo` mode is needed in network-kit (T-009). Project rule in `AGENTS.md` and spec section on operating controls updated.
- **Lobby and swipe build (2026-11-24, F-073/B-044, "Kör A och B rek"):** the new lobby is built for Cloudflare 2 Players only (the Firebase lobby is unchanged until T-009); Ready replaces "Guest approves settings" and a settings change clears the guest's Ready; after a match both start not ready. Swipe: the first direction locks the swipe, one swipe acts on one piece, an upward swipe still hard drops, and with Drop only a downward flick adds nothing.
- **Lobby sketch answers (2026-11-23, F-073, owner):** the host counts as ready only after actively pressing Ready; the head-to-head record is kept by each device (it starts over on a new device).
- **Headline without full stop (2026-11-22, B-043, owner):** "Ta bort punkten också": the start screen headline is "Make room for one more"; the project rule in `AGENTS.md` changes with it.
- **F-070, F-071 answers (2026-11-21, owner):** Q1: all settings show only during that visit to Settings, and changes made there are saved as usual. Q2: on the start screen the arrows go in a loop 1 Player → 2 Players → High Scores → fullscreen → Settings → 1 Player (Up from 1 Player reaches Settings, then fullscreen, then High Scores; Down from High Scores reaches fullscreen, then Settings, then 1 Player). Q3: as recommended (up/down move between settings; left/right change multi-part choices, switches, the starting level and sliders; Enter or Space for key buttons and Save name; the usual focus ring).
- **Both Hold placements stay (2026-11-21, F-060, owner):** "Vi behåller båda hold": Top (default) and Bottom remain choices.
- **Settings order (2026-11-21, F-069, Q1 with recommendation):** Personal · 1 Player · Display · Audio · Touch controls (touch screens only) · Controls (Drop, repeat) · Keyboard · Controller · Connection · Privacy.
- **Hold button Top by default (2026-11-21, F-067, owner):** in Settings → Hold button, Top is the default and is listed first.
- **Arrow keys in menus (2026-11-21, F-066, owner):** on the start screen, the result screen and the pause dialog the arrow keys move the large yellow highlight and Enter or Space chooses; Resume goes to the bottom of the pause dialog.
- **Keyboard keys (2026-11-21, F-065, owner):** ↑ also rotates clockwise and Shift also holds by default; every keyboard action can have a second key.
- **↑ rotates clockwise (2026-11-21, owner):** "Vi kör det som är vanligast": ↑ stays clockwise, as in most modern games; players who prefer counterclockwise move it in Settings → Keyboard.
- **Second keys in Settings (2026-11-21, F-065, Q1 with recommendation):** Settings → Keyboard shows two key buttons per action, the second can be cleared; players who changed their keys keep them and get ↑ and Shift as second keys only where those are free.
- **Modern scoring (2026-11-21, F-058, owner):** "lägg in, men inte på som standard": available, but off by default and not part of Modern.
- **Game end with pieces above the board (2026-11-21, F-057, Q1 with recommendation):** the game ends when a piece locks with any part above the board, or a new piece has no room to appear above it; the board stays 20 rows. A switch in Custom too.
- **Modern scoring only in 1 Player (2026-11-21, F-058, Q2 with recommendation):** a switch under Custom (off in Classic and Modern, off when Custom starts); matches and Battle garbage unchanged.
- **Pieces above the board in Modern (2026-11-21, F-057, owner):** "Vi gör den som en del av modern": a Modern rule (off in Classic, a switch in Custom).
- **After a new version (2026-11-21, B-040, Q1 with recommendation):** when a part of the game cannot be loaded because a newer version was published, the page reloads once by itself and reopens 2 Players; if it still fails, a short message with Try again and Main menu instead of a black screen.
- **Row removed (2026-11-21, F-059, owner):** the Row touch layout goes ("Den känns överflödig"); only Split remains, and anyone who had Row moves to Split.
- **Own layout needs a reset (2026-11-21, F-061, owner):** the own control layout must have a way back to the standard layout.
- **Own layout editor (2026-11-21, F-061, Q1 with recommendation):** opened with "Edit layout" under the touch-control choices in Settings; it shows the game screen with sample pieces, the button groups are dragged into place and resized, a slider sets the board's height, Done and Reset at the top.
- **Key repeat settings (2026-11-21, F-056, Q2 with recommendation):** in Settings next to the touch-control choices, defaults as today.
- **Touch controls on wide touch screens (2026-11-21, B-039, Q1 with recommendation):** shown whenever the device has a touch screen and no mouse, whatever its width (iPad in landscape); hidden on computers with a mouse as before.
- **Hard Drop as a normal button again (2026-11-20, B-037, Q5 with recommendation):** the whole Hard Drop button reacts; the larger gap from B-035 stays and the arrows below own all of it (replaces B-035's 30 % strip).
- **Match screen on tablets (2026-11-20, B-038, Q6 with recommendation):** the boards grow on tablets as far as the height allows and the top bar and score cards are exactly as wide as the boards; the touch controls stay at the screen edges.
- **Hard Drop by mistake (2026-11-20, B-035, Q4 with recommendation):** more space between Hard Drop and the row below, and the lower buttons also take the gap and the lowest part of the Hard Drop button; Hard Drop still acts at once when pressed.
- **Logo over the board (2026-11-20, F-063, Q1 with recommendation):** on phones in portrait the 1 Player logo is centred over the board and gets smaller where the board is narrow, rather than reaching over the side column.
- **Hold button (2026-11-20, F-050, Q1 with recommendation):** Split: the pad's free top corner on the outer side; Row: last in the row, the seven buttons may be drawn down to 36 px (owner's choice during the run).
- **Borders (2026-11-20, F-051, Q2 with recommendation):** `--line` #3A4268.
- **Orange (2026-11-19, F-044, Q1 with recommendation):** orange fill is for Start Match and selected options; Copy Invite Link is outlined like the other room buttons.
- **Hosting (2026-11-10):** GitHub Pages with the custom domain https://bricks.trythis.one instead of the spec's Firebase Hosting; Firebase was the auth/database backend until T-009 (2026-11-27) (`docs/DEPLOYMENT.md`).
- **Visual refresh (2026-11-10):** spec section 5.0 design, generated audio, optional Ghost piece (off by default); block colors since F-024 are Retro / Tones / Vivid (Vivid was called Modern until F-062, 2026-11-20).
- **Operating controls (2026-11-09):** approved as described in the project rules; public modes start On.
- **Shared rules adaptation (2026-11-12):** model advice and translation follow the shared rules (only models in the agent's own environment; working documents are never translated); finished milestone authorizations and duplicated working rules were removed; old branches are kept as `archive/*` tags (restore: `git push origin archive/<branch>:refs/heads/<branch>`).

## Pending adaptation

None. The web basics adaptation (WEB.md, rules v1.13–v1.18, items 1.1–1.7) was run on 2026-12-19 (owner: "Ja" to Q1, then "Kör anpassning"); see T-021 in `docs/BACKLOG.md`.

Earlier: The v1.2/v1.3 adaptation plan (items 1.1 – 4.1) was run on 2026-11-12: 11 old branches archived as `archive/<branch>` tags and deleted, project rules moved to `AGENTS.md` (outdated and duplicated ones removed; shared rules apply for model advice and untranslated working documents), history moved to `PROGRESS.md`.

## Current state (2026-12-03)

- Live: https://bricks.trythis.one (Pages from `main`); 2 Players control on network-kit's admin page (game `bricks`, mode `duo`).
- Latest work, newest first (older entries in `PROGRESS.md`):
  - 2026-12-24: F-107 Zen's level stays at the starting level.
  - 2026-12-23: B-071, B-072 small text and detail fixes (run C). Runs D (B-068) and E (T-023) still proposed.
  - 2026-12-23: B-069, B-070 the match screen fits computers, small phones and landscape phones; landscape dialogs and start screen fit (run B).
  - 2026-12-23: B-067 Blitz in 2 Players and practice ends and saves (run A of the review).
  - 2026-12-23: review (four reviewers): B-067 Blitz in 2 Players does not end (High), B-068 – B-072, T-023; runs A–E proposed.
  - 2026-12-23: F-106 Zen in 1 Player; zen track requested of the music studio (`docs/music/REQUESTS.md`).
  - 2026-12-22: F-101 the Rising card (next row, hole pips, rows waiting). F-106 Zen mode recorded as an idea.
  - 2026-12-22: F-105 gentler Rising (holes in runs of six, clears hold rows back, calmer pace).
  - 2026-12-22: F-104 calm screen changes (cross-fade only, no rising rows).
  - 2026-12-22: F-102 Blitz time and Rising pace by tapping the mode again; F-103 countdown sounds.
  - 2026-12-20: B-066 the 2 Players screen scrolls again (the fit lock watched the loading view). F-101 proposed.
  - 2026-12-20: F-100 run B, Blitz and Rising in 1 Player, High Scores per mode for 1 and 2 Players.
  - 2026-12-20: F-100 run A, Race, Blitz and Rising in 2 Players and practice (ADR 0015).
  - 2026-12-20: F-099 practice levels 1–10 and Evolve.
  - 2026-12-20: B-065 Battle ends for both when the first player is out (Score Duel unchanged, owner).
  - 2026-12-20: F-098 Practice vs Computer in 2 Players (on the device, also offline; results not saved).
  - 2026-12-20: F-097 clearer board frame, lighter empty cells and clearer box edges for dim screens.
  - 2026-12-20: T-019 wrangler 4.176; `npm audit` clean.
  - 2026-12-19: B-064 a cancelled back swipe on Android no longer shrinks the board or moves the buttons (a short drop in window height is held for up to 5 s; owner confirmed on the Pixel).
  - 2026-12-19: F-096 Android home-screen icon shows the whole tilted tile (option A).
  - 2026-12-19: B-063 High Scores no longer scrolls in Brave on the Pixel (the fit check ignored the card's invisible bottom padding).
  - 2026-12-19: T-021 web basics: key arrows and rotate arrows are icons, numbers keep equal width and stay with their labels, Enter key hints, 44 px targets, one reduced-motion rule, a reset question for keys and a loading view with bouncing bricks.
  - 2026-12-19: F-083 works end to end: Prylen shows Bricks games (owner confirmed).
  - 2026-12-19: B-059, B-060 fit lock on every screen; Settings shows whether the screen got the last summary.
  - 2026-12-19: F-083 run 1: external-screen feed (off until the owner adds `SCREEN_FEED_URL`); run 2 in the Prylen session.
  - 2026-12-18: B-058 board size fixed from the start (svh).
  - 2026-12-18: F-095 version in Settings; button-only switches follow Show buttons.
  - 2026-12-18: design runs A–G, B-057 swipe fix and F-094 one touch system published (from `design-review`).
  - 2026-12-17: T-018 Vite 8.4.4 (security, development server only).
  - 2026-12-03: F-082 viewer for 2 Players on a computer, tv or phone (arena layout).
  - 2026-12-03: B-054 chosen mode card keeps its text width; F-084 Battle first and the default mode.
  - 2026-12-03: B-053 equal lobby cards; F-081 new Battle and Score Duel pictures.
  - 2026-12-03: B-051 start screen locked when it fits; every screen change starts at the top.
  - 2026-12-03: T-016 2 Players only at bricks-rooms.trythis.one; workers.dev closed.
  - 2026-11-30: F-080 back gesture goes back inside the game.
  - 2026-11-27: F-078 Sound set (Original, Muted, Soft) in Settings, Original by default.
  - 2026-11-27: B-050 ghost piece lighter with a faint fill, visible in every colour.
  - 2026-11-27: T-009 Firebase 2 Players and the admin Worker retired (tag `archive/restore-before-t009`); Transfer Host in the lobby; T-015 faster publishing; B-049 I, S and Z keep their place when rotated.
  - 2026-11-26: B-048 a new version takes over on the start screen as soon as it is downloaded.
  - 2026-11-26: B-047 centred + and # tiles; title spacing and weight beside the back button.
  - 2026-11-26: F-074 Soft click move, rotate and hard drop sounds in the game.
  - 2026-11-26: F-077 no falling bricks in the lobby; floating logo tiles on the start screen.
  - 2026-11-26: B-046 no page scrolling during games; swipe on the whole game screen; landscape layout on large phones.
  - 2026-11-26: F-076 Modern before Classic in the rules choices.
  - 2026-11-25: F-075 1 Player offline (service worker); B-045 1 Player always open, starts at once.
  - 2026-11-24: F-073 new 2 Players lobby (Cloudflare) with Ready for both.
  - 2026-11-24: B-044 swipe moves the piece while the finger moves; a flick goes all the way.
  - 2026-11-22: F-072 Hard Drop as a wide bar level with Hold.
  - 2026-11-22: B-043 start screen headline as wide as the logo, one line, no full stop.
  - 2026-11-22: B-042 password managers leave the player name field alone.
  - 2026-11-21: F-061 own touch layout (Settings → Edit layout, Reset); F-059 Row touch layout removed.
  - 2026-11-21: F-056 Repeat delay and Repeat speed settings for held buttons.
- Waiting on the owner: the High Scores page and the start screen after a game on the Pixel (B-059, B-060). The owner's phone is a Pixel 10 Pro with Brave; the Battle card's text when chosen on the iPhone (B-054); the viewer on a tv or computer during a real match (F-082: Copy Watch Link, Watch Game, the count); run B (F-083 Prylen, design first) proposed; a 2 Players match on the new address (T-016); the start screen after a game on the iPhone (B-051); the back gesture on the phone (F-080); F-079 Swipe as default (owner: wait); S, Z and I rotation in play (B-049); Transfer Host on two devices; no scrolling and swiping beside the board on the phone (B-046, also a large phone in landscape); 1 Player offline in the home-screen app (F-075: open once online, then flight mode) and the instant start (B-045); trying the sound sets in play (F-078: Original, Muted, Soft); the new lobby on two devices (F-073; both need the new version); swipe with the finger (B-044); F-072 Hard Drop bar with the thumb; F-057 and F-058 in play; F-061 own layout on the phone; F-056 repeat settings; B-035/B-037 with the thumb (Hard Drop neither by mistake nor hard to press); B-038 and B-039 on the iPad (portrait and landscape); run A on a phone (match side column and top bar, 1 Player top bar, landscape with Row, no fullscreen button in the home-screen app); the QR box on the iPad (B-031); the countdown, Split default and stopped abandoned game on a phone (run A of 2026-11-19); a real Cloudflare 2 Players match on two devices and a look at Settings → Connection (F-028, F-036); phone checks of F-030 – F-035, B-019, B-018 and B-017; a two-device check of B-004; whether the privacy text is enough.
- Next: all design runs A–G and runs H (B-057), I (F-094) published on 2026-12-18 (branch `design-review` merged into `main`, owner: "Publicera"); J (Vite update) on `main`; runs B–G proposed (2026-12-09, see `docs/BACKLOG.md`); F-083 Prylen run still proposed. F-006 music is made in `BadBagel47/trythis-music`; three Zen songs for F-106 wait there for the owner's choice.
- Older checkpoints and history: `PROGRESS.md` (section *Handoff history*) and git history.

## Documentation map

| What | Where |
| --- | --- |
| Agent rules | `AGENTS.md` (reference to the shared rules and the Bricks project rules; `CLAUDE.md` imports it); owner decisions in *Decisions* above |
| Product requirements | `BRICKS_SPEC.md` (section 5.0 = approved visual design) |
| Current state, environments, resources | this file |
| Goals | *Product direction* below and spec section 4 |
| Open features, bugs and tasks (`F-`/`B-`/`T-` IDs) | `docs/BACKLOG.md` |
| Done work per milestone, with checks | `PROGRESS.md` |
| Released changes | `CHANGELOG.md` |
| Why things are built this way | `docs/adr/` |
| Subsystems | `docs/ENGINE.md`, `docs/AUDIO.md`, `docs/INPUT.md`, `docs/archive/MULTIPLAYER.md`, `docs/archive/OPERATING_CONTROLS.md`, `docs/archive/OPERATING_SETUP.md`, `docs/archive/FIREBASE_QUOTA.md`, `docs/archive/FIREBASE_ACCESS.md` |
| Music themes and the owner test player | `docs/music/` (see its README) |

## Product direction (goals)

- A polished, NES-inspired falling-block game for casual play with friends, on
  phone and desktop, in the browser; 1 Player also offline (F-075).
- Two-player Score Duel and Battle on network-kit (Cloudflare) with reconnection,
  results, head-to-head record and rematch.
- Owner-controlled access for 2 Players on network-kit's admin page; 1 Player is
  always open.
- Free to run: Cloudflare free tier and GitHub Pages; no paid services without
  owner approval.
- Later: more music (F-006).

## Provisioned resources and private configuration

These resource identifiers are not credentials:

| Resource | Current value |
| --- | --- |
| Cloudflare account | Ofi's Account, `ba62b17cf838a334c50450438732f225` |
| Room Worker | `bricks`, https://bricks-rooms.trythis.one only (route set by trythis-infra; workers.dev and preview addresses closed, T-016), deployed by `.github/workflows/rooms.yml` |
| GitHub Actions secret | `TRYTHIS_COUNTRY_BYPASS` (shared with trythis-infra and network-kit; sent as `x-trythis-country-bypass` so the deploy check passes the Sweden block; added by the owner 2026-12-03) |
| GitHub Actions secret | `CLOUDFLARE_API_TOKEN` (owner screenshot 2026-11-28: D1 is not granted; Cloudflare Pages Edit and Containers Edit are, which Bricks does not use; the token is shared with other projects, so they stay (owner, 2026-11-28)) |

Retired on 2026-11-27 (T-009, ADR 0011); deleted by the owner (confirmed 2026-11-30), except Mailjet, which is kept:

| Resource | Value |
| --- | --- |
| Admin Worker | `bricks-operating` (https://bricks-operating.l8p1.workers.dev) |
| D1 database | `bricks-operating`, `665b9d70-e43f-47f3-a15b-875abfb256a5` |
| Firebase project | `bricks-8f56b` (Realtime Database, Anonymous Auth, service account `bricks-operating@bricks-8f56b.iam.gserviceaccount.com`) |
| Repository variables | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_OPERATING_ORIGIN` (no longer read by the build) |
| Mail sender | `system@trythis.one` via Mailjet (only the admin Worker's sign-in links used it; the owner keeps the Mailjet account for possible later use, 2026-11-28, so it is not deleted) |

The setup history of these resources is in `docs/archive/OPERATING_SETUP.md` and in the tag
`archive/restore-before-t009`. Never print credentials or request them in chat.

## Architecture, reuse and deployment

- Engine (`src/engine/`) independent of React, input, audio and networking; UI in `src/ui/`
  and `src/App.tsx`; 2 Players in `src/net/` on the vendored network-kit client; shared match
  pieces (results, snapshots, connection measurements, result views) in `src/multiplayer/`.
- Publishing, offline copy and the room Worker: `docs/DEPLOYMENT.md`.

## Durable product and workflow

- Hobby game for friends: NES-inspired mechanics, engine independent of UI,
  ordinary authorization, simple operation over advanced anti-cheat.
- 2 Players: admitted games finish after closure; new starts and rematches are
  refused while 2 Players takes no new players; game links and admin lobbies
  still work. 1 Player cannot be closed.
- Keep the current state short and retain durable requirements in the spec.
- Model choice is per run. Saved documents use neutral levels: a strong model with high reasoning for multiplayer, rules or access work; a standard model at medium level for focused features; an economical model for copy or styling only. Do not claim a model switch happened.

## Verification and environment limits

Latest (2026-11-27): 157 unit tests, 34 browser tests and 4 two-player tests (local room Worker)
passed; lint and build passed.

```sh
npm run lint
npm test
npm run build
npm run test:browser
npm run test:net
```

The two-player tests start a local room Worker with Wrangler (proxies unset for it) and two
browsers; `XDG_CONFIG_HOME` points Wrangler at a writable folder. The managed environment cannot
reach workers.dev or bricks.trythis.one; CI is the gate for the live site.

Further references: `docs/adr/`, `docs/archive/` (Firebase and admin Worker), `PROGRESS.md`.
