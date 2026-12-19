# 13. An external-screen feed, with the device-specific part outside Bricks

- Status: Accepted (2026-12-19, owner: "Kör 1 rek"; F-083; plan in [docs/plans/F-083-external-screen.md](../plans/F-083-external-screen.md)).

## Context

The owner wants Prylen, a small gadget, to show Bricks games, but Bricks must stay publishable for
everyone, possibly as open source, without Prylen, and the support must be easy to remove.

## Decision

- Bricks gains only a generic external-screen feed: a documented state summary (format v1) sent with a
  pairing token to an address set at build time. Without the address the feature is not built in.
- The receiver, pairing on the device and the screens live in the device's own repository (Prylen).
- Bricks sends from the player's own device; network-kit and the room server are unchanged.
- The receiver pushes to the device over a hibernating WebSocket instead of being polled.

## Consequences

- Removal from Bricks is one folder, its five uses (start-up, 1 Player, the match, Settings, privacy text), one build constant and one repository variable; the list is in the plan.
- Another screen can use the same feed without changes in Bricks.
- A paired phone sends a few small requests a second during a game to the receiver's Worker; this counts
  towards the shared free Cloudflare allowance and is to be measured in the Prylen run.
