# Changelog

All notable changes to Bricks are documented here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). The project does
not publish version numbers yet; entries are grouped by deployment.

## [Unreleased]

### Changed (2026-12-24, F-107)
- Zen: the level stays at the starting level, as the speed does.

### Fixed (2026-12-23, B-071, B-072)
- Long names end with "…" in the match bar; titles stay on one line; High Scores rows keep the rules readable on narrow phones; a seven-digit best score fits its box.
- Survival times and "survived … longer" agree (under a tenth says "less than 0.1 s"); Rising and Zen times count whole seconds reached on screen, in the result and in High Scores.
- Practice shows the computer's level instead of a connection and room chip, and the board keeps its size when the game ends.
- High Scores opens on the mode you last played; Risen counts the rows that came up; a reload during a finished match keeps "Winner" or "Time's up".

### Fixed (2026-12-23, B-069, B-070)
- The match screen fits computers and small phones: the side column ends with the board and the meter is as tall as the board.
- Landscape phones: the 1 Player board is taller and the boxes beside it stay clear of the buttons; dialogs and the match result keep their buttons on screen; the start screen fits.

### Fixed (2026-12-23, B-067)
- Blitz in 2 Players and practice ends when the time runs out, shows the result and saves it.

### Added (2026-12-23, F-106)
- Zen in 1 Player: a calm mode where the pieces keep the starting speed; the game ends as usual and shows your score, lines and time played, without High Scores.

### Changed (2026-12-22, F-101)
- Rising shows a card beside the board: seconds to the next row, how many more rows keep the hole in place, and rows waiting for your next landing.

### Changed (2026-12-22, F-105)
- Rising is gentler: grey rows come in runs of six with the hole in the same column, clearing two or more lines at once holds waiting rows back, and the rows come more slowly (Slow from every 12 s, never faster than every 4 s).

### Changed (2026-12-22, F-104)
- Moving between screens is a calm cross-fade; buttons and list rows no longer slide in on each visit.

### Added (2026-12-22, F-102, F-103)
- 1 Player: tap Blitz or Rising again on the start screen to change its time (2, 3 or 5 minutes) or pace (Slow, Normal, Fast); each choice has its own High Scores list.
- Countdown sounds: the 2 Players start ticks 3, 2, 1, Blitz ticks its last ten seconds, and Rising ticks softly when a row is due.

### Fixed (2026-12-20, B-066)
- The 2 Players screen scrolls again when its settings are taller than the screen.

### Added (2026-12-20, F-100)
- 1 Player has three modes, chosen under the 1 Player button: Endless (as before), Blitz (two minutes, most points) and Rising (grey rows rise, survive as long as you can).
- High Scores has a 1 Player and a 2 Players tab, each with a row for its modes; every mode keeps its own list.

### Added (2026-12-20, F-100)
- Three new 2 Players modes, also in practice: Race (first to clear 20 or 40 lines), Blitz (most points in 2, 3 or 5 minutes) and Rising (grey rows rise for both, faster over time; last one standing wins).
- The lobby shows the five modes as small tiles, with the chosen mode's rule and its own setting.

### Changed (2026-12-20, F-099)
- Practice: the computer has levels 1 to 10 instead of Easy, Normal and Hard, and Evolve moves its level after each match (up when you win, down when you lose, unchanged after a close match).

### Changed (2026-12-20, B-065)
- Battle ends for both as soon as one player is out; the other wins at once instead of playing on. Score Duel is unchanged.

### Added (2026-12-20, F-098)
- Practice vs Computer in 2 Players: Battle or Score Duel against an Easy, Normal or Hard computer, also offline. Practice results are shown but not saved.

### Changed (2026-12-20, F-097)
- The board has a clearer frame and slightly lighter empty cells, and the boxes beside it a clearer edge, so they stay visible on a dim screen.

### Security (2026-12-20, T-019)
- The deploy and test tool for the 2 Players room server is updated; its development-only security advisories are gone.

### Fixed (2026-12-19, B-064)
- On Android, a back swipe that is let go no longer shrinks the board or moves the buttons while the system bars show.

### Changed (2026-12-19, F-096)
- The Android home-screen icon shows the whole tilted B tile on the dark background.

### Fixed (2026-12-19, B-063)
- High Scores with ten entries no longer scrolls on phones where the browser's toolbars take some of the height.

### Changed (2026-12-19, T-021)
- Arrow keys, rotate arrows and the remove mark are drawn as icons that sit level with the text.
- Numbers keep an even width, and a number stays on the same line as its label.
- Resetting keyboard or controller controls asks first.
- 2 Players and the viewer show bouncing bricks while they load.
- Small buttons in Settings and the room row are at least 44 px; reduced motion turns off every animation.
- Phone keyboards show Done on the name field and Go on the room code.

### Changed (2026-12-19, B-062)
- An external screen can show the pieces in the colours you see in the game, and the players in their lobby colours.

### Changed (2026-12-19, B-061)
- "Screen connected" shows as a small green badge under the headline and fades after a few seconds.

### Fixed (2026-12-19, B-059, B-060)
- Screens that fit the window (High Scores, Settings when short, the start screen, 2 Players) no longer scroll or bounce; empty space below the last item no longer counts.
- The start screen no longer shows scrollbars for a moment after a game.

### Added (2026-12-19, F-083)
- Settings shows whether the last summary reached the connected screen, and if not, why.

### Changed (2026-12-19, F-083)
- Connecting an external screen asks first ("Connect this screen?"), so a link from someone else cannot connect your games to their screen.
- The external screen gets at most one summary a second (changes of status at once), to save requests on the shared account.

### Added (2026-12-19, F-083)
- An external screen (first Prylen) can show your game: pair it by scanning its QR code; it then gets a short summary of each 1 Player game or match. Only in builds with a screen address; nothing changes for other players.

### Fixed (2026-12-18, B-058)
- The board no longer changes size just after a game starts when the touch buttons are shown.

### Added (2026-12-18, F-095)
- Settings shows the version this device runs at the bottom. Left-handed layout and Hide touch controls… show only while Show buttons is on.

### Security (2026-12-17, T-018)
- Vite updated to 8.4.4 (Dependabot alert 2: a network-exposed development server could run remote code; only local development was affected, not the published game).

### Changed (2026-12-17, design runs D, B and E, published 2026-12-18)
- F-090: secondary text at least 14 px, fewer corner radii, two button heights; the menu buttons are equally tall; headings use the system's rounded font everywhere (the named font was never loaded).
- F-087: on computers and tvs the board fills the window's height in 1 Player and the match, the opponent's board is readable beside it, and text grows on large screens.
- F-091: Settings on a phone: section links at the top, Keyboard and Controller only once used, Save Name only when the name changed, larger reset and remove buttons, named controller buttons.

### Changed (2026-12-17, design runs C, F and G, published 2026-12-18)
- F-088: a calmer 2 Players lobby (players, settings with labels, then actions; room and watch links below); Copy Invite Link is the orange button while you wait alone; the start screen has no card around Host Game.
- F-089: the result shows the deciding number large (survival time in Battle) and no separate Battle table.
- F-092: Pause on computers, clearer next pieces, a larger board in the match on phones with the buttons right under it, Level and Lines boxed, a visible empty garbage meter and a connection mark that differs in shape.
- F-093: empty high-score lists look like a list, short screens sit in the middle, page titles line up with the content on computers.

### Changed (2026-12-17, B-057, F-094, published 2026-12-18)
- F-094: one touch control system: swiping always works on the game screen, together with the buttons; Settings has a Show buttons switch instead of Buttons or Swipe.
- B-057: a swipe that starts upward and turns sideways now moves the piece instead of hard dropping it.

### Changed (2026-12-09, design review run A, published 2026-12-18)
- B-055: on the 2 Players result the Rematch and Main Menu buttons come right after the match, so they no longer cover the top 3.
- B-056: the viewer's result shows how many matches each player has won while watching, the survival times (Battle) or points (Score Duel), and Winner only on the winner's board.
- F-085: each player keeps one tilted tile colour in the lobby, the match, the result and the viewer.
- F-086: buttons in title case and labels in sentence case everywhere; one word per thing (Rows sent, Game over).
- New players start with the Vivid block colours; a saved choice is kept.

### Added (2026-12-03, F-082)
- F-082: watch a 2 Players match without playing, on a computer, tv or phone: both boards with the score, lines, garbage sent and level between them, and the winner at the end. Open it with Copy Watch Link in the lobby, the QR code on the viewer's screen, or Watch Game with the room code. Up to four can watch; the players see how many.

### Changed (2026-12-03, B-054, F-084)
- B-054: a chosen mode card in the 2 Players lobby keeps the same text width, so its text no longer wraps differently.
- F-084: Battle is the left mode card and the default for new 2 Players rooms; Battle also comes before Score Duel in High Scores.

### Changed (2026-12-03, B-053, F-081)
- B-053: in the 2 Players lobby the Waiting card is as tall as the host's card.
- F-081: new pictures for the game modes: Battle sends garbage rows to the opponent's board; Score Duel crowns the taller stack.

### Fixed (2026-12-03, B-052)
- B-052: reloading the page on Settings or another screen no longer loads the page a second time.

### Fixed (2026-12-03, B-051)
- B-051: the start screen no longer stays scrolled or shifted after a game: every screen starts at the top, and the start screen does not scroll when it fits the screen.

### Changed (2026-12-03, T-016)
- T-016: 2 Players connects to the room server at bricks-rooms.trythis.one; the old workers.dev address is closed.

### Added (2026-11-30, F-080)
- F-080: the back gesture goes back inside the game (Settings, High Scores, 2 Players, the layout editor) instead of leaving the site; during a game it opens the pause menu, and in 2 Players it does what the screen's own buttons do.

### Added (2026-11-27, F-078)
- F-078: Settings → Sound set: Original (the first sounds, the default again), Muted or Soft for moving, rotating and hard dropping a piece, with a short sample when changed.

### Fixed (2026-11-27, B-050)
- B-050: the ghost piece is easy to see in every colour: a lighter outline in the piece's colour and a faint fill, instead of the see-through outline that disappeared with dark colours.

### Removed (2026-11-27, T-009)
- T-009: the Firebase version of 2 Players, the Server switch and Bricks' own admin page; 2 Players runs only on Cloudflare (network-kit) and is controlled on network-kit's admin page. The last version with Firebase is kept as the tag `archive/restore-before-t009`.

### Added (2026-11-27, T-009)
- Transfer Host in the 2 Players lobby: the host can hand the host role to the guest.

### Changed (2026-11-27, B-049, T-015)
- B-049: the I, S and Z pieces have two positions, so turning them keeps them in the same place whichever way they turn (Classic, Modern and 2 Players).
- T-015: publishing runs the browser tests beside the build and no longer runs the Firebase checks (about 2.5 instead of 6.5 minutes).

### Fixed (2026-11-26, B-048)
- B-048: a new version of the game is used as soon as it has been downloaded while you are on the start screen (never during a game), instead of on the second start.

### Fixed (2026-11-26, B-047)
- B-047: the "+" and "#" in the 2 Players tiles are centred; the screen title has more space after the back button and no longer turns thin inside a 2 Players room.

### Changed (2026-11-26, F-074)
- F-074: softer sounds for moving, rotating and hard dropping a piece ("Soft click": short sine clicks and a low, round thump instead of the sharp pulse tones and the high whoosh).

### Changed (2026-11-26, F-077)
- F-077: the 2 Players lobby no longer has falling bricks; on the start screen the logo tiles float gently, each at its own pace (still with reduced motion).

### Fixed (2026-11-26, B-046)
- B-046: the page no longer scrolls during a game; with Swipe the whole game screen takes swipes, not only the board. Large phones in landscape get the landscape layout, so the game fits the screen.

### Changed (2026-11-26, F-076)
- F-076: Modern comes before Classic where the rules are chosen (1 Player Settings and the 2 Players lobby).

### Added (2026-11-25, F-075)
- F-075: 1 Player works offline: after one visit online the game opens from a copy stored on the device, also without a connection; a new version is used the next time the game is opened. Offline, 2 Players is dimmed with "Needs a connection".

### Changed (2026-11-25, B-045)
- B-045: 1 Player is always open and starts at once (no server check before the game); the 1 Player control is removed from Bricks' admin page.

### Changed (2026-11-24, F-073)
- F-073: new 2 Players lobby (Cloudflare): the players face each other as cards with a letter tile and VS, the head-to-head record from this device's results, the room code as a small chip once the opponent is in, Score Duel and Battle as cards with a picture and one line of rules, Ready for both players before the host can start (a settings change asks the guest again; replaces "Guest approves settings"), and faint falling bricks behind (off with reduced motion).

### Fixed (2026-11-24, B-044)
- B-044: swipe controls move the piece while the finger moves; a flick sends it all the way (down: to the bottom, sideways: to the wall).

### Changed (2026-11-22, F-072)
- F-072: Hard Drop on the touch controls is a wide bar, as low as the Hold button and as wide as the three buttons below it, level with Hold when Hold sits at the top; more space to the arrows.

### Fixed (2026-11-22, B-043)
- B-043: the start screen headline "Make room for one more" (now without a full stop) is exactly as wide as the logo and on one line in every window size.

### Fixed (2026-11-22, B-042)
- B-042: password managers such as 1Password no longer wake up when the Player name field gets focus (for example when moving through Settings with the arrow keys).

### Added (2026-11-21, F-070, F-071)
- F-070: Shift-click (or Shift+Enter) on Settings shows every setting for that visit, also those hidden on this device.
- F-071: the arrow keys also reach the fullscreen and Settings buttons on the start screen, and work in Settings (up and down between settings, left and right to change them).

### Changed (2026-11-21, F-069)
- F-069: Settings in a clearer order: Personal, 1 Player, Display, Audio, Touch controls (touch screens only), Controls (Drop and key repeat), Keyboard, Controller, Connection, Privacy.

### Changed (2026-11-21, F-066 – F-068, B-041)
- F-066: the arrow keys move the yellow highlight on the start screen, the pause dialog and the result screens; Enter and Space choose. Resume is now at the bottom of the pause dialog.
- F-067: the Hold button setting lists Top first and uses it by default.
- F-068: devices without a touch screen no longer show the touch controls or the touch-only settings.

### Fixed (2026-11-21, B-041)
- B-041: Cancel no longer sits right next to "Reset keyboard controls" while a key is being chosen.

### Added (2026-11-21, F-065)
- F-065: a second key per keyboard action in Settings → Keyboard; by default ↑ also rotates clockwise and Shift also holds.

### Added (2026-11-21, F-057, F-058)
- F-057: Modern rule "Pieces above the board": when the top is full, a new piece can appear above the board instead of ending the game at once; a piece that locks above the board ends it. Also a Custom switch and in Cloudflare matches with Modern.
- F-058: Custom switch "Modern scoring" (off by default, 1 Player): T-spins, back-to-back and combos score as in modern games.

### Fixed (2026-11-21, B-040)
- B-040: tapping 2 Players on a page opened before a new version was published no longer turns the screen black: the page reloads once and opens 2 Players, or shows a short message with Try again and Main menu.

### Added (2026-11-21, F-061)
- F-061: own touch layout: Settings → Edit layout lets players drag and resize the two button groups and set the board's height on a copy of the 1 Player screen; Reset returns to the standard layout. Used in 1 Player when the device is upright.

### Removed (2026-11-21, F-059)
- F-059: the Row touch layout (one row of buttons) and its choice in Settings; everyone uses Split.

### Added (2026-11-21, F-056)
- F-056: Settings → Repeat delay (Short / Normal / Long) and Repeat speed (Slow / Normal / Fast) for held buttons on touch, keyboard and controller; Normal keeps the earlier timing.

### Fixed (2026-11-21, B-039, B-036, T-014)
- B-039: iPad in landscape and other wide touch screens without a mouse show the touch controls and the Pause button (Split in the bottom corners beside the board; Row and Swipe below it).
- B-036: the Battle help text says that clearing 2 or more lines at once sends garbage rows.
- T-014: the Cloudflare two-player tests check that Battle garbage rows reach the other player.

### Fixed (2026-11-20, B-037, B-038)
- B-037: the whole Hard Drop button reacts again (B-035 had given its lowest part to the arrows, which made it hard to press); the larger gap below it stays and belongs to the arrows.
- B-038: on iPad and other tablets in portrait the match boards grow to use the screen, and on tablets and wider screens the match top bar and score cards are as wide as the boards instead of the whole screen.

### Fixed (2026-11-20, B-035)
- B-035: Hard Drop is no longer pressed by mistake when aiming at the arrows below it (Split): more space between them, and the arrows also answer in the gap and on the lowest part of the Hard Drop button.

### Fixed (2026-11-20, second run A)
- B-030: the Cloudflare match top bar fits on phones: the room code without its label, tighter chips, and the connection status as its coloured dot; the countdown reads Connected instead of Synchronizing….
- B-033: 1 Player on short landscape phones with the Row layout no longer scrolls a few pixels; on the smallest (about 568 × 320) the Next and Hold boxes are only as tall as the pieces.

### Changed (2026-11-20, run A)
- F-060 (test): with Split and two rotate buttons the Hold button sits with the rotate buttons, which move further apart: below the orange rotate button (Bottom, default) or in the free top corner above the other one (Top), chosen in Settings → Hold button while both are tried; mirrored for left-handed. One placement is removed after the test.
- F-063: on phones in portrait the 1 Player top bar follows the columns below it: the logo is centred over the board (smaller where the board is narrow) and Pause is as wide as the side column.
- F-064: no fullscreen button on the start screen in the home-screen app, which is always fullscreen.

### Fixed (2026-11-20, run A)
- B-034: in 2 Players on smaller phones the side column no longer runs under the rotate buttons, so level and lines are visible again: the two later Next pieces sit side by side, the Next and Hold boxes are only as tall as the pieces, and on short phones the opponent's board is a little smaller.

### Changed (2026-11-20)
- F-062: the Block colors choice Modern is now called Vivid, so it is not confused with the Modern rules.

### Added (2026-11-20, run D)
- F-046, F-052 – F-055: Rules in Settings → 1 Player: Classic (as the NES game), Modern (the new default: 7-bag piece order, SRS wall kicks, lock delay, 3 next pieces, Hold and ghost piece) or Custom (the six rules as switches, starting from the preset chosen before). High scores show which rules they were played with; older scores count as Classic. Cloudflare matches have a Classic / Modern match setting instead of Hold Piece (Modern by default); Firebase matches stay Classic.

### Changed (2026-11-20, run D)
- Hold Piece (1 Player) and Ghost piece (Display) are no longer separate settings; they are part of the rules.

### Changed (2026-11-20, run C)
- F-050: a Hold touch button when Hold is on: in Split in the pad's free top corner (outer side), in Row last in the row (the seven Row buttons may be drawn down to 36 px on narrow phones); also in the Settings preview. The Hold box can still be tapped.
- F-048, F-049: the Game effects and Interface animations settings are gone; effects and animations are always on, except when the system asks for reduced motion.
- F-051: clearer borders around dark buttons, cards and fields.
- F-047: animations where things appeared abruptly: the QR code, notices, the opponent joining the lobby, the room code tiles, the tiles of a typed code, touch-control options and preview in Settings, Start Match becoming available, the 2 Players result screen and the return to the lobby.

### Fixed (2026-11-20, run C)
- B-032: touch buttons answer in the empty space around them (gaps, the corners of the round rotate buttons, towards the screen edges); on a 390 px phone the reacting share of the control strip went from 35 % to 89 % (Split) and from 45 % to 90 % (Row).

### Changed (2026-11-19, run B)
- F-045: on the start screen the logo and the menu buttons are equally wide: narrower buttons on phones, a larger logo on tablets in portrait.
- F-044: Copy Invite Link has the outlined style of Copy Code and QR Code; orange is kept for Start Match and selected options.
- F-043: switching between Firebase and Cloudflare on the 2 Players screen cross-fades like other screen changes.

### Fixed (2026-11-19, run B)
- B-031: the invitation QR code's white box stays square (it could be taller than wide on iPad).

### Changed (2026-11-19, run A)
- B-029: a Cloudflare match counts down with large bricks under "First brick in": each second a new brick with the remaining seconds drops onto a pile, in the logo's colours and tilts, over the dimmed match screen.
- F-041: Split is the default touch layout and comes first in Settings; earlier saved Row choices move to Split once. On short landscape screens the Split buttons sit in the bottom corners beside the board; in a landscape match the pad sits above the rotate buttons.
- F-040: in the Row layout, a gap separates left/right from the other buttons (also in the Settings preview).
- F-042: the invitation QR code closes when the second player joins.
- B-026: tablets in portrait stack the logo, headline and menu buttons as on phones.
- B-027: the room buttons in the 2 Players lobby wrap centred, so the QR Code button no longer sits alone at the left.

### Fixed (2026-11-19, run A)
- B-028: when one player leaves a Cloudflare match, the other player's game stops (board frozen, music off) instead of running on behind the note.

### Added (2026-11-19)
- F-039: a QR Code button next to Copy Invite Link in the 2 Players lobby (Firebase and Cloudflare) shows the invite link as a QR code.
- T-012: network-kit 0.17.0 (quota protection, quieter notices on untouched pages); network-kit's default room caps are kept.
- T-011: network-kit's update workflow proposes new network-kit fix versions as a tested branch with an issue.
- F-038: reloading the page during a Cloudflare match continues the match instead of ending it.
- F-028: 2 Players can run on Cloudflare (network-kit rooms in the EU) next to Firebase: a *Server* switch on the 2 Players screen (Firebase first), six-character room codes, invite links and lobbies made on network-kit's admin page, *Rejoin Last Room*, Score Duel and Battle with results, rematch and pause on a lost connection. Received data is checked in the browser. The privacy text in Settings mentions the Cloudflare rooms.
- F-036: both 2 Players versions measure the connection the same way; the result screen shows a line and Settings → Connection compares the latest matches.

### Added (2026-11-18)
- F-034: Settings has Drop / Hard Drop / Both instead of the Hard Drop switch (default Both); the choice applies to touch buttons, swipe, keyboard and controller, and with one drop button the three buttons form one row centred beside the rotate buttons.
- F-035: new browser tab and home screen icon: the logo's B tile in orange, tilted as in the logo.
- F-033: a fullscreen button next to Settings on the main menu; the choice is remembered and restored at the first tap next time. The game can be added to the home screen and then opens as an app without browser bars.

### Fixed (2026-11-19)
- B-025: network-kit 0.15.1: with a game link in the browser, the check whether 2 Players is open and the admin page's notices work again (they were refused by the browser and read as open).

### Fixed (2026-11-18)
- F-037: danger music now ends as soon as the top six rows are empty again, as in NES Tetris, instead of staying until the stack is below the top nine rows.
- B-022: the home screen icon fills the phone's icon shape (maskable icons) instead of a small square in a white shape.
- B-023: tapped buttons no longer keep the hover outline on phones; hover effects only apply with a mouse.

### Changed (2026-11-18)
- B-020: the main menu logo fits narrow phones, so the menu can no longer be nudged sideways.
- B-021: the Score Duel reconnect test keeps dropping until Game over and explains what it saw if it fails.
- F-032: the logo on the phone game screen is a little smaller and centred vertically on the Pause button.
- B-019: more room (32 px) between the counterclockwise rotate button and the right arrow in the Split layout.
- F-030: text in the game can no longer be selected or copied, and phones show no text menu on long press; text fields stay editable (the admin page is unchanged).
- F-031: on phones the logo on the 1 Player game screen is larger and the touch controls fill the free space below the board; the board keeps its size. The *Button size* setting is removed.

### Added (2026-11-15)
- T-006: a *Privacy* section at the bottom of Settings says what is saved on the device and what Google Firebase, Cloudflare and GitHub Pages receive.

### Fixed (2026-11-15)
- B-018: pressing buttons and touch controls on phones no longer shows the browser's blue tap highlight.

### Changed (2026-11-15)
- T-007: review of text, names and assets found no "Tetris" name or logo in the game; the Retro level palettes are original. A change of the Modern piece colors was made and reverted at the owner's request (parked as F-027).

### Changed (repository, 2026-11-15)
- Adapted to the shared agent rules v1.7 (no change needed).
- Boomers planning moved to https://github.com/BadBagel47/boomers and the shared room server plan to https://github.com/BadBagel47/network-kit ; F-007 now covers moving 2 Players there later.

### Changed (repository, 2026-11-13)
- Adapted to the shared agent rules v1.6: the branch-archive workflow now uses the shared template, which never archives or deletes the default branch.

### Changed (repository, 2026-11-12)
- Adapted to the shared agent rules v1.3: Bricks project rules now live in `AGENTS.md`, `HANDOFF.md` holds current state and decisions, older handoff history moved to `PROGRESS.md`, eleven old branches archived as `archive/*` tags.

### Added (2026-11-12)
- F-025: the logo on the 1 Player game screen is centred and a little larger; the board and controls keep their positions.
- F-023: touch rotation both ways: *Rotate buttons* One/Two (Two by default: ↺ beside ↻), *Layout* Row/Split (two-thumb layout with round rotate buttons) and a live preview in Settings. In Swipe mode a tap on the left half rotates ↺, on the right half ↻.
- F-024: block colors *Retro* (NES style, formerly "Change by level"), *Tones* (new: every piece filled in shades of the level's colors) and *Modern* (fixed colors, formerly "Classic").
- F-022: game effects: cleared rows flash and shrink away, the blocks above fall into place, hard drops bump the board and level-ups pulse the Level box. Setting *Game effects* (Display), also on your own board in 2 Players.
- F-021: interface animations: screens cross-fade, segmented controls and High Scores tabs slide, switches spring, dialogs pop in, lists and menu buttons fade in. Setting *Interface animations* (Display).

Deployed to the Worker preview (`feature/operating-controls`, merge `89b856c`);
not yet on the public GitHub Pages site.

### Changed (run 5, 2026-11-12)
- F-015: new match result screen: outcome headline, two player cards, Battle comparison (survived, rows sent, cancelled), head-to-head record with the last four matches, top 3 and Rematch/Main Menu kept at the bottom.
- F-016: 1 Player game over with large final score, record badge, Level/Lines/Best and a top 5 with the new entry highlighted.
- F-019: High Scores shown as card rows; the player's own multiplayer entries are marked "(you)".
- F-017: pause dialog shows score, level and lines, has Music and Sound effects switches, Restart and Main menu.
- F-018: name entry centred under the logo with a character counter.
- F-020: consistent 1 px outlines on panels, chips, tab bars and secondary buttons; the room code is a chip in the match bar.
- B-009: top bars sit at the same edge on game and match screens; the match Back button has the standard size.

### Fixed (run 5, 2026-11-12)
- B-017: the start page no longer scrolls on phones (pages follow the visible screen height).
- B-016: pieces in the block color preview are centred; on phones the Score/Level/Lines row spans the full width again.
- B-011: top bars line up with the content on wide screens; phones use one edge on every screen.
- B-012: focus outlines only after Tab, never on headings or dialogs.
- B-014: Space can no longer restart from the game-over dialog.
- B-015: menu buttons have larger text; the best score is no longer on the 1 Player button.
- B-004: opponent board updates more often and more evenly (writes spaced from their start, early arrivals retried).
- B-005: focus outlines only appear after keyboard navigation.
- B-006: pressing Space right at game over no longer starts a new game.
- B-007: games without points are no longer saved as high scores.
- B-008: Next and Hold pieces are centred exactly.
- B-010: the admin page no longer shifts sideways when switching tabs.

### Changed (run 4)
- F-010: match screen: the Battle debug line is hidden (kept for screen readers and tests), the opponent's name appears once (score row), level and lines moved to the side column, larger own board.
- F-011: 2 Players start screen with *Host a game* and *Join a game* cards; the room code is typed into letter tiles; "Playing as" in the top bar.

### Changed (run 3)
- F-012: High Scores has tabs (1 Player / Score Duel / Battle); empty tabs offer a Play button; top three ranks are highlighted.
- F-013: Settings, High Scores and 2 Players share a top bar with a back icon and the page title (replaces the "Back to menu" pill).
- F-014: on the main menu, "Playing as" opens the name settings and the 1 Player button shows the best local score.
- T-004: repository adapted to the shared agent rules v1.0: `AGENTS.md` is now a reference, project rules moved to `HANDOFF.md` (renamed from `HANDOVER.md`), backlog uses High/Medium/Low and a Done table.

### Changed (run 2)
- F-002: lobby rebuilt per the sketch: room-code tiles with *Copy Invite Link* /
  *Copy Code*, player cards (Host/Guest, connection status), mode summary with a
  one-line rule explanation and compact rows (starting level, Hold, guest
  approval); the editor uses a segmented Score Duel / Battle choice.
- F-004: match screen per the sketch: leave button, mode and connection chips,
  room code, score row with the signed difference, own board with Battle
  incoming-garbage meter, side column with the opponent board, Next, Hold and
  an incoming badge; landscape uses a right-hand column. 1 Player: icon pause
  button and two-digit level.

### Added (run 2)
- F-005: multiplayer sounds: countdown tick/go, garbage sent/incoming/rise,
  victory and defeat.

### Documentation
- Phase 4 deployment plan for bricks.trythis.one merged from a parallel session
  (`docs/DEPLOYMENT.md`); owner steps tracked as T-003.

### Added (music)
- F-009: shared owner music test player (`docs/music/player.html`, built by
  `npm run music:player`) in the game's style: the current game theme plays
  through the game's own voices next to the proposals Night Shift, Stackline,
  Troika and the previous music, with timeline, danger, level, volume, BPM and
  ranking. Music proposals from `main` merged into this branch.

### Changed (audio internals)
- Web Audio voices moved from `BricksAudio` into `src/audio/web-voices.ts`
  (`VoicePool`) so the game and the test player sound identical; music notes
  carry a channel tag for visualization. No audible change.

### Deployment
- Public release on https://bricks.trythis.one from `main` (T-002, T-003):
  visual refresh, runs 1–2, B-002, B-003, F-009 and operating controls. Agents
  now publish by pushing to `main`.

### Fixed
- B-003: the opponent board updates about five times per second instead of
  twice, so it lags less and moves more evenly (client and rules: 200 ms).
- B-002: in Score Duel both devices now start gravity from the shared match
  start, so the first pieces fall together.
- B-001: Revoke is offered only for active, unexpired invitations.

### Added
- Generated soundtrack: original 16-bar four-channel theme with danger tempo and
  hysteresis; 22 named sound effects (`docs/AUDIO.md`).
- Personal Settings: *Block colors* (Change by level / Classic) and *Ghost piece*
  (off by default).
- Tappable Hold box for touch play.
- Documentation: `docs/BACKLOG.md`, `CHANGELOG.md`, `docs/adr/`, `CLAUDE.md`.

### Changed
- F-001: admin page rebuilt per the sketch: *Public access* / *Private invitations*
  tabs, segmented On / Off / Timer per mode with status badges, invitation rows
  with Active / Expired / Revoked badges and a Play/Refresh/Sign out bar.
- F-003: Settings rebuilt per the sketch: sections Personal, Display, 1 Player,
  Audio, Keyboard, Controller; segmented Touch controls (Buttons / Swipe) and
  Block colors, live color preview, Starting Level stepper, grouped rows.
  Heading is now "Settings".
- New visual design (spec section 5.0): navy theme, tile logo, five-button touch
  row, restyled menus, settings, lobby, match, results and admin page.
- Level palettes now use two colors per level in an NES-inspired style.

## Before this changelog

Phases 1–3 (single player, settings, audio v1, highscores, multiplayer with
Score Duel/Battle, results, rematch and recovery) and the operating controls are
recorded in `PROGRESS.md` and the Git history.
