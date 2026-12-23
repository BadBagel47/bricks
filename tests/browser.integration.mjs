import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { after, afterEach, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const baseURL = 'http://127.0.0.1:4220'
let browser
let server
const contexts = []
const errors = []

before(async () => {
  const executablePath = process.env.BRICKS_CHROMIUM_EXECUTABLE || ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
  assert.ok(executablePath, 'Set BRICKS_CHROMIUM_EXECUTABLE to an installed Chromium/Chrome browser')
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4220', '--strictPort'], { stdio: 'pipe' })
  let startup = ''
  server.stderr.on('data', (chunk) => { startup += chunk })
  const deadline = Date.now() + 30000
  while (true) {
    try { if ((await fetch(baseURL)).ok) break } catch { /* Wait for Vite readiness. */ }
    assert.equal(server.exitCode, null, startup)
    assert.ok(Date.now() < deadline, `Preview failed to start: ${startup}`)
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] })
}, { timeout: 60000 })

afterEach(async () => {
  for (const context of contexts.splice(0)) await context.close()
  assert.deepEqual(errors.splice(0), [], 'No browser exceptions or console errors')
})
after(async () => { await browser?.close(); server?.kill('SIGTERM') })

async function open({ viewport = { width: 1280, height: 800 }, personal = {}, singlePlayer = {}, mobile = false, touch = true, serviceWorkers = 'allow' } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: mobile, serviceWorkers })
  contexts.push(context)
  await context.addInitScript(({ personal, singlePlayer }) => {
    // Deterministic piece stream, simulated controller hardware, and real Web Audio instrumentation.
    const nativeRandom = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (array) => array instanceof Uint32Array && array.length === 1 ? (array[0] = 47, array) : nativeRandom(array)
    window.__pads = []
    Object.defineProperty(navigator, 'getGamepads', { value: () => { if (window.__gamepadDenied) throw new DOMException('Disabled', 'SecurityError'); return window.__pads } })
    window.__audio = { contexts: 0, tones: 0, activeTones: 0, gainSetValues: [] }
    const NativeAudioContext = window.AudioContext
    window.AudioContext = class extends NativeAudioContext {
      constructor(...args) { super(...args); window.__audio.contexts++; window.__audio.state = () => this.state }
      createOscillator() {
        window.__audio.tones++
        const oscillator = super.createOscillator()
        const start = oscillator.start.bind(oscillator)
        oscillator.start = (...args) => { start(...args); window.__audio.activeTones++ }
        oscillator.addEventListener('ended', () => { window.__audio.activeTones-- })
        return oscillator
      }
      createGain() {
        const gain = super.createGain()
        const setValueAtTime = gain.gain.setValueAtTime.bind(gain.gain)
        gain.gain.setValueAtTime = (value, start) => { window.__audio.gainSetValues.push(value); return setValueAtTime(value, start) }
        return gain
      }
    }
    if (!sessionStorage.getItem('review-seeded')) {
      localStorage.setItem('bricks.personal.v1', JSON.stringify({ ...personal, version: 1 }))
      localStorage.setItem('bricks.single-player.v1', JSON.stringify({ ...singlePlayer, version: 1 }))
      sessionStorage.setItem('review-seeded', 'yes')
    }
  }, { personal, singlePlayer })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(baseURL)
  await page.getByLabel('Player name', { exact: true }).fill('Original Name')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  return page
}
const start = async (page) => {
  await page.getByRole('button', { name: '1 Player', exact: true }).click()
  await page.getByRole('img', { name: 'Game board, 10 columns by 20 rows' }).waitFor()
}
const cells = (page) => page.locator('.playfield').evaluate((board) => [...board.children].flatMap((cell, index) => cell.classList.contains('filled') ? [index] : []))
const minX = async (page) => Math.min(...(await cells(page)).map((cell) => cell % 10))
const mainMenu = async (page) => {
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
}
const settings = (page) => page.getByRole('button', { name: 'Open personal settings' }).click()
async function checkGameTabCycle(page) {
  assert.equal(await page.getByRole('button', { name: /main menu/i }).count(), 0, 'Exit is only available after pausing')
  await page.evaluate(() => {
    window.__gameTabBlurs = 0
    window.addEventListener('blur', () => { window.__gameTabBlurs++ }, { once: true })
  })
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(key)
      assert.equal(await page.evaluate(() => document.hasFocus()), true, `${key} keeps browser focus on the page`)
      assert.equal(await page.evaluate(() => document.activeElement !== document.querySelector('.playfield')), true, `${key} never focuses the board`)
      assert.equal(await page.getByRole('dialog', { name: 'Paused' }).count(), 0, `${key} does not pause`)
    }
  }
  assert.equal(await page.evaluate(() => window.__gameTabBlurs), 0, 'Tab never blurs the game window, even briefly')
}
async function finish(page) {
  for (let i = 0; i < 40 && !await page.getByRole('heading', { name: 'Game over', exact: true }).isVisible(); i++) await page.keyboard.press('Space')
  await page.getByRole('heading', { name: 'Game over', exact: true }).waitFor()
}
async function controller(page, buttons = [], connected = true, axes = [0, 0]) {
  await page.evaluate(({ buttons, connected, axes }) => {
    window.__pads = connected ? [{ connected: true, index: 0, mapping: 'standard', axes, buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: buttons.includes(index), value: buttons.includes(index) ? 1 : 0 })) }] : []
  }, { buttons, connected, axes })
  await page.waitForTimeout(70)
}

test('desktop flow: all preview cells, movement, hold, pause/blur, results, rename and replay', async () => {
  const page = await open({ singlePlayer: { holdEnabled: true } })
  await start(page)
  assert.equal(await page.locator('.piece-preview').first().locator('.filled').count(), 4)
  const initial = await minX(page)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await minX(page), initial - 1)
  await page.keyboard.press('KeyC')
  assert.equal(await page.locator('.piece-preview').nth(1).locator('.filled').count(), 4)
  await page.keyboard.press('KeyP')
  await page.getByRole('status').filter({ hasText: 'Game paused.' }).waitFor()
  assert.equal(await page.getByRole('dialog', { name: 'Paused' }).count(), 1)
  assert.equal(await page.locator('main.game-shell').evaluate((main) => main.inert), true)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Main Menu')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Resume')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.closest('label')?.textContent), 'Music')
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(key)
      assert.equal(await page.evaluate(() => document.hasFocus()), true)
      assert.equal(await page.getByRole('dialog', { name: 'Paused' }).evaluate((dialog) => dialog.contains(document.activeElement)), true)
    }
  }
  const paused = await cells(page)
  await page.waitForTimeout(850)
  assert.deepEqual(await cells(page), paused)
  await page.getByRole('button', { name: 'Resume', exact: true }).press('Space')
  await page.getByRole('status').filter({ hasText: 'Game resumed.' }).waitFor()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.getByRole('heading', { name: 'Paused', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  await finish(page)
  await page.getByRole('status').filter({ hasText: 'Game over. Final score' }).waitFor()
  assert.equal(await page.getByRole('dialog', { name: 'Game over' }).count(), 1)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Main Menu')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Play Again')
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(key)
      assert.equal(await page.evaluate(() => document.hasFocus()), true)
      assert.equal(await page.getByRole('dialog', { name: 'Game over' }).evaluate((dialog) => dialog.contains(document.activeElement)), true)
    }
  }
  // Hard drops alone score no points, and games without points are not highscores (B-007).
  assert.equal(await page.locator('.result-card tbody tr').count(), 0)
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Play Again', exact: true }).click()
  await page.getByRole('dialog', { name: 'Game over', exact: true }).waitFor({ state: 'hidden' })
  assert.equal((await cells(page)).length, 4)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.highscores.v1') ?? '{"records":[]}').records.length), 0)
  await page.evaluate(() => localStorage.setItem('bricks.highscores.v1', JSON.stringify({ version: 1, records: [{ id: 'run-saved', username: 'Original Name', score: 1200, level: 1, lines: 10, achievedAt: '2026-11-01T12:00:00.000Z' }] })))
  await mainMenu(page)
  await settings(page)
  await page.getByLabel('Player name', { exact: true }).fill('New Name')
  await page.getByRole('button', { name: 'Save Name', exact: true }).click()
  // Saving returns to the start screen, which also steps the browser history back (F-080); reload after that.
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  await page.waitForFunction(() => !(history.state && history.state.bricksDepth))
  await page.reload()
  await page.getByRole('button', { name: 'High Scores', exact: true }).click()
  assert.equal(await page.locator('tbody tr').first().locator('td').nth(1).textContent(), 'Original Name')
})

test('keyboard shortcuts work without making the game board focusable', async () => {
  const page = await open()
  await start(page)
  assert.equal(await page.locator('.playfield').getAttribute('tabindex'), null)
  assert.equal(await page.evaluate(() => document.activeElement !== document.querySelector('.playfield')), true)
  assert.equal(await page.getByRole('button', { name: 'Pause game', exact: true }).count(), 0)
  assert.equal(await page.getByRole('link', { name: 'Bricks home', exact: true }).count(), 0)
  for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => document.activeElement !== document.querySelector('.playfield')), true)
  }
  const initial = await minX(page)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await minX(page), initial - 1)
  await checkGameTabCycle(page)
  await page.keyboard.press('KeyP')
  await page.getByRole('button', { name: 'Resume', exact: true }).waitFor()
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Main Menu')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Resume')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(() => document.activeElement !== document.querySelector('.playfield')), true)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement !== document.querySelector('.playfield')), true)
  await checkGameTabCycle(page)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Paused' }).waitFor()
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Main Menu')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement?.textContent?.includes('Make room'))
  await settings(page)
  await page.waitForFunction(() => document.activeElement?.textContent === 'Settings')
})

test('F-091: Settings on a phone: section links, Keyboard and Controller once used, Save Name only after a change', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, mobile: true })
  await settings(page)
  const sections = page.getByRole('navigation', { name: 'Settings sections' })
  assert.deepEqual(await sections.getByRole('button').allTextContents(), ['Personal', '1 Player', 'Display', 'Audio', 'Touch', 'Controls', 'Privacy'])
  assert.equal(await page.getByRole('heading', { name: 'Keyboard', exact: true }).count(), 0, 'no keyboard used yet')
  assert.equal(await page.getByRole('heading', { name: 'Controller', exact: true }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Save Name', exact: true }).count(), 0, 'nothing to save yet')
  await page.getByLabel('Player name', { exact: true }).fill('Tester Two')
  await page.getByRole('button', { name: 'Save Name', exact: true }).waitFor()
  await sections.getByRole('button', { name: 'Controls', exact: true }).click()
  await page.waitForTimeout(600)
  const top = await page.getByRole('heading', { name: 'Controls', exact: true }).evaluate(node => node.getBoundingClientRect().top)
  assert.ok(top >= 0 && top < 200, `the Controls section is scrolled to the top (${top})`)
  await page.keyboard.press('Shift')
  await page.getByRole('heading', { name: 'Keyboard', exact: true }).waitFor()
  // The button-only settings follow Show buttons; the version is shown at the bottom.
  assert.equal(await page.getByLabel('Left-handed layout', { exact: true }).count(), 1)
  await page.getByLabel('Show buttons', { exact: true }).uncheck()
  assert.equal(await page.getByLabel('Left-handed layout', { exact: true }).count(), 0)
  assert.equal(await page.getByLabel('Hide touch controls when a controller is connected', { exact: true }).count(), 0)
  assert.match(await page.locator('.app-version').textContent(), /^Version ([0-9a-f]{7}|local) · \d{4}-\d{2}-\d{2}$/)
})

test('settings and mappings survive reload; leaving capture does not intercept gameplay', async () => {
  const page = await open()
  // F-091: on a touch screen the keyboard settings appear once a key has been pressed on this device.
  await page.keyboard.press('Shift')
  await settings(page)
  await page.getByRole('radio', { name: 'Drop', exact: true }).click()
  // F-060: the Hold button's place (test choice) shows with Split, two rotate buttons and Hold on.
  await page.getByRole('radiogroup', { name: 'Hold button' }).getByRole('radio', { name: 'Top', exact: true }).click()
  await page.locator('.touch-preview .touch-rotate.hold-top .touch-hold').waitFor()
  // F-056: key repeat choices are kept.
  await page.getByRole('radiogroup', { name: 'Repeat delay' }).getByRole('radio', { name: 'Short', exact: true }).click()
  await page.getByRole('radiogroup', { name: 'Repeat speed' }).getByRole('radio', { name: 'Fast', exact: true }).click()
  // F-046: Custom starts from Modern; turning one rule off is kept.
  await page.getByRole('radio', { name: 'Custom', exact: true }).click()
  await page.getByLabel('Ghost piece', { exact: true }).uncheck()
  for (let step = 0; step < 4; step++) await page.getByRole('button', { name: 'Raise starting level', exact: true }).click()
  const left = page.locator('.binding-row').filter({ hasText: 'Move left' }).first()
  await left.getByRole('button').first().click(); await page.keyboard.press('a')
  await page.reload(); await settings(page)
  assert.equal(await page.getByRole('radio', { name: 'Drop', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await page.getByRole('radio', { name: 'Custom', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await page.getByLabel('Ghost piece', { exact: true }).isChecked(), false)
  assert.equal(await page.getByLabel('Hold', { exact: true }).isChecked(), true)
  assert.equal(await page.getByLabel('Starting level', { exact: true }).textContent(), '04')
  assert.equal(await page.getByRole('radiogroup', { name: 'Hold button' }).getByRole('radio', { name: 'Top', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await page.getByRole('radiogroup', { name: 'Repeat delay' }).getByRole('radio', { name: 'Short', exact: true }).getAttribute('aria-checked'), 'true')
  assert.equal(await page.getByRole('radiogroup', { name: 'Repeat speed' }).getByRole('radio', { name: 'Fast', exact: true }).getAttribute('aria-checked'), 'true')
  await page.getByRole('radio', { name: 'One', exact: true }).click()
  assert.equal(await page.getByRole('radiogroup', { name: 'Hold button' }).count(), 0, 'with one rotate button Hold stays in the pad')
  await page.getByRole('radio', { name: 'Two', exact: true }).click()
  await page.locator('.binding-row').filter({ hasText: 'Soft drop' }).first().getByRole('button').first().click()
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await start(page)
  const initial = await minX(page)
  await page.keyboard.press('a')
  assert.equal(await minX(page), initial - 1)
  const before = await cells(page)
  await page.keyboard.press('Space')
  assert.deepEqual(await cells(page), before)
})

test('gamepad digital/analog hold, pause, disconnect fallback and remapping', async () => {
  const page = await open({ viewport: { width: 390, height: 844 } })
  await start(page)
  const initial = await minX(page)
  await controller(page, [14])
  assert.equal(await minX(page), initial - 1)
  await page.waitForTimeout(250)
  assert.equal(await minX(page), 0)
  await controller(page, [], false)
  await page.getByRole('region', { name: 'Touch controls' }).waitFor()
  await controller(page, [], true, [0.8, 0])
  assert.equal(await minX(page), 1)
  await controller(page, [9])
  await page.getByRole('heading', { name: 'Paused', exact: true }).waitFor()
  await controller(page, [])
  await controller(page, [9])
  await page.getByRole('heading', { name: 'Paused', exact: true }).waitFor({ state: 'hidden' })
  await controller(page, [], false)
  await mainMenu(page); await settings(page)
  await page.locator('.binding-row').filter({ hasText: 'Move left' }).nth(1).getByRole('button').click()
  await controller(page, [6])
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('bricks.gamepad-controls.v1'))?.moveLeft === 6)
  await controller(page, [], false)
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await start(page)
  const x = await minX(page)
  await controller(page, [6])
  assert.equal(await minX(page), x - 1)
})

test('real touch events: held D-pad, pause releases repeats, and swipe movement', async () => {
  const page = await open({ viewport: { width: 390, height: 844 } })
  await start(page)
  const cdp = await page.context().newCDPSession(page)
  const right = await page.getByRole('button', { name: 'Move right', exact: true }).boundingBox()
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: right.x + right.width / 2, y: right.y + right.height / 2 }] })
  await page.waitForTimeout(210)
  assert.ok(await minX(page) >= 5)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  const x = await minX(page)
  await page.waitForTimeout(300)
  assert.equal(await minX(page), x)
  const mobilePause = page.getByRole('button', { name: 'Pause', exact: true })
  assert.equal(await mobilePause.evaluate(button => button.tabIndex), -1)
  await mobilePause.click()
  await page.getByRole('heading', { name: 'Paused', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  // F-094: swiping works with the buttons shown; no setting to change first.
  await mainMenu(page)
  await start(page)
  const board = await page.getByRole('img', { name: 'Game board, 10 columns by 20 rows' }).boundingBox()
  const initial = await minX(page)
  const point = { x: board.x + board.width / 2, y: board.y + board.height / 2 }
  // B-044: a slow drag moves the piece while the finger is still down, one column per cell.
  const cell = board.width / 10
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  for (let step = 1; step <= 8; step++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x - cell * 1.3 * step / 8, y: point.y }] })
    await page.waitForTimeout(30)
  }
  assert.equal(await minX(page), initial - 1, 'the piece moved before the finger was lifted')
  await page.waitForTimeout(150)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await minX(page), initial - 1, 'a slow release adds nothing')
  // A quick flick sends it to the wall.
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  for (let step = 1; step <= 3; step++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x - cell * 0.8 * step, y: point.y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await minX(page), 0, 'a flick goes all the way')
  // B-046: the page cannot scroll during a game, and a swipe also works beside the board.
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('page-locked') && getComputedStyle(document.body).overflow === 'hidden'), true, 'the page is locked')
  const stats = await page.locator('.game-stats').boundingBox()
  const outside = { x: stats.x + stats.width / 2, y: stats.y + stats.height / 2 }
  assert.ok(outside.y < board.y, 'the touch starts outside the board')
  const before = await minX(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [outside] })
  for (let step = 1; step <= 8; step++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: outside.x + cell * 1.3 * step / 8, y: outside.y }] })
    await page.waitForTimeout(30)
  }
  await page.waitForTimeout(150)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await minX(page), before + 1, 'a drag beside the board moves the piece')
  assert.equal(await page.evaluate(() => scrollY), 0, 'the page did not scroll')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  // B-051: the start screen fits this phone, so it is locked too and stands at the top.
  assert.equal(await page.evaluate(() => scrollY), 0)
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('page-fits')), true, 'the start screen does not scroll when it fits')
})

test('F-075, F-098: after one online visit 1 Player opens and plays offline; 2 Players offers only practice until the connection is back', async () => {
  const page = await open({ viewport: { width: 390, height: 844 } })
  // The worker stores the whole game during the first visit.
  const stored = await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    for (let i = 0; i < 50; i++) {
      const keys = (await caches.keys()).filter(key => key.startsWith('bricks-'))
      const count = keys.length ? (await (await caches.open(keys[0])).keys()).length : 0
      if (count > 5) return count
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    return 0
  })
  assert.ok(stored > 5, `the game is stored for offline play (${stored} files)`)
  await page.context().setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: '1 Player', exact: true }).waitFor()
  const duo = page.getByRole('button', { name: /^2 Players/ })
  // F-098 Q1: offline 2 Players opens for practice against the computer; hosting and joining wait for a connection.
  assert.equal(await duo.isDisabled(), false)
  assert.match(await duo.textContent(), /Practice only offline/)
  await duo.click()
  assert.equal(await page.getByRole('button', { name: 'Host Game', exact: true }).isDisabled(), true)
  await page.getByText('Hosting and joining need a connection.', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.locator('.opponent-board').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Leave match?' }).getByRole('button', { name: 'Return to Lobby', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Leave Practice', exact: true }).click()
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await page.getByRole('button', { name: '1 Player', exact: true }).waitFor()
  await start(page)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page.context().setOffline(false)
  await page.getByRole('button', { name: '2 Players', exact: true }).waitFor()
  assert.equal(await page.getByRole('button', { name: '2 Players', exact: true }).isDisabled(), false)
})

test('B-050: the ghost piece is drawn at full strength, lighter than its piece, with a faint fill', async () => {
  const page = await open({ personal: { blockColors: 'tones' } })
  await start(page)
  const ghost = page.locator('.board-cell.ghost').first()
  await ghost.waitFor()
  const style = await ghost.evaluate(element => { const c = getComputedStyle(element); return { opacity: c.opacity, border: c.borderTopStyle, fill: c.backgroundColor } })
  assert.equal(style.opacity, '1', 'no longer see-through')
  assert.equal(style.border, 'dashed')
  assert.notEqual(style.fill, 'rgba(0, 0, 0, 0)', 'a faint fill')
  // The outline is lighter than the piece itself: its luminance is higher.
  const light = await page.evaluate(() => {
    const probe = (css) => { const el = document.createElement('i'); el.style.color = css; document.body.append(el); const c = getComputedStyle(el).color; el.remove(); return c }
    const ghost = getComputedStyle(document.querySelector('.board-cell.ghost')).borderTopColor
    const piece = getComputedStyle(document.querySelector('.board-cell.ghost')).getPropertyValue('--cell-color')
    const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => n > 1 ? n / 255 : n); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
    return lum(ghost) > lum(probe(piece))
  })
  assert.equal(light, true, 'outline lighter than the piece colour')
})

test('F-078: Settings → Sound set chooses Original, Muted or Soft and saves it', async () => {
  const page = await open()
  await settings(page)
  const group = page.getByRole('radiogroup', { name: 'Sound set' })
  assert.equal(await group.getByRole('radio', { name: 'Original', exact: true }).getAttribute('aria-checked'), 'true', 'Original by default')
  await group.getByRole('radio', { name: 'Soft', exact: true }).click()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.personal.v1')).soundSet), 'soft')
  await page.reload(); await settings(page)
  assert.equal(await page.getByRole('radiogroup', { name: 'Sound set' }).getByRole('radio', { name: 'Soft', exact: true }).getAttribute('aria-checked'), 'true')
})

test('F-080: back goes back inside the game: Settings to the start screen, a game pauses, the start screen leaves', async () => {
  const page = await open()
  const menu = page.getByRole('heading', { name: 'Make room for one more' })
  await settings(page)
  await page.getByRole('heading', { name: 'Settings' }).waitFor()
  await page.goBack()
  await menu.waitFor()
  assert.equal(page.url().startsWith(baseURL), true, 'still in the game')
  await page.getByRole('button', { name: 'High Scores', exact: true }).click()
  await page.getByRole('heading', { name: 'High Scores' }).waitFor()
  await page.goBack()
  await menu.waitFor()
  // A running game opens its pause menu; back while paused keeps it paused.
  await start(page)
  await page.goBack()
  await page.getByRole('dialog', { name: 'Paused' }).waitFor()
  await page.goBack()
  await page.waitForTimeout(300)
  assert.equal(await page.getByRole('dialog', { name: 'Paused' }).count(), 1, 'still paused')
  // Leaving with the game's own button removes the extra history entry again.
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
  await menu.waitFor()
  await page.waitForFunction(() => !(history.state && history.state.bricksDepth))
  // A reload on a screen below the start screen opens the start screen without loading the page again.
  await settings(page)
  await page.getByRole('heading', { name: 'Settings' }).waitFor()
  await page.reload()
  await menu.waitFor()
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type), 'reload', 'no extra page load after the reload')
  assert.equal(await page.evaluate(() => history.state?.bricksDepth ?? 0), 0)
})

test('B-051: after a game the start screen stands at the top; a start screen taller than the window still scrolls', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, mobile: true })
  await start(page)
  // Something left the page scrolled during the game (as seen on an iPhone).
  await page.evaluate(() => { document.documentElement.style.height = '3000px'; scrollTo(0, 400) })
  await finish(page)
  await page.getByRole('dialog').getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  await page.evaluate(() => { document.documentElement.style.height = '' })
  await page.waitForFunction(() => scrollY === 0)
  // A window too short for the start screen keeps scrolling so every button can be reached.
  await page.setViewportSize({ width: 390, height: 300 })
  await page.waitForFunction(() => !document.documentElement.classList.contains('page-fits'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.documentElement.classList.contains('page-fits'))
})

test('B-059, B-063: High Scores with ten entries on a Pixel-sized phone does not scroll; long Settings still does', async () => {
  const records = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, username: 'Tester', score: 109060 - i * 4000, level: 9, lines: 93, achievedAt: '2026-12-19T10:00:00.000Z', rules: 'modern' }))
  // B-063: 855 px is a Pixel 10 Pro in Brave with its toolbars; the High Scores card's empty bottom padding must not count.
  const page = await open({ viewport: { width: 412, height: 855 }, mobile: true })
  await page.evaluate(list => { localStorage.setItem('bricks.highscores.v1', JSON.stringify({ version: 1, records: list })); location.reload() }, records)
  await page.getByRole('button', { name: 'High Scores', exact: true }).click()
  await page.getByRole('tabpanel').locator('tr').nth(9).waitFor()
  await page.waitForFunction(() => document.documentElement.classList.contains('page-fits'))
  await page.mouse.wheel(0, 300); await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => scrollY), 0, 'every entry is visible, so the page stays put')
  await page.goBack()
  await page.getByRole('button', { name: 'Open personal settings' }).click()
  await page.getByRole('heading', { name: 'Privacy', exact: true }).waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('page-fits')), false, 'a long page is not locked')
  await page.mouse.wheel(0, 300); await page.waitForTimeout(200)
  assert.ok(await page.evaluate(() => scrollY) > 0, 'and scrolls')
})

test('B-064: a short drop in window height (Android bars during a back swipe) moves and shrinks nothing; a lasting one is followed', async () => {
  const page = await open({ viewport: { width: 412, height: 855 }, mobile: true })
  await start(page)
  const measure = () => page.evaluate(() => {
    const board = document.querySelector('.playfield').getBoundingClientRect()
    const pad = document.querySelector('.touch-pad').getBoundingClientRect()
    return { board: Math.round(board.width), boardTop: Math.round(board.top), padBottom: Math.round(pad.bottom), scroll: scrollY }
  })
  const before = await measure()
  await page.setViewportSize({ width: 412, height: 831 })
  await page.waitForTimeout(300)
  assert.deepEqual(await measure(), before, 'the board keeps its size and the buttons their place')
  await page.setViewportSize({ width: 412, height: 855 })
  await page.waitForTimeout(300)
  assert.deepEqual(await measure(), before)
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--app-dip')), '')
  // A drop that lasts more than five seconds is followed.
  await page.setViewportSize({ width: 412, height: 780 })
  await page.waitForTimeout(300)
  assert.equal((await measure()).board, before.board, 'held at first')
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--app-dip') === '', null, { timeout: 7000 })
  assert.ok((await measure()).board < before.board, 'then the board fits the shorter window')
})

test('F-098, F-099: practice against the computer: Battle at level 10 with Evolve, the result is shown but not saved, Evolve lowers the level, Rematch starts again', async () => {
  const page = await open({ viewport: { width: 1280, height: 800 } })
  // The 2 Players screen asks the room server for notices; practice itself needs no server.
  await page.context().route(/\/rooms\/status/, route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  // F-099: level 1–10 (5 at first) and Evolve.
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Raise computer level', exact: true }).click()
  assert.equal(await page.getByLabel('Computer level', { exact: true }).textContent(), '10')
  await page.getByLabel('Evolve', { exact: true }).check()
  await page.getByText('Level 10 · Evolve', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.locator('.opponent-board').waitFor()
  await page.locator('.start-countdown').waitFor({ state: 'detached', timeout: 6000 })
  const opponentCells = () => page.locator('.opponent-board .board-cell.filled').count()
  await page.waitForFunction(() => document.querySelectorAll('.opponent-board .board-cell.filled').length > 4, null, { timeout: 8000 })
  assert.ok(await opponentCells() > 4, 'the computer plays')
  // Drop pieces until the own board is full (later presses would choose Rematch on the result screen).
  const lost = page.getByRole('heading', { name: 'You lose', exact: true })
  for (let i = 0; i < 60 && !(await lost.count()); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(120) }
  await page.getByRole('heading', { name: 'You lose', exact: true }).waitFor({ timeout: 10000 })
  await page.getByText('Practice', { exact: false }).first().waitFor()
  // Evolve: a clear loss (the computer's stack is low) takes it down one level, and that is remembered.
  await page.getByText('Next: level 9', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.practice.v1')).level), 9)
  assert.equal(await page.getByRole('region', { name: 'Head to head' }).count(), 0)
  assert.equal(await page.evaluate(() => (localStorage.getItem('bricks.multiplayer-results.v1') ?? '').includes('bot:')), false, 'not saved')
  await page.getByRole('button', { name: 'Rematch', exact: true }).click()
  await page.locator('.opponent-board').waitFor()
  await page.getByRole('heading', { name: 'You lose', exact: true }).waitFor({ state: 'detached' })
})

test('F-100: practice Race, Rising and Blitz: the mode tiles, the own setting of each mode, the match bar and the result', async () => {
  const page = await open({ viewport: { width: 412, height: 915 }, mobile: true })
  await page.context().route(/\/rooms\/status/, route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  const modes = page.getByRole('radiogroup', { name: 'Mode' })
  await modes.getByRole('radio').first().waitFor()
  assert.equal(await modes.getByRole('radio').count(), 5)
  // B-066: 2 Players loads after a loading view that fits; the longer screen that replaces it must scroll.
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('page-fits')), false, 'the long setup is not locked')
  await page.mouse.wheel(0, 400); await page.waitForTimeout(200)
  assert.ok(await page.evaluate(() => scrollY) > 0, 'and scrolls')
  await page.evaluate(() => scrollTo(0, 0))
  const lose = async (mode) => {
    await page.locator('.start-countdown').waitFor({ state: 'detached', timeout: 6000 })
    await page.locator('.match-bar .match-chip').getByText(mode, { exact: true }).waitFor()
    const lost = page.getByRole('heading', { name: 'You lose', exact: true })
    for (let i = 0; i < 80 && !(await lost.count()); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(120) }
    await lost.waitFor({ timeout: 10000 })
  }
  // Race: lines left in the score row; topping out loses.
  await modes.getByRole('radio', { name: 'Race' }).click()
  await page.getByText('First to clear the line target wins. The same pieces for both.', { exact: true }).waitFor()
  await page.getByRole('radio', { name: '20 lines', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.getByLabel('Computer: 20 lines left', { exact: true }).waitFor()
  await lose('Race')
  await page.getByText('You topped out', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Main Menu', exact: true }).click()
  // Rising: rows rise and the meter counts down to the next one.
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  await modes.getByRole('radio', { name: 'Rising' }).click()
  await page.getByRole('radio', { name: 'Fast', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.getByRole('img', { name: /^Next row in \d+ s$/ }).waitFor()
  // F-101: the card beside the board: seconds to the next row and the rows that keep the hole.
  await page.locator('.rising-card').getByText('Next row', { exact: true }).waitFor()
  await page.getByRole('img', { name: /^(Same hole for \d+ more rows?|New hole with the next row)$/ }).first().waitFor()
  await lose('Rising')
  await page.getByRole('button', { name: 'Main Menu', exact: true }).click()
  // Blitz: the time runs down in the score row; leaving ends the practice without a result.
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  await modes.getByRole('radio', { name: 'Blitz' }).click()
  await page.getByRole('radio', { name: '2 min', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.getByLabel('Time left 2:00', { exact: true }).waitFor()
  await page.locator('.start-countdown').waitFor({ state: 'detached', timeout: 6000 })
  await page.getByLabel(/^Time left 1:5\d$/).waitFor({ timeout: 5000 })
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Leave match?' }).getByRole('button', { name: 'Return to Lobby', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.practice.v1')).settings.mode), 'blitz', 'the mode is remembered')
})

test('F-100: 1 Player modes: Blitz shows the time left, Rising counts time survived, and High Scores keeps a list per mode', async () => {
  const page = await open({ viewport: { width: 412, height: 915 }, mobile: true })
  const mode = page.getByRole('radiogroup', { name: '1 Player mode' })
  await mode.getByRole('radio', { name: 'Blitz, 2 min', exact: true }).click()
  await page.locator('#solo-mode-name').getByText('Blitz · 2 min', { exact: true }).waitFor()
  // F-102: tapping the chosen Blitz again steps its time; the choice is remembered and used.
  assert.equal(await mode.locator('.cycle-icon').count(), 1, 'the chosen Blitz shows the cycle symbol')
  await mode.getByRole('radio', { name: 'Blitz, 2 min', exact: true }).click()
  await page.locator('#solo-mode-name').getByText('Blitz · 3 min', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.single-player.v1')).blitzMinutes), 3)
  await mode.getByRole('radio', { name: 'Endless', exact: true }).click()
  assert.equal(await mode.locator('.cycle-icon').count(), 0)
  await mode.getByRole('radio', { name: 'Blitz, 3 min', exact: true }).click()
  await page.locator('#solo-mode-name').getByText('Blitz · 3 min', { exact: true }).waitFor({ timeout: 2000 })
  await page.getByRole('button', { name: '1 Player', exact: true }).click()
  await page.getByLabel(/^Time left [23]:\d\d$/).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
  await mode.getByRole('radio', { name: 'Rising, Normal', exact: true }).click()
  await page.getByRole('button', { name: '1 Player', exact: true }).click()
  await page.getByRole('img', { name: /^Next row in \d+ s$/ }).waitFor()
  const over = page.getByRole('dialog', { name: 'Game over' })
  for (let i = 0; i < 80 && !(await over.count()); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(100) }
  await over.locator('.final-score').getByText('Time survived · Normal', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.single-player.v1')).mode), 'rising', 'the mode is remembered')
  await page.waitForTimeout(800)
  await over.getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page.getByRole('button', { name: 'High Scores', exact: true }).click()
  await page.getByRole('radiogroup', { name: '1 Player mode' }).getByRole('radio', { name: 'Rising', exact: true }).click()
  await page.getByRole('table', { name: '1 Player Rising highscores' }).locator('tr').first().waitFor()
  assert.match(await page.getByRole('table', { name: '1 Player Rising highscores' }).locator('.value').first().textContent(), /^\d+:\d\d$/)
  await page.getByRole('radiogroup', { name: '1 Player mode' }).getByRole('radio', { name: 'Blitz', exact: true }).click()
  // F-102: the Blitz list opens on the time last played (3 min), and each time has its own list.
  assert.equal(await page.getByRole('radiogroup', { name: 'Blitz time' }).getByRole('radio', { name: '3 min', exact: true }).getAttribute('aria-checked'), 'true')
  await page.getByRole('button', { name: 'Play Blitz', exact: true }).waitFor()
  await page.getByRole('tab', { name: '2 Players' }).click()
  assert.equal(await page.getByRole('radiogroup', { name: '2 Players mode' }).getByRole('radio').count(), 5)
})

test('F-104: screen changes only cross-fade: nothing on the new screen moves while it appears', async () => {
  const page = await open({ viewport: { width: 412, height: 855 }, mobile: true })
  await page.context().route(/\/rooms\/status/, route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  // Records where each watched element is on every frame for 700 ms after the action.
  async function still(label, action, selectors) {
    await page.evaluate((watched) => {
      window.__track = Object.fromEntries(watched.map(selector => [selector, []]))
      const t0 = performance.now()
      const step = () => {
        for (const selector of watched) {
          const element = document.querySelector(selector)
          if (element) { const r = element.getBoundingClientRect(); window.__track[selector].push(`${Math.round(r.left)},${Math.round(r.top)}`) }
        }
        if (performance.now() - t0 < 700) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, selectors)
    await action()
    await page.waitForTimeout(800)
    const track = await page.evaluate(() => window.__track)
    for (const selector of selectors) {
      assert.ok(track[selector].length > 5, `${label}: ${selector} appeared`)
      assert.deepEqual([...new Set(track[selector])], [track[selector][0]], `${label}: ${selector} stays put`)
    }
  }
  await still('to Settings', () => page.getByRole('button', { name: 'Open personal settings' }).click(), ['.subpage-bar', '.settings-card'])
  await still('back to the start screen', () => page.getByRole('button', { name: 'Back to menu', exact: true }).click(), ['.menu-shell h1', '.mode-card.single-player', '.menu-secondary'])
  await page.evaluate(() => { localStorage.setItem('bricks.highscores.v1', JSON.stringify({ version: 1, records: [{ id: 'a', username: 'Kim', score: 500, level: 1, lines: 5, achievedAt: '2026-12-20T10:00:00.000Z', rules: 'modern' }] })) })
  await page.reload(); await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  await still('to High Scores', () => page.getByRole('button', { name: 'High Scores', exact: true }).click(), ['.score-tabs', '.score-cards tbody tr'])
  await still('back again', () => page.getByRole('button', { name: 'Back to menu', exact: true }).click(), ['.mode-card.single-player'])
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).waitFor()
  await still('to practice', () => page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click(), ['.lobby-versus', '.lobby-modes'])
})

test('F-106: Zen: chosen on the start screen, ends as usual, shows time played and keeps no High Scores', async () => {
  const page = await open({ viewport: { width: 412, height: 915 }, mobile: true })
  await page.getByRole('radiogroup', { name: '1 Player mode' }).getByRole('radio', { name: 'Zen', exact: true }).click()
  await page.locator('#solo-mode-name').getByText('Zen', { exact: true }).waitFor()
  await page.getByRole('button', { name: '1 Player', exact: true }).click()
  const over = page.getByRole('dialog', { name: 'Game over' })
  for (let i = 0; i < 80 && !(await over.count()); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(100) }
  await over.getByText('Played', { exact: true }).waitFor()
  assert.equal(await over.getByRole('table').count(), 0, 'no High Scores list')
  assert.equal(await page.evaluate(() => (localStorage.getItem('bricks.highscores.v1') ?? '').includes('zen')), false, 'nothing saved')
  await page.waitForTimeout(800)
  await over.getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page.getByRole('button', { name: 'High Scores', exact: true }).click()
  await page.getByRole('tablist', { name: 'High Scores' }).waitFor()
  assert.equal(await page.getByRole('radiogroup', { name: '1 Player mode' }).getByRole('radio', { name: 'Zen' }).count(), 0, 'Zen has no list')
})

test('B-067: a practice Blitz runs to its end: the board says Time is up and the result shows', async () => {
  const page = await open({ viewport: { width: 1280, height: 800 } })
  await page.context().route(/\/rooms\/status/, route => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }))
  // The match clock, the computer and the screen all run on the page's own timers, so a fake clock can run two minutes quickly.
  await page.clock.install()
  await page.reload()
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('button', { name: 'Practice vs Computer', exact: true }).click()
  await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Blitz' }).click()
  await page.getByRole('radio', { name: '2 min', exact: true }).click()
  await page.getByRole('button', { name: 'Raise computer level', exact: true }).click()
  await page.getByRole('button', { name: 'Start Practice', exact: true }).click()
  await page.getByLabel('Time left 2:00', { exact: true }).waitFor()
  for (let s = 0; s < 130 && !(await page.getByRole('heading', { name: /^(You win|You lose|Draw)$/ }).count()); s += 5) await page.clock.runFor(5000)
  await page.getByRole('heading', { name: /^(You win|You lose|Draw)$/ }).waitFor({ timeout: 10000 })
  await page.getByText(/^(Ahead|Behind) by [\d,]+ points$|^Equal scores$/).waitFor()
})

test('a new game clears keys held during the previous Game Over', async () => {
  const page = await open()
  await start(page)
  await page.keyboard.down('ArrowRight')
  await finish(page)
  // Presses right after game over were meant for the last piece and must not restart (B-006).
  await page.keyboard.press('Space')
  await page.waitForTimeout(100)
  assert.equal(await page.getByRole('dialog', { name: 'Game over' }).count(), 1)
  await page.waitForTimeout(700)
  // F-066 (owner, 2026-11-21): a new Space press after a moment chooses the highlighted Play Again;
  // a held (repeating) key never does (B-014).
  await page.keyboard.down('Space'); await page.keyboard.down('Space') // the second one is a repeat
  await page.keyboard.up('Space')
  await page.waitForTimeout(300)
  assert.equal(await minX(page), 3)
  await page.keyboard.up('ArrowRight')
})

test('gravity preserves elapsed time across a blocked render frame', async () => {
  const page = await open({ personal: { musicEnabled: false, effectsEnabled: false } })
  await start(page)
  await page.waitForTimeout(70)
  await page.evaluate(() => { const until = performance.now() + 600; while (performance.now() < until) { /* Simulate a long main-thread task. */ } })
  await page.waitForTimeout(350)
  assert.ok(Math.min(...(await cells(page)).map((cell) => Math.floor(cell / 10))) >= 1)
})

test('keyboard remains playable when the browser denies gamepad access', async () => {
  const page = await open()
  await page.evaluate(() => { window.__gamepadDenied = true })
  await start(page)
  const initial = await minX(page)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await minX(page), initial - 1)
  await page.waitForTimeout(650)
})

test('real Web Audio initializes after start, pauses and obeys saved mute settings', async () => {
  const page = await open()
  assert.equal(await page.evaluate(() => window.__audio.contexts), 0)
  await start(page)
  await page.waitForFunction(() => window.__audio.tones > 0 && window.__audio.state() === 'running')
  assert.deepEqual(await page.evaluate(() => window.__audio.gainSetValues.slice(0, 2)), [0, 0])
  await page.keyboard.press('KeyP')
  await page.waitForFunction(() => window.__audio.activeTones === 0)
  const stopped = await page.evaluate(() => window.__audio.tones)
  await page.waitForTimeout(450)
  assert.equal(await page.evaluate(() => window.__audio.tones), stopped)
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  assert.ok(await page.evaluate(() => window.__audio.tones) > stopped)
  await mainMenu(page)
  await page.waitForFunction(() => window.__audio.activeTones === 0)
  const menuTones = await page.evaluate(() => window.__audio.tones)
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => window.__audio.tones), menuTones)
  await settings(page)
  await page.getByLabel('Music', { exact: true }).uncheck()
  await page.getByLabel('Sound effects', { exact: true }).uncheck()
  await page.reload(); await start(page)
  await page.keyboard.press('KeyX'); await page.waitForTimeout(450)
  assert.equal(await page.evaluate(() => window.__audio.tones), 0)
})

test('leaving Game Over cancels the remaining effect notes before returning to the menu', async () => {
  const page = await open({ personal: { musicEnabled: false } })
  await start(page)
  await finish(page)
  const exit = page.getByRole('dialog', { name: 'Game over' }).getByRole('button', { name: 'Main Menu', exact: true })
  await exit.evaluate((button) => button.addEventListener('click', () => {
    window.__audio.menuToneCount = window.__audio.tones
  }, { capture: true, once: true }))
  await exit.click()
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => window.__audio.activeTones), 0)
  assert.equal(await page.evaluate(() => window.__audio.tones), await page.evaluate(() => window.__audio.menuToneCount))
})

// F-060: Split is checked with both Hold placements under test (below the orange rotate button, top corner).
for (const viewport of [{ width: 1280, height: 800 }, { width: 320, height: 667 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 800, height: 600 }]) for (const holdPlacement of ['bottom', 'top']) {
  test(`layout ${viewport.width} × ${viewport.height}, Hold ${holdPlacement}: complete board and largest touch controls fit`, async () => {
    const page = await open({ viewport, personal: { touchButtonSize: 72, holdPlacement, holdPlacementVersion: 2 }, singlePlayer: { holdEnabled: true } })
    await start(page)
    const dimensions = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollHeight: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth }))
    assert.ok(dimensions.scrollHeight <= dimensions.height + 1, JSON.stringify(dimensions))
    assert.ok(dimensions.scrollWidth <= dimensions.width + 1, JSON.stringify(dimensions))
    const board = await page.getByRole('img', { name: 'Game board, 10 columns by 20 rows' }).boundingBox()
    assert.ok(board.y >= 0 && board.y + board.height <= viewport.height)
    const controls = page.getByRole('region', { name: 'Touch controls' })
    if (await controls.isVisible()) {
      // Below the board, or (Split on short landscape screens, F-041) beside it.
      const boxes = []
      for (const button of await controls.getByRole('button').all()) {
        const box = await button.boundingBox()
        for (const other of boxes) assert.ok(box.x >= other.x + other.width || other.x >= box.x + box.width || box.y >= other.y + other.height || other.y >= box.y + box.height, `two touch buttons overlap: ${JSON.stringify([box, other])}`)
        boxes.push(box)
        const least = 44
        assert.ok(box.width >= least && box.height >= least, `a touch button is too small: ${JSON.stringify(box)}`)
        assert.ok(box.y >= board.y + board.height || box.x + box.width <= board.x || box.x >= board.x + board.width, `a touch button overlaps the board: ${JSON.stringify(box)}`)
        assert.ok(box.x >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height)
      }
    }
    if (viewport.width < viewport.height) {
      // F-060: Hold sits with the rotate buttons; F-063: the top bar follows the columns below it.
      const hold = await controls.getByRole('button', { name: 'Hold', exact: true }).boundingBox()
      const rotate = await controls.getByRole('button', { name: 'Rotate clockwise', exact: true }).boundingBox()
      if (holdPlacement === 'bottom') assert.ok(Math.abs(hold.x + hold.width / 2 - rotate.x - rotate.width / 2) <= 1 && hold.y >= rotate.y + rotate.height, 'Hold is centred below the orange rotate button')
      else assert.ok(hold.x + hold.width <= rotate.x && hold.y <= rotate.y + 1, 'Hold is in the top corner beside the orange rotate button')
      // F-072: Hard Drop is a bar as low as Hold and as wide as the three buttons below it; level with Hold at the top.
      const drop = await controls.getByRole('button', { name: 'Hard drop', exact: true }).boundingBox()
      const left = await controls.getByRole('button', { name: 'Move left', exact: true }).boundingBox()
      const right = await controls.getByRole('button', { name: 'Move right', exact: true }).boundingBox()
      assert.ok(Math.abs(drop.height - hold.height) <= 1 && Math.abs(drop.x - left.x) <= 1 && Math.abs(drop.x + drop.width - right.x - right.width) <= 1, `Hard Drop bar: ${JSON.stringify({ drop, hold, left, right })}`)
      if (holdPlacement === 'top') assert.ok(Math.abs(drop.y - hold.y) <= 1, 'the bar is level with Hold')
      const logo = await page.locator('.game-topbar>.brand').boundingBox()
      const pause = await page.getByRole('button', { name: 'Pause', exact: true }).boundingBox()
      const side = await page.locator('.next-panel').boundingBox()
      assert.ok(Math.abs(logo.x + logo.width / 2 - board.x - board.width / 2) <= 1.5, 'the logo is centred over the board')
      assert.ok(logo.x >= board.x - 1 && logo.x + logo.width <= board.x + board.width + 1, 'the logo fits over the board')
      assert.ok(Math.abs(pause.x - side.x) <= 1 && Math.abs(pause.width - side.width) <= 1, 'Pause is as wide as the side column, above it')
    }
    await checkGameTabCycle(page)
    if (process.env.BRICKS_SCREENSHOT_DIR) {
      mkdirSync(process.env.BRICKS_SCREENSHOT_DIR, { recursive: true })
      await page.screenshot({ path: `${process.env.BRICKS_SCREENSHOT_DIR}/${viewport.width}x${viewport.height}-${holdPlacement}.png` })
    }
  })
}

// B-039: touch screens wider than 900 px without a mouse (iPad in landscape) get the touch controls
// and Pause beside or below the board; a computer with a mouse keeps them hidden.
for (const mobileControlMethod of ['dpad', 'swipe']) {
  test(`B-039: iPad in landscape, ${mobileControlMethod}: touch controls and Pause fit beside or below the board`, async () => {
    const viewport = { width: 1180, height: 820 }
    const page = await open({ viewport, mobile: true, personal: { mobileControlMethod } })
    await start(page)
    const controls = page.getByRole('region', { name: 'Touch controls' })
    assert.equal(await controls.isVisible(), true)
    assert.equal(await page.getByRole('button', { name: 'Pause', exact: true }).isVisible(), true)
    const board = await page.getByRole('img', { name: 'Game board, 10 columns by 20 rows' }).boundingBox()
    const dimensions = await page.evaluate(() => ({ scrollHeight: document.documentElement.scrollHeight, height: innerHeight }))
    assert.ok(dimensions.scrollHeight <= dimensions.height + 1, JSON.stringify(dimensions))
    for (const button of await controls.getByRole('button').all()) {
      const box = await button.boundingBox()
      assert.ok(box.width >= 44 && box.height >= 44, `a touch button is too small: ${JSON.stringify(box)}`)
      assert.ok(box.y >= board.y + board.height || box.x + box.width <= board.x || box.x >= board.x + board.width, `a touch button overlaps the board: ${JSON.stringify(box)}`)
      assert.ok(box.x >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height)
    }
  })
}
test('B-039: a computer with a mouse keeps the touch controls hidden', async () => {
  const page = await open({ touch: false })
  await start(page)
  assert.equal(await page.getByRole('region', { name: 'Touch controls' }).isVisible(), false)
})

// F-061: the player's own layout: drag a button group, resize one, set the board height, use it
// in the game (the moved buttons still work), and Reset returns to the standard layout.
test('F-061: own touch layout is edited, used in the game and reset', async () => {
  const viewport = { width: 390, height: 844 }
  const page = await open({ viewport, mobile: true })
  await start(page)
  const groups = () => page.evaluate(() => Object.fromEntries(['.touch-pad', '.touch-rotate', '.playfield'].map(s => { const b = document.querySelector(s).getBoundingClientRect(); return [s, { x: b.left, y: b.top, w: b.width, h: b.height }] })))
  const standard = await groups()
  await mainMenu(page)
  await settings(page)
  await page.getByRole('button', { name: 'Edit Layout', exact: true }).click()
  const frames = page.getByRole('group', { name: /drag to move/ })
  await frames.nth(1).waitFor()
  await page.waitForTimeout(400) // the frames animate in
  const rotate = await frames.nth(1).boundingBox()
  await page.mouse.move(rotate.x + rotate.width / 2, rotate.y + rotate.height / 2)
  await page.mouse.down(); await page.mouse.move(rotate.x + rotate.width / 2 - 40, rotate.y + rotate.height / 2 - 80, { steps: 6 }); await page.mouse.up()
  const pad = await frames.nth(0).boundingBox()
  await page.mouse.move(pad.x + pad.width - 2, pad.y + pad.height - 2)
  await page.mouse.down(); await page.mouse.move(pad.x + pad.width + 30, pad.y + pad.height + 10, { steps: 6 }); await page.mouse.up()
  await page.getByLabel('Board height', { exact: true }).fill('80')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await start(page)
  const custom = await groups()
  assert.ok(custom['.touch-rotate'].y < standard['.touch-rotate'].y - 60 && custom['.touch-rotate'].x < standard['.touch-rotate'].x - 25, `the rotate buttons moved: ${JSON.stringify([standard, custom])}`)
  assert.ok(custom['.touch-pad'].w > standard['.touch-pad'].w, 'the pad grew')
  assert.ok(Math.abs(custom['.playfield'].w - standard['.playfield'].w * 0.8) <= 2, 'the board is 80 % of its standard size')
  const dimensions = await page.evaluate(() => ({ scrollHeight: document.documentElement.scrollHeight, height: innerHeight }))
  assert.ok(dimensions.scrollHeight <= dimensions.height + 1, JSON.stringify(dimensions))
  // A moved button still works: rotating changes the piece's cells.
  const before = await cells(page)
  const button = await page.getByRole('region', { name: 'Touch controls' }).getByRole('button', { name: 'Rotate clockwise', exact: true }).boundingBox()
  await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2)
  await page.waitForTimeout(100)
  assert.notDeepEqual(await cells(page), before)
  await mainMenu(page)
  await settings(page)
  await page.getByRole('button', { name: 'Edit Layout', exact: true }).click()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.personal.v1')).customLayout), null)
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await start(page)
  const reset = await groups()
  for (const key of Object.keys(standard)) for (const p of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(reset[key][p] - standard[key][p]) <= 1, `${key} is back in its standard place`)
})

// B-040: after a new version is published, an older open page cannot load the 2 Players files.
test('B-040: a missing 2 Players file reloads once and opens 2 Players; if it stays missing a message shows', async () => {
  // Without the offline copy (F-075 stores every file, so this only happens without a service worker).
  const page = await open({ viewport: { width: 390, height: 844 }, mobile: true, serviceWorkers: 'block' })
  let missing = 1
  await page.context().route(/assets\/(NetMultiplayer|MultiplayerScreen)-.*\.js$/, route => missing-- > 0 ? route.fulfill({ status: 404, body: 'Not found' }) : route.continue())
  await page.getByRole('button', { name: '2 Players', exact: true }).click()
  await page.getByRole('heading', { name: '2 Players', exact: true }).waitFor({ timeout: 15000 })
  assert.ok(await page.evaluate(() => document.getElementById('root').children.length > 0), 'not a black screen')
  // Still missing after the reload: a message with Try again and Main menu.
  const page2 = await open({ viewport: { width: 390, height: 844 }, mobile: true, serviceWorkers: 'block' })
  await page2.context().route(/assets\/(NetMultiplayer|MultiplayerScreen)-.*\.js$/, route => route.fulfill({ status: 404, body: 'Not found' }))
  await page2.getByRole('button', { name: '2 Players', exact: true }).click()
  const alert = page2.getByRole('alert')
  await alert.getByRole('heading', { name: 'Could not load 2 Players', exact: true }).waitFor({ timeout: 15000 })
  assert.equal(await alert.getByRole('button', { name: 'Try Again', exact: true }).isVisible(), true)
  await alert.getByRole('button', { name: 'Main Menu', exact: true }).click()
  await page2.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  errors.splice(0) // the missing files and the room server (not running here) report errors by design
})

// F-065: ↑ also rotates and Shift also holds by default; a second key can be set and removed.
test('F-065: second keys: Up rotates, Shift holds, a chosen second key works and can be removed', async () => {
  const page = await open({ singlePlayer: { holdEnabled: true } })
  await start(page)
  const before = await cells(page)
  await page.keyboard.press('ArrowUp')
  assert.notDeepEqual(await cells(page), before, '↑ rotates')
  const held = await page.locator('.hold-box .piece-preview').count()
  await page.keyboard.press('ShiftRight')
  assert.equal(await page.locator('.hold-box .piece-preview').count(), held + 1, 'Shift holds (either Shift)')
  await mainMenu(page)
  await settings(page)
  const row = page.locator('.binding-row').filter({ hasText: 'Move left' }).first()
  await row.getByRole('button', { name: 'Move left, second key: none' }).click()
  await page.keyboard.press('KeyA')
  await row.getByRole('button', { name: 'Move left, second key: A' }).waitFor()
  // A key that is already in use is refused with a message.
  await page.locator('.binding-row').filter({ hasText: 'Move right' }).first().getByRole('button', { name: 'Move right, second key: none' }).click()
  await page.keyboard.press('KeyA')
  await page.getByText('A is already assigned to move left', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.reload(); await settings(page)
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await start(page)
  const x = await minX(page)
  await page.keyboard.press('KeyA')
  assert.equal(await minX(page), x - 1, 'the second key moves left')
  await mainMenu(page)
  await settings(page)
  await page.getByRole('button', { name: 'Remove the second key for move left' }).click()
  await page.locator('.binding-row').filter({ hasText: 'Move left' }).first().getByRole('button', { name: 'Move left, second key: none' }).waitFor()
  // Web basics 1.6: resetting the keys asks first; Cancel keeps them, Reset restores the standard ones.
  const leftRow = page.locator('.binding-row').filter({ hasText: 'Move left' }).first()
  await leftRow.getByRole('button').first().click(); await page.keyboard.press('KeyJ')
  await leftRow.getByRole('button', { name: /Move left.*J/ }).first().waitFor()
  await page.getByRole('button', { name: 'Reset Keyboard Controls', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Reset keyboard controls?' })
  assert.equal(await dialog.getByRole('button', { name: 'Cancel', exact: true }).evaluate(node => node === document.activeElement), true, 'Cancel has focus')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await leftRow.getByRole('button', { name: /Move left.*J/ }).first().waitFor()
  await page.getByRole('button', { name: 'Reset Keyboard Controls', exact: true }).click()
  await dialog.getByRole('button', { name: 'Reset', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await leftRow.getByRole('button', { name: /Move left.*J/ }).count(), 0, 'the standard key is back')
})

// F-068: a computer without a touch screen never shows the touch controls or the touch-only settings.
test('F-068: no touch screen: no touch controls in a narrow window, no touch-only settings', async () => {
  const page = await open({ viewport: { width: 390, height: 844 }, touch: false })
  await start(page)
  assert.equal(await page.getByRole('region', { name: 'Touch controls' }).isVisible(), false)
  assert.equal(await page.getByRole('button', { name: 'Pause', exact: true }).isVisible(), true, 'Pause stays for the mouse')
  await mainMenu(page)
  await settings(page)
  await page.getByRole('radiogroup', { name: 'Drop' }).waitFor() // the Settings view is shown
  assert.equal(await page.getByLabel('Show buttons', { exact: true }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Edit Layout', exact: true }).count(), 0)
  assert.equal(await page.getByLabel('Left-handed layout', { exact: true }).count(), 0)
  assert.equal(await page.getByRole('radiogroup', { name: 'Drop' }).count(), 1, 'Drop also applies to the keyboard')
  assert.equal(await page.getByRole('radiogroup', { name: 'Repeat delay' }).count(), 1)
})

// F-066: the arrow keys move the yellow highlight; Enter and Space choose; Resume is last in the pause dialog.
test('F-066: arrow keys, Enter and Space on the start screen, the pause dialog and Game Over', async () => {
  const page = await open()
  // F-100: the 1 Player button also shows its mode, so its name (aria-label) is what counts here.
  const selected = () => page.evaluate(() => [...document.querySelectorAll('[data-selected]')].map(e => e.getAttribute('aria-label') ?? e.textContent.trim()))
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  assert.deepEqual(await selected(), ['1 Player'])
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown')
  assert.deepEqual(await selected(), ['High Scores'])
  // F-071: the loop continues through fullscreen and Settings back to 1 Player.
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown')
  assert.deepEqual(await selected(), ['1 Player'], 'the highlight wraps around')
  await page.keyboard.press('Space')
  await page.getByRole('img', { name: 'Game board, 10 columns by 20 rows' }).waitFor()
  await page.keyboard.press('KeyP')
  const pause = page.getByRole('dialog', { name: 'Paused' })
  await pause.waitFor()
  const buttons = await pause.getByRole('button').allTextContents()
  assert.equal(buttons.at(-1), 'Resume', 'Resume is at the bottom')
  assert.deepEqual(await selected(), ['Resume'])
  await page.keyboard.press('Enter')
  await pause.waitFor({ state: 'detached' })
  await finish(page)
  assert.deepEqual(await selected(), ['Play Again'])
  await page.keyboard.press('Space') // right after the game ended: ignored
  assert.equal(await page.getByRole('dialog', { name: 'Game over' }).count(), 1)
  await page.keyboard.press('ArrowDown')
  assert.deepEqual(await selected(), ['Main Menu'])
  await page.waitForTimeout(800)
  await page.keyboard.press('Space')
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
})

// F-070: Shift-click on Settings shows every setting for that visit; changes there are saved.
// F-071: the arrows reach fullscreen and Settings on the start screen, and work in Settings.
test('F-070, F-071: Shift-click shows all settings; arrow keys on the start screen and in Settings', async () => {
  const page = await open({ viewport: { width: 1280, height: 800 }, touch: false })
  const selected = () => page.evaluate(() => [...document.querySelectorAll('[data-selected]')].map(e => e.getAttribute('aria-label') ?? e.textContent.trim()))
  await page.getByRole('heading', { name: 'Make room for one more' }).waitFor()
  await page.keyboard.press('ArrowUp')
  assert.deepEqual(await selected(), ['Open personal settings'], 'up from 1 Player reaches Settings')
  await page.keyboard.press('ArrowUp')
  assert.match((await selected())[0], /fullscreen/i)
  await page.keyboard.press('ArrowUp')
  assert.deepEqual(await selected(), ['High Scores'])
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown')
  assert.deepEqual(await selected(), ['Open personal settings'])
  await page.keyboard.down('Shift'); await page.keyboard.press('Enter'); await page.keyboard.up('Shift')
  await page.getByText('Showing all settings', { exact: true }).waitFor()
  await page.getByLabel('Show buttons', { exact: true }).waitFor()
  // Arrow keys: down to the Rules choice, then right changes it.
  const focusedText = () => page.evaluate(() => document.activeElement?.textContent ?? '')
  for (let i = 0; i < 30 && (await focusedText()) !== 'Modern'; i++) await page.keyboard.press('ArrowDown')
  assert.equal(await focusedText(), 'Modern', 'Rules is reached with down')
  await page.keyboard.press('ArrowRight')
  // Modern comes first, then Classic and Custom (owner, 2026-11-26).
  assert.equal(await page.getByRole('radio', { name: 'Classic', exact: true }).getAttribute('aria-checked'), 'true', 'right changes the choice')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.getByRole('radio', { name: 'Modern', exact: true }).getAttribute('aria-checked'), 'true')
  // A switch: down to Music, left turns it off, right on.
  for (let i = 0; i < 30 && !(await page.evaluate(() => document.activeElement?.closest('.toggle-row')?.textContent === 'Music')); i++) await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.getByLabel('Music', { exact: true }).isChecked(), false)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getByLabel('Music', { exact: true }).isChecked(), true)
  // A hidden setting changed while all are shown is saved.
  await page.getByLabel('Show buttons', { exact: true }).uncheck()
  await page.getByRole('button', { name: 'Back to menu', exact: true }).click()
  await page.getByRole('button', { name: 'Open personal settings' }).click()
  await page.getByRole('radiogroup', { name: 'Drop' }).waitFor()
  assert.equal(await page.getByText('Showing all settings', { exact: true }).count(), 0, 'only for that visit')
  assert.equal(await page.getByLabel('Show buttons', { exact: true }).count(), 0)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bricks.personal.v1')).mobileControlMethod), 'swipe')
})

// B-042: the player name field does not look like a login field to password managers.
test('B-042: the player name field is marked as not a login field', async () => {
  const page = await open()
  await settings(page)
  const field = page.getByLabel('Player name', { exact: true })
  await field.waitFor()
  assert.deepEqual(await field.evaluate((el) => [el.id, el.getAttribute('autocomplete'), el.hasAttribute('data-1p-ignore'), el.getAttribute('data-lpignore'), el.getAttribute('data-bwignore')]), ['settings-player-name', 'off', true, 'true', 'true'])
  assert.equal(await page.locator('#username').count(), 0)
})

// B-043: the start screen headline is as wide as the logo and on one line, at every window size.
for (const viewport of [{ width: 420, height: 900 }, { width: 1280, height: 800 }, { width: 820, height: 1180 }]) {
  test(`B-043: headline as wide as the logo, one line, ${viewport.width} × ${viewport.height}`, async () => {
    const page = await open({ viewport })
    const heading = page.getByRole('heading', { name: 'Make room for one more', exact: true })
    await heading.waitFor()
    const m = await heading.evaluate((h) => {
      const range = document.createRange(); range.selectNodeContents(h)
      const text = range.getBoundingClientRect(), logo = document.querySelector('.hero-copy .brand-hero').getBoundingClientRect()
      return { text: text.width, height: text.height, logo: logo.width, fontSize: parseFloat(getComputedStyle(h).fontSize) }
    })
    assert.ok(Math.abs(m.text - m.logo) <= 2, `as wide as the logo: ${JSON.stringify(m)}`)
    assert.ok(m.height < m.fontSize * 1.6, `one line: ${JSON.stringify(m)}`)
  })
}

// F-083: the external-screen feed is left out of a build without VITE_SCREEN_FEED_URL ...
test('F-083: a build without a screen address contains none of the external-screen feed', async () => {
  const { readdirSync, readFileSync } = await import('node:fs')
  const code = readdirSync('dist/assets').filter(file => file.endsWith('.js')).map(file => readFileSync(`dist/assets/${file}`, 'utf8')).join('\n')
  for (const marker of ['/feed/', 'Screen connected', 'bricks.screen-token.v1']) assert.equal(code.includes(marker), false, `"${marker}" is not in the plain build`)
})

// ... and with one, a paired device sends summaries to it (a stub receiver here).
test('F-083: a paired screen gets the 1 Player summary, a last one when the game is left, and can be removed', async () => {
  const { spawnSync } = await import('node:child_process')
  const { createServer } = await import('node:http')
  const { rmSync } = await import('node:fs')
  const received = []
  const receiver = createServer((request, response) => {
    response.setHeader('Access-Control-Allow-Origin', '*'); response.setHeader('Access-Control-Allow-Headers', 'content-type')
    if (request.method === 'OPTIONS') { response.end(); return }
    let body = ''
    request.on('data', chunk => { body += chunk })
    request.on('end', () => { received.push({ path: request.url, ...JSON.parse(body) }); response.end('{}') })
  })
  await new Promise(resolve => receiver.listen(4231, '127.0.0.1', resolve))
  const out = 'dist-screen-test'
  const build = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir'], { env: { ...process.env, VITE_SCREEN_FEED_URL: 'http://127.0.0.1:4231' }, encoding: 'utf8' })
  assert.equal(build.status, 0, build.stderr)
  const preview = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--outDir', out, '--host', '127.0.0.1', '--port', '4230', '--strictPort', '--bypass-lock'], { stdio: 'pipe' })
  try {
    let log = ''
    preview.stdout.on('data', chunk => { log += chunk }); preview.stderr.on('data', chunk => { log += chunk })
    let up = false
    for (let i = 0; i < 300 && !up; i++) { try { up = (await fetch('http://127.0.0.1:4230/')).ok } catch { /* starting */ } if (!up) await new Promise(resolve => setTimeout(resolve, 100)) }
    assert.ok(up, `the feed build's preview started: ${log}`)
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })
    contexts.push(context)
    await context.addInitScript(() => { localStorage.setItem('bricks.username', 'Screen Tester'); localStorage.setItem('bricks.personal.v1', JSON.stringify({ musicEnabled: false, effectsEnabled: false })) })
    const page = await context.newPage()
    const token = 'abcdefghijklmnop1234'
    // Owner, 2026-12-19: a pairing link asks first; Cancel connects nothing.
    await page.goto(`http://127.0.0.1:4230/#screen=${token}`)
    await page.getByRole('dialog', { name: 'Connect this screen?' }).getByRole('button', { name: 'Cancel', exact: true }).click()
    assert.equal(await page.evaluate(() => localStorage.getItem('bricks.screen-token.v1')), null, 'Cancel stores nothing')
    await page.goto('about:blank'); await page.goto(`http://127.0.0.1:4230/#screen=${token}`)
    await page.getByRole('dialog', { name: 'Connect this screen?' }).getByRole('button', { name: 'Connect', exact: true }).click()
    // B-061: a centred badge that fades after about four seconds.
    const badge = page.getByRole('status').filter({ hasText: 'Screen connected' })
    await badge.waitFor()
    const box = await badge.locator('.lobby-state').boundingBox()
    const title = await page.getByRole('heading', { name: 'Make room for one more' }).boundingBox()
    assert.ok(box.y > title.y + title.height - 1, 'the badge is under the headline')
    assert.ok(Math.abs(box.x - title.x) < 2 || Math.abs(box.x + box.width / 2 - (title.x + title.width / 2)) < 2, `aligned with the headline (${box.x}, ${title.x})`)
    await badge.waitFor({ state: 'detached', timeout: 8000 })
    assert.equal(new URL(page.url()).hash, '', 'the pairing link leaves the address')
    assert.equal(received.length, 0, 'nothing is sent outside a game')
    await page.getByRole('button', { name: /1 Player/ }).first().click()
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(150) }
    for (let i = 0; i < 40 && !received.some(r => r.kind === 'solo' && r.status === 'playing'); i++) await page.waitForTimeout(100)
    const playing = received.find(r => r.kind === 'solo' && r.status === 'playing')
    assert.ok(playing, 'summaries arrive while playing')
    assert.equal(playing.path, `/feed/${token}`)
    assert.equal(playing.next.length, 3)
    assert.equal(Object.keys(playing.colors ?? {}).length, 7, 'B-062: the pieces\' colours come along')
    await page.keyboard.press('Escape')
    await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Main Menu', exact: true }).click()
    for (let i = 0; i < 30 && received.at(-1)?.status !== 'left'; i++) await page.waitForTimeout(100)
    assert.equal(received.at(-1)?.status, 'left', 'leaving the game sends a last summary')
    await page.getByRole('button', { name: 'Open personal settings' }).click()
    await page.getByText('Screen connected', { exact: true }).waitFor()
    await page.getByText('Last summary: delivered', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Remove', exact: true }).click()
    assert.equal(await page.getByText('Screen connected', { exact: true }).count(), 0)
    assert.equal(await page.evaluate(() => localStorage.getItem('bricks.screen-token.v1')), null)
  } finally {
    preview.kill('SIGTERM'); receiver.close(); rmSync(out, { recursive: true, force: true })
  }
})
