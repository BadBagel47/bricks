# Deployment

Bricks is published at **https://bricks.trythis.one** with GitHub Pages and a custom domain
(owner decision 2026-11-10). 2 Players runs through Bricks' Cloudflare room Worker `bricks` at https://bricks-rooms.trythis.one
(network-kit, EU rooms; ADR 0008; the address is routed by trythis-infra, T-016). Since 2026-12-03
bricks.trythis.one and the room address go through Cloudflare with trythis-infra's Sweden-only
block (trythis-infra F-013); GitHub Pages may warn that the DNS does not point at GitHub, which is
expected — leave the custom domain in the Pages settings as it is. Firebase and Bricks' own
admin Worker were retired on 2026-11-27 (T-009, ADR 0011); the last version with them is the tag
`archive/restore-before-t009`.

## How it is served

- `.github/workflows/pages.yml` runs on pushes to `main`: the `build` job lints, runs the unit
  tests and builds `dist/`; the `browser` job builds and runs the browser tests beside it; the
  `deploy` job publishes `dist/` once both have passed (T-015). The `net-e2e` job (two browsers
  against a local room Worker) runs alongside and does not hold back the deploy.
- The build uses relative asset URLs (`base: './'` in `vite.config.ts`) and writes `sw.js`
  (F-075, ADR 0010): the game stores itself for offline play; a new version takes over as soon
  as it has been downloaded and the player is on a screen without a game (B-048).
- The room Worker deploys itself from `main` when `server/rooms/`, `vendor/network-kit/` or
  `wrangler.rooms.jsonc` change (`.github/workflows/rooms.yml`, secret `CLOUDFLARE_API_TOKEN`). It has
  no workers.dev or preview address; the check after a deploy reads /rooms at
  https://bricks-rooms.trythis.one with the secret `TRYTHIS_COUNTRY_BYPASS` (header
  `x-trythis-country-bypass`) to pass the Sweden block. Addresses are set only from trythis-infra.
- The custom domain is configured in the repository's Pages settings (a `CNAME` file in the
  artifact is ignored when deploying with Actions).

## Operating controls

2 Players is opened and closed on network-kit's admin page (game `bricks`, mode `duo`):
On / No new players / Timer, game links and admin lobbies. 1 Player cannot be closed.

## Going back to the Firebase version

`git push origin archive/restore-before-t009:refs/heads/<branch>` restores the branch. Building it
needs the Firebase project and the `VITE_FIREBASE_*` repository variables, which are removed when
the owner deletes the Firebase project.
