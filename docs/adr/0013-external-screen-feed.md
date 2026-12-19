# 13. An external-screen feed, with the device-specific part outside Bricks

- Status: Proposed (2026-12-19, F-083; plan in [docs/plans/F-083-external-screen.md](../plans/F-083-external-screen.md)).

## Context

The owner wants Prylen, a small gadget, to show Bricks games, but Bricks must stay publishable for
everyone, possibly as open source, without Prylen, and the support must be easy to remove.

## Decision (proposed)

- Bricks gains only a generic external-screen feed: a documented state summary (format v1) sent with a
  pairing token to an address set at build time. Without the address the feature is not built in.
- The receiver, pairing on the device and the screens live in the device's own repository (Prylen).
- Bricks sends from the player's own device; network-kit and the room server are unchanged.
- The receiver pushes to the device over a hibernating WebSocket instead of being polled.

## Consequences

- Removal from Bricks is one folder, two hook lines, one build variable and one privacy line.
- Another screen can use the same feed without changes in Bricks.
- A paired phone sends a few small requests a second during a game to the receiver's Worker; this counts
  towards the shared free Cloudflare allowance and is to be measured in the Prylen run.
