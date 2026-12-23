# Agent instructions

Follow the shared agent rules at
https://raw.githubusercontent.com/BadBagel47/agent-rules/main/AGENTS.md
(repo `BadBagel47/agent-rules`; fetch it via GitHub if the link cannot be read).
Read them at the start of every session.

- Current state, decisions and next steps: [HANDOFF.md](HANDOFF.md).
- Backlog (features, bugs, tasks, proposed runs): [docs/BACKLOG.md](docs/BACKLOG.md).
- Product requirements: [BRICKS_SPEC.md](BRICKS_SPEC.md).

## Project rules (Bricks)

These add to the shared agent rules. Owner decisions behind them are recorded under *Decisions* in `HANDOFF.md`.

### Product
- [BRICKS_SPEC.md](BRICKS_SPEC.md) is the product source of truth (section 5.0 is the approved visual design).
- Bricks is a hobby game for casual play with friends. Prioritize staying within the free Cloudflare and GitHub plans and simple operation; advanced anti-cheat or server-authoritative competition is not a priority. Keep normal identity and database authorization protections. No paid service or billing upgrade without owner approval.
- Every new or changed interface element follows Bricks' design (spec section 5.0 and the current look: colours, tiles, borders, buttons) and its animations (interface animations, honouring the system's reduced-motion choice). Ask the owner when it is unclear how something should look or move (owner, 2026-11-20).
- Keep interface copy direct and functional. Keep the headline "Make room for one more" (no full stop since 2026-11-22, owner); no decorative subheadings, slogans, menu descriptions or footers. Necessary instructions, validation and availability status stay.
- Operating controls apply only to 2 Players (networked play); 1 Player is always available and cannot be closed (owner, 2026-11-25). Admitted games finish after closure; new starts and rematches are denied.
  - 2 Players runs on network-kit (Cloudflare) and is controlled on network-kit's admin page, game `bricks`, mode `duo`: On / No new players / Timer; game links let their holders play while the game takes no new players; admin lobbies (host and guest link); never after an emergency stop. Firebase and Bricks' own admin page were retired on 2026-11-27 (T-009, ADR 0011).
- Music: new music keeps a stable BPM and expresses danger through intensity, not tempo. Exception: *Bricks Theme* keeps its danger tempo rise (132 → 172 BPM). Music proposals and the player live in `BadBagel47/trythis-music`; `docs/music/` holds the earlier copies.

### Code
- Keep gameplay rules independent from React, rendering, input, audio, persistence and multiplayer. Prefer small, testable modules; avoid unnecessary dependencies or rewrites.
- Work in the existing checkout; do not create a worktree. Only one agent works in the repository at a time.

### Workstreams and publishing
- Music is made in the private repo `BadBagel47/trythis-music` (owner, 2026-12-23), which also has the player for listening. An approved song arrives as an item in `docs/BACKLOG.md`; the agent working in Bricks integrates it into `src/audio/` and the docs. Leave `src/audio/music.ts` and music behavior alone otherwise, unless the owner asks.
- Publishing: push to `main` after every run (CI deploys https://bricks.trythis.one; temporary breakage is acceptable because the owner is the only tester). The Cloudflare room Worker (`server/rooms/`, `vendor/network-kit/`, `wrangler.rooms.jsonc`) deploys itself from `main` (`.github/workflows/rooms.yml`); network-kit updates are taken in as a new vendored copy of a tagged version, never by editing the copy; `.github/workflows/update-network-kit.yml` proposes fix versions on a `network-kit/vX.Y.Z` branch with an issue.

### network-kit feedback
- When work in Bricks shows something network-kit could do better, tell the owner in the chat and ask whether to send it to the network-kit session; also record it in `docs/BACKLOG.md` as a `T-` item ("network-kit feedback") so it is not lost if the owner does not answer. Send only after the owner says yes (owner, 2026-11-19).

### Documentation
- At the end of every run, update the backlog status, the *Unreleased* section of `CHANGELOG.md`, `PROGRESS.md` and the current state in `HANDOFF.md`; add an ADR in `docs/adr/` for any significant new decision.
- IDs are `F-` (feature), `B-` (bug) and `T-` (operational or owner task), see `docs/BACKLOG.md`.
