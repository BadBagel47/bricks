# F-083: an external screen for Bricks (Prylen first)

Status: plan, 2026-12-19 (owner: "Kör prylen rek"). No code yet. Decision draft: [ADR 0013](../adr/0013-external-screen-feed.md).

## Goal

A small screen next to the player shows the game: in 1 Player the Hold piece, the next three pieces and
the score (Prylen option A); in a 2 Players match a scoreboard with names, scores and how high each stack
is, then the result (Prylen option C). The first such screen is Prylen (the owner's Waveshare
ESP32-C6, 240 × 240, repo `BadBagel47/prylen`).

## Boundary (owner, 2026-12-19)

- Bricks stays publishable for everyone, also as open source, without Prylen.
- Bricks gets only a **generic, documented external-screen feed**: it sends a small state summary to an
  address set at build time, with a pairing token. It never names Prylen. With no address set at
  build time, the feature is not in the bundle at all (no setting, no network calls, unchanged privacy text).
- Everything Prylen-specific lives in the Prylen repo: the receiver in Prylen's Worker, pairing on the
  device, and the screens. No Prylen code ever enters Bricks' history.
- Removing the feature from Bricks: delete `src/screen-feed/`, the one hook line in each game screen, the
  build variable, and the privacy line. Nothing else in Bricks depends on it.

## How data flows

1. **Pairing.** Prylen shows a QR code (it already draws QR codes for Wi-Fi setup). The QR opens
   `https://bricks.trythis.one/#screen=<token>` on the phone. The token is long and random (made and kept
   by Prylen, registered with its Worker using its device key). Bricks stores the token on this device and
   shows a "Screen connected" line with Remove in Settings, only once paired. No code to type.
2. **Bricks → receiver.** While a game runs, Bricks `POST`s the summary (below) to
   `<build-time address>/feed/<token>`: on change, at most four times a second, plus one every 30 s
   while nothing changes, and a last one when the game ends or is left. Failures are ignored (1 Player
   keeps working offline). CORS: the receiver allows `https://bricks.trythis.one`.
3. **Receiver → Prylen.** Prylen's Worker keeps the newest summary per token in a Durable Object and
   pushes it to Prylen over one WebSocket that Prylen keeps open (hibernating, so an idle connection costs
   almost nothing). Prylen switches to its Bricks screen when a summary with an active game arrives and back
   to its usual screen a while after the game ends.

Why not let Prylen join the network-kit room: that needs network-kit's whole protocol in C on a chip with
512 KB of RAM, a viewer seat per Prylen, and every board update of both players (up to 20 messages a
second); the summary is about 200 bytes a few times a second, and also covers 1 Player, which has no room.

Why not polling: one request a second all day is about 86,000 requests, most of the account's free daily
Worker allowance, which all projects share.

## The summary (format v1)

```json
{ "v": 1, "at": 1797000000000, "kind": "solo", "status": "playing",
  "score": 12480, "level": 4, "lines": 37, "next": ["T", "S", "O"], "hold": "I" }

{ "v": 1, "at": 1797000000000, "kind": "match", "mode": "battle", "status": "playing",
  "players": [ { "name": "Anna", "score": 12480, "height": 7, "out": false, "me": true },
               { "name": "Kim",  "score": 9860,  "height": 14, "out": false, "me": false } ],
  "winner": null }
```

- `status`: `countdown`, `playing`, `paused`, `over` or `left`. `height`: the stack's height in rows (0–20).
  `winner`: the index of the winner once the match is settled, `-1` for a draw.
- The paired player's own device sends the match summary (its own board and the opponent's board it
  already receives); the room server and network-kit are not changed.
- Names are already shown to the other player and viewers; nothing else personal is sent.

## Work in Bricks (run 1, about one run)

- `src/screen-feed/`: the summary builders (pure, unit tested), the sender (throttle, heartbeat, last
  message), pairing from `#screen=…`, storage of the token, and a `useScreenFeed(summary)` hook.
- One hook line in the 1 Player screen and one in the match; `main.tsx` keeps `#screen=` in the address
  until it is read.
- Settings: "Screen connected · Remove" only once paired; privacy text gains one line, only in builds
  with the feature.
- Build variable `VITE_SCREEN_FEED_URL` (a repository variable for the Pages build); empty means the
  whole folder is left out (`if (import.meta.env.VITE_SCREEN_FEED_URL)` around a dynamic import).
- Tests: unit tests for the format; a browser test with a stub receiver (pairing link, summaries sent,
  the last one on leaving); a check that a build without the variable contains none of it.
- ADR 0013 accepted; docs.

## Work in Prylen (run 2, in the Prylen session, sent when run 1 is done)

- Worker: a Durable Object per token (newest summary, WebSocket to the device); `POST /feed/:token`
  with CORS for Bricks' origin and a size and rate limit; the device registers and connects with its
  device key; check the free-plan limits for Durable Objects and WebSocket messages before building.
- Firmware: a Bricks screen (LVGL) with the two layouts and the result; the pairing QR in the menu;
  a WebSocket client (`esp_websocket_client`), reconnecting quietly; within the memory budget in
  `docs/HARDWARE.md`.
- Tested against Bricks run 1 on the real device.

## Open questions for the owner

- Q1 Pairing with a QR code on Prylen (rec; no code to type, the token stays long) or a short code typed
  in Bricks Settings.
- Q2 Prylen switches to its Bricks screen by itself when a game starts and back afterwards (rec), or only
  when chosen in its menu.
- Q3 The feature is switched on for the owner's site bricks.trythis.one (rec), so only paired phones use it.
