// F-028: Bricks 2 Players on network-kit, end to end: the room Worker in local workerd
// (wrangler dev), a build that talks to it, and two real browser sessions.
import assert from 'node:assert/strict'
import { existsSync, rmSync } from 'node:fs'
import { spawn, spawnSync } from 'node:child_process'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { planInputs } from './fixtures/plan-inputs.ts'

const ROOMS = 'http://127.0.0.1:8790'
const PAGE = 'http://127.0.0.1:4173/'
const OUT = 'dist-net-test'
const children = []
let browser

async function waitFor(url, label, child, headers = {}) {
  const deadline = Date.now() + 90000
  while (true) {
    try { if ((await fetch(url, { headers })).ok) return } catch { /* not up yet */ }
    assert.equal(child.exitCode, null, `${label} stopped`)
    assert.ok(Date.now() < deadline, `${label} did not start`)
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

before(async () => {
  const build = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', OUT, '--emptyOutDir'], { env: { ...process.env, VITE_ROOMS_ORIGIN: ROOMS }, encoding: 'utf8' })
  assert.equal(build.status, 0, build.stderr)
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', XDG_CONFIG_HOME: `${process.cwd()}/.wrangler-test-config` }
  for (const key of ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy', 'ALL_PROXY', 'all_proxy']) delete env[key]
  const rooms = spawn(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'dev', '--config', 'wrangler.rooms.jsonc', '--var', 'ROOM_JURISDICTION:', '--port', '8790', '--ip', '127.0.0.1'], { env, stdio: 'pipe' })
  const preview = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', OUT, '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'pipe' })
  children.push(rooms, preview)
  await waitFor(`${ROOMS}/rooms`, 'Room server', rooms, { Origin: 'http://127.0.0.1:4173' })
  await waitFor(PAGE, 'Preview', preview)
  const executablePath = process.env.BRICKS_CHROMIUM_EXECUTABLE || ['/usr/bin/chromium', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(existsSync)
  browser = await chromium.launch({ ...(executablePath && !executablePath.endsWith('pw-browsers/chromium') ? { executablePath } : {}), args: ['--no-sandbox'] })
}, { timeout: 180000 })

after(async () => {
  await browser?.close()
  for (const child of children) child.kill('SIGTERM')
  rmSync(OUT, { recursive: true, force: true })
})

async function player(name) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 900 } })
  await context.addInitScript(([n]) => {
    localStorage.setItem('bricks.username', n)
    localStorage.setItem('bricks.personal.v1', JSON.stringify({ musicEnabled: false, effectsEnabled: false }))
  }, [name])
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  return { context, page, errors }
}

/** F-082: a viewer on a big screen, opened from a watch link without a player name. */
async function viewer(code) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${PAGE}#watch=${code}`)
  return { context, page, errors }
}
const filledIn = (page, name) => page.getByRole('region', { name: `${name}'s game` }).locator('.board-cell.filled').count()

async function lobby() {
  const host = await player('Host One'), guest = await player('Guest Two')
  await host.page.goto(PAGE)
  await host.page.getByRole('button', { name: '2 Players', exact: true }).click()
  await host.page.getByRole('button', { name: 'Host Game', exact: true }).click()
  const heading = host.page.locator('h1[aria-label^="Room "]')
  await heading.waitFor({ timeout: 20000 })
  const code = (await heading.getAttribute('aria-label')).slice(5)
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/, 'six-character room codes')
  await guest.page.goto(`${PAGE}#room=${code}`)
  await guest.page.locator('h1[aria-label^="Room "]').waitFor({ timeout: 20000 })
  return { host, guest, code }
}

/** F-073: both press Ready, then the host starts. */
async function ready(page) {
  const button = page.getByRole('button', { name: 'Ready', exact: true })
  await button.waitFor({ timeout: 20000 })
  if (await button.getAttribute('aria-pressed') !== 'true') await button.click()
}

async function startMatch(host, guest) {
  await ready(guest.page); await ready(host.page)
  const start = host.page.getByRole('button', { name: 'Start Match', exact: true })
  for (let i = 0; i < 100 && await start.isDisabled(); i++) await host.page.waitForTimeout(100)
  await start.click()
  await host.page.getByRole('status', { name: /^First brick in/ }).waitFor({ timeout: 10000 })
  // B-030: the countdown reads Connected (not Synchronizing…), and on phones the match bar fits.
  assert.equal(await host.page.locator('.match-chip[class*=link-]').textContent(), 'Connected')
  for (const viewport of [{ width: 320, height: 667 }, { width: 375, height: 667 }, { width: 390, height: 844 }]) {
    await host.page.setViewportSize(viewport)
    const bar = await host.page.evaluate(() => {
      const screen = document.querySelector('.multiplayer-game'), room = document.querySelector('.match-room').getBoundingClientRect()
      return { overflow: screen.scrollWidth - screen.clientWidth, roomRight: room.right, width: innerWidth }
    })
    assert.ok(bar.overflow <= 0 && bar.roomRight <= bar.width - 14 + 0.5, `match bar fits: ${JSON.stringify({ viewport, bar })}`)
  }
  await host.page.setViewportSize({ width: 1100, height: 900 })
  await host.page.getByRole('status', { name: /^First brick in/ }).waitFor({ state: 'detached', timeout: 10000 })
  await host.page.waitForTimeout(600)
}

// The last player to finish goes straight to the result screen, often before "Game over"
// can be seen (B-021, B-024), so either counts as finished.
async function topOut(page) {
  const finished = async () => await page.getByText('Game over', { exact: true }).first().isVisible() || await page.getByRole('button', { name: 'Rematch', exact: true }).isVisible()
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Space')
    if (await finished()) return
  }
  const state = await page.evaluate(() => ({ status: [...document.querySelectorAll('.multiplayer-game [role=status], .multiplayer-game .match-note')].map(e => e.textContent), focus: document.activeElement?.tagName, text: document.body.innerText.slice(0, 300) }))
  assert.fail(`Game over never came: ${JSON.stringify(state)}`)
}

test('Score Duel through a network-kit room: invite link, countdown, play, shared result, measurement, rematch', async () => {
  const { host, guest, code } = await lobby()
  // F-084: Battle is the default, so this test chooses Score Duel.
  assert.equal(await host.page.getByRole('radio', { name: /^Battle/ }).getAttribute('aria-checked'), 'true', 'Battle by default')
  await host.page.getByRole('radio', { name: /^Score Duel/ }).click()
  await startMatch(host, guest)
  await topOut(host.page); await topOut(guest.page)
  for (const p of [host.page, guest.page]) await p.getByRole('button', { name: 'Rematch', exact: true }).waitFor({ timeout: 20000 })
  const saved = await host.page.evaluate(() => JSON.parse(localStorage.getItem('bricks.multiplayer-results.v1')).matches)
  const theirs = await guest.page.evaluate(() => JSON.parse(localStorage.getItem('bricks.multiplayer-results.v1')).matches)
  assert.equal(saved.length, 1)
  assert.deepEqual(saved, theirs, 'both devices store the same match')
  assert.match(await host.page.locator('.connection-line').textContent(), /Connection \(Cloudflare\): delay \d+ ms/)
  await host.page.getByRole('button', { name: 'Rematch', exact: true }).click()
  await guest.page.getByRole('button', { name: 'Rematch', exact: true }).click()
  // F-073: back in the lobby both are not ready again; the lobby shows the record.
  await host.page.getByRole('button', { name: 'Ready', exact: true, pressed: false }).waitFor({ timeout: 20000 })
  await host.page.getByRole('region', { name: 'Head to head' }).waitFor({ timeout: 20000 })
  assert.match(await host.page.getByRole('region', { name: 'Head to head' }).textContent(), /Host One [01] – [01] Guest Two/)
  await ready(host.page)
  const start = host.page.getByRole('button', { name: 'Start Match', exact: true })
  await host.page.waitForTimeout(500)
  assert.equal(await start.isDisabled(), true, 'the host cannot start before the guest is ready')
  // A settings change clears the guest's Ready.
  await ready(guest.page)
  for (let i = 0; i < 100 && await start.isDisabled(); i++) await host.page.waitForTimeout(100)
  assert.equal(await start.isDisabled(), false, 'a rematch can start once both are ready')
  await host.page.getByRole('radio', { name: /^Battle/ }).click()
  await guest.page.getByRole('button', { name: 'Ready', exact: true, pressed: false }).waitFor({ timeout: 10000 })
  for (let i = 0; i < 50 && !await start.isDisabled(); i++) await host.page.waitForTimeout(100)
  assert.equal(await start.isDisabled(), true, 'a settings change needs the guest to be ready again')
  // F-080 Q2: back in the lobby leaves the room, like Leave Lobby.
  await guest.page.goBack()
  await guest.page.getByRole('button', { name: 'Host Game', exact: true }).waitFor({ timeout: 10000 })
  assert.equal(guest.page.url().startsWith('http://127.0.0.1:4173/'), true, 'the guest is still in the game')
  await guest.page.getByRole('button', { name: 'Rejoin Last Room', exact: true }).click({ timeout: 10000 })
  await guest.page.locator(`h1[aria-label="Room ${code}"]`).waitFor({ timeout: 20000 })
  // T-009 Q1: the host hands the host role to the guest.
  await host.page.getByRole('button', { name: 'Transfer Host', exact: true }).click()
  await guest.page.getByRole('button', { name: 'Transfer Host', exact: true }).waitFor({ timeout: 10000 })
  await host.page.getByRole('button', { name: 'Transfer Host', exact: true }).waitFor({ state: 'detached', timeout: 10000 })
  assert.match(await guest.page.getByRole('region', { name: 'Players' }).textContent(), /Guest Two \(you\)Host/, 'the guest is now the host')
  assert.deepEqual([...host.errors, ...guest.errors], [])
  await host.context.close(); await guest.context.close()
}, { timeout: 120000 })

test('Battle settles by survival and ends when the first player is out; a lost connection pauses both games; leaving ends the match without a result; a viewer watches', async () => {
  const { host, guest, code } = await lobby()
  await host.page.getByRole('radio', { name: /^Battle/ }).click()
  // F-082: a viewer joins from the watch link and sees the lobby; the players see one watching.
  const watch = await viewer(code)
  await watch.page.getByRole('heading', { name: 'Next match: Battle' }).waitFor({ timeout: 20000 })
  assert.match(await watch.page.getByRole('group', { name: 'Players' }).textContent(), /Host One.*Guest Two/)
  await host.page.getByRole('status').filter({ hasText: '1 watching' }).waitFor({ timeout: 10000 })
  assert.equal(await watch.page.locator('.watch-qr svg').count(), 1, 'a QR code to watch on a phone')
  await startMatch(host, guest)
  await watch.page.getByRole('region', { name: "Host One's game" }).waitFor({ timeout: 10000 })
  await watch.page.getByRole('region', { name: "Guest Two's game" }).waitFor({ timeout: 10000 })
  await guest.context.setOffline(true)
  await host.page.getByText('Match paused. Waiting for reconnection…').waitFor({ timeout: 20000 })
  await watch.page.locator('.watch-bar').getByText('Paused', { exact: true }).waitFor({ timeout: 10000 })
  await guest.context.setOffline(false)
  await host.page.getByText('Match paused. Waiting for reconnection…').waitFor({ state: 'hidden', timeout: 40000 })
  // B-065: the host tops out; the guest's game stops at once and the guest wins without topping out.
  await guest.page.keyboard.press('Space'); await guest.page.keyboard.press('Space')
  await topOut(host.page)
  await host.page.getByRole('heading', { name: 'You lose', exact: true }).waitFor({ timeout: 20000 })
  await guest.page.getByRole('heading', { name: 'You win', exact: true }).waitFor({ timeout: 20000 })
  await watch.page.getByRole('heading', { name: 'Guest Two wins', exact: true }).waitFor({ timeout: 20000 })
  // B-056: the win count of the matches watched, the deciding numbers, and Winner only on the winner's board.
  assert.equal(await watch.page.getByLabel('Matches watched: Host One 0, Guest Two 1').count(), 1)
  assert.match(await watch.page.locator('.watch-decided').textContent(), /^Survived \d:\d\d\.\d – \d:\d\d\.\d$/)
  assert.equal(await watch.page.getByRole('region', { name: "Guest Two's game" }).getByText('Winner', { exact: true }).count(), 1)
  assert.equal(await watch.page.getByRole('region', { name: "Host One's game" }).getByText('Game over', { exact: true }).count(), 1)
  assert.ok(await filledIn(watch.page, 'Guest Two') > 0, "the viewer sees the guest's board")
  assert.deepEqual(watch.errors, [])
  await watch.context.close()
  assert.match(await host.page.locator('.connection-line').textContent(), /1 reconnect/)
  await host.page.getByRole('button', { name: 'Rematch', exact: true }).click()
  await guest.page.getByRole('button', { name: 'Rematch', exact: true }).click()
  await startMatch(host, guest)
  await guest.page.keyboard.press('Escape')
  await guest.page.getByRole('button', { name: 'Return to Lobby', exact: true }).last().click()
  await host.page.getByText('Your opponent left the match. No result is recorded.').waitFor({ timeout: 15000 })
  // B-028: the game that is left behind stops; the board no longer changes.
  const board = () => host.page.getByLabel('Your game', { exact: true }).locator('.playfield').innerHTML()
  const stopped = await board()
  await host.page.waitForTimeout(2500)
  assert.equal(await board(), stopped, 'the abandoned game is frozen')
  assert.deepEqual([...host.errors, ...guest.errors], [])
  await host.context.close(); await guest.context.close()
}, { timeout: 150000 })

test('F-100: Race through a room: the host picks 20 lines, the guest sees it, and topping out first loses', async () => {
  const { host, guest } = await lobby()
  await host.page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Race' }).click()
  await host.page.getByRole('radio', { name: '20 lines', exact: true }).click()
  await guest.page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Race', checked: true }).waitFor({ timeout: 10000 })
  await guest.page.locator('.match-rows').getByText('20', { exact: true }).waitFor({ timeout: 10000 })
  await startMatch(host, guest)
  await guest.page.getByLabel('Host One: 20 lines left', { exact: true }).waitFor({ timeout: 10000 })
  await guest.page.keyboard.press('Space')
  await topOut(host.page)
  await host.page.getByRole('heading', { name: 'You lose', exact: true }).waitFor({ timeout: 20000 })
  await guest.page.getByRole('heading', { name: 'You win', exact: true }).waitFor({ timeout: 20000 })
  await guest.page.getByText('Host One topped out', { exact: true }).waitFor()
  assert.equal(await guest.page.locator('.result-bar .match-chip').first().textContent(), 'Race')
  // The result is saved with the line target.
  const saved = await guest.page.evaluate(() => JSON.parse(localStorage.getItem('bricks.multiplayer-results.v1')).matches.at(-1))
  assert.equal(saved.mode, 'race'); assert.equal(saved.goal, 20)
  assert.deepEqual([...host.errors, ...guest.errors], [])
  await host.context.close(); await guest.context.close()
}, { timeout: 120000 })

// T-014: garbage rows really travel through the room. The host plays a planned two-line clear
// (Classic rules, so the planner and the game agree), the guest sees the rows waiting and gets
// them at its next lock: grey rows with one hole each.
test('T-014: Battle garbage rows reach the other player and rise at their next lock', async () => {
  const { host, guest } = await lobby()
  await host.page.getByRole('radio', { name: /^Battle/ }).click()
  await host.page.getByRole('radio', { name: 'Classic', exact: true }).click()
  // The room picks the piece seed; the simple planner finds a two-line clear for most seeds (about
  // 7 in 8), so a round without one is played out and a rematch brings a new seed.
  let plan = null, previousSeed = null
  for (let round = 0; round < 6 && !plan; round++) {
    if (round > 0) {
      // B-065: the guest's game ends with the host's, so only the host plays out (extra Space presses on the
      // guest's result screen could choose Rematch early and then toggle Ready in the lobby).
      await topOut(host.page)
      for (const p of [host.page, guest.page]) await p.getByRole('button', { name: 'Rematch', exact: true }).waitFor({ timeout: 20000 })
      await host.page.getByRole('button', { name: 'Rematch', exact: true }).click()
      await guest.page.getByRole('button', { name: 'Rematch', exact: true }).click()
    }
    await startMatch(host, guest)
    let seed = null
    for (let i = 0; i < 40 && (seed === null || seed === previousSeed); i++) {
      seed = await host.page.evaluate(() => JSON.parse(sessionStorage.getItem('bricks.net-match.v1') ?? 'null')?.seed ?? null)
      if (seed === null || seed === previousSeed) await host.page.waitForTimeout(100)
    }
    assert.ok(Number.isInteger(seed) && seed !== previousSeed, 'the host keeps its match (and seed) in the tab')
    previousSeed = seed
    const candidate = planInputs(seed, 0, 2)
    if (candidate.lines >= 2) plan = candidate
  }
  assert.ok(plan, 'a two-line clear could be planned in one of the rounds')
  const keyFor = { rotateClockwise: 'KeyX', moveLeft: 'ArrowLeft', moveRight: 'ArrowRight', hardDrop: 'Space' }
  for (const action of plan.actions) await host.page.keyboard.press(keyFor[action])
  const rows = [0, 0, 1, 2, 4][Math.min(plan.lines, 4)]
  const attacks = guest.page.getByLabel('Battle attacks', { exact: true })
  await attacks.filter({ hasText: `Pending: ${rows}` }).waitFor({ timeout: 15000 })
  const grey = () => guest.page.getByLabel('Your game', { exact: true }).locator('.board-cell.filled').evaluateAll(nodes => nodes.filter(node => node.style.getPropertyValue('--cell-color').toLowerCase() === '#4a5170').length)
  assert.equal(await grey(), 0, 'nothing rises before the guest locks a piece')
  await guest.page.keyboard.press('Space')
  await attacks.filter({ hasText: `Applied: ${rows}` }).waitFor({ timeout: 10000 })
  assert.equal(await grey(), rows * 9, 'each garbage row is full except one hole')
  assert.deepEqual([...host.errors, ...guest.errors], [])
  await host.context.close(); await guest.context.close()
}, { timeout: 300000 })

test('F-038: a page reload during a match continues the same game and the match still settles', async () => {
  const { host, guest, code } = await lobby()
  await host.page.getByRole('radio', { name: /^Score Duel/ }).click()
  await startMatch(host, guest)
  // A few moves so the guest's board is not empty, then a reload.
  for (let i = 0; i < 3; i++) await guest.page.keyboard.press('Space')
  await guest.page.waitForTimeout(800)
  // F-082: a viewer who arrives during the match (with the room code and Watch Game) sees both boards, the guest's too.
  const watch = await player('Third Person')
  await watch.page.goto(PAGE)
  await watch.page.getByRole('button', { name: '2 Players', exact: true }).click()
  await watch.page.locator('#join-room-code').fill(code)
  await watch.page.getByRole('button', { name: 'Watch Game', exact: true }).click()
  await watch.page.getByRole('region', { name: "Guest Two's game" }).waitFor({ timeout: 20000 })
  assert.match(watch.page.url(), new RegExp(`#watch=${code}$`))
  for (let i = 0; i < 100 && await filledIn(watch.page, 'Guest Two') < 12; i++) await watch.page.waitForTimeout(100)
  assert.ok(await filledIn(watch.page, 'Guest Two') >= 12, "a late viewer sees the guest's locked pieces")
  assert.deepEqual(watch.errors, [])
  await watch.context.close()
  const before = await guest.page.getByLabel('Your game', { exact: true }).locator('.playfield').innerHTML()
  await guest.page.reload()
  await guest.page.getByLabel('Your game', { exact: true }).waitFor({ timeout: 20000 })
  const after = await guest.page.getByLabel('Your game', { exact: true }).locator('.playfield').innerHTML()
  const filled = html => (html.match(/board-cell filled/g) ?? []).length
  assert.ok(filled(after) >= filled(before) - 4, 'the locked pieces are still on the board after the reload')
  await topOut(host.page); await topOut(guest.page)
  for (const p of [host.page, guest.page]) await p.getByRole('button', { name: 'Rematch', exact: true }).waitFor({ timeout: 20000 })
  const saved = await host.page.evaluate(() => JSON.parse(localStorage.getItem('bricks.multiplayer-results.v1')).matches)
  const theirs = await guest.page.evaluate(() => JSON.parse(localStorage.getItem('bricks.multiplayer-results.v1')).matches)
  assert.deepEqual(saved.at(-1), theirs.at(-1), 'both devices store the same match after the reload')
  assert.deepEqual([...host.errors, ...guest.errors], [])
  await host.context.close(); await guest.context.close()
}, { timeout: 150000 })
