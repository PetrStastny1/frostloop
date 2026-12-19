import { expect, test, type Page } from '@playwright/test'

/**
 * Headless Chrome without a GPU draws WebGL in SwiftShader and, on emulated phones, its compositor reads the
 * canvas back; Chrome logs that as a driver performance note. It comes from the test machine, not the game.
 */
const SOFTWARE_GL_NOTE = /GL Driver Message \(OpenGL, Performance, [A-Z_]+, High\): GPU stall due to ReadPixels/

function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !SOFTWARE_GL_NOTE.test(m.text())) errors.push(m.text())
  })
  return errors
}

const SAVE = 'smycka.progress.v1'

function save(extra: Record<string, unknown>): string {
  return JSON.stringify({
    version: 2,
    coins: 500,
    upgrades: { blade: 0, speed: 0, stamina: 0 },
    missions: ['pond-bestLoop6', 'pond-streak3'],
    lake: 'pond',
    runsPlayed: 4,
    bestRun: 120,
    bestByLake: { pond: 120 },
    topRuns: { pond: [120, 100] },
    relics: [],
    outfit: 'classic',
    outfits: ['classic'],
    daily: { day: null, best: 0, lastDone: null, streak: 0 },
    settings: { control: 'two-halves', shake: 1, sound: true, music: true, reduceFlash: false },
    ...extra,
  })
}

test.describe('phone, portrait, touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })

  test('first minute: a thumb resting on the ice leads the skater round the opening coins, finish the run, results guard taps, play again', async ({ page }) => {
    test.setTimeout(90_000)
    const errors = watchErrors(page)
    await page.goto('/')
    const play = page.getByTestId('play')
    await expect(play).toBeInViewport()
    await expect(play).toContainText('Village Pond')
    await play.tap()
    const hint = page.locator('#hint')
    await expect(hint).toContainText('Hold anywhere: the skater heads for your finger')
    await expect(page.getByTestId('steer-hint').locator('.cue-icon svg')).toBeVisible()
    // The skater waits for the first touch, so a slow first press still closes the opening loop.
    await page.waitForTimeout(1200)
    const touch = await page.context().newCDPSession(page)
    // A thumb resting low on the left, below the skater.
    const press = (type: 'touchStart' | 'touchEnd') =>
      touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 149, y: 723, id: 1 }] })
    await press('touchStart')
    await expect(hint).toBeEmpty({ timeout: 10_000 })
    await press('touchEnd')
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0')
    await expect(page.getByTestId('mission-chip')).toBeVisible()

    // The first run lasts 30 s; then the results appear with guarded buttons.
    const again = page.getByTestId('again')
    await expect(again).toBeVisible({ timeout: 40_000 })
    await expect(again).toBeDisabled()
    await expect(again).toBeEnabled()
    await expect(page.getByTestId('next-upgrade')).toBeVisible()
    await again.tap()
    await expect(page.getByTestId('hud-coins')).toBeVisible()
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE)
    expect(stored.runsPlayed).toBe(1)
    expect(stored.coins).toBeGreaterThan(0)
    expect(errors).toEqual([])
  })

  test('first run: after the led loop a thumb held still gets the ghost path and thumb, then a nudge', async ({ page }) => {
    test.setTimeout(90_000)
    const errors = watchErrors(page)
    await page.goto('/')
    await page.getByTestId('play').tap()
    const touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 770, id: 1 }] })
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: 15_000 })
    type CoachProbe = { frostloop: { coach: () => { on: boolean; show: boolean; nudges: number; thumb: { x: number; y: number } | null } } }
    const coach = () => page.evaluate(() => (window as unknown as CoachProbe).frostloop.coach())
    await expect.poll(async () => (await coach()).show, { timeout: 10_000 }).toBe(true)
    const shown = await coach()
    expect(shown.on).toBe(true)
    // The ghost thumb is on screen, clear of the HUD.
    expect(shown.thumb).not.toBeNull()
    expect(shown.thumb!.x).toBeGreaterThan(0)
    expect(shown.thumb!.x).toBeLessThan(390)
    expect(shown.thumb!.y).toBeGreaterThan(64)
    await expect.poll(async () => (await coach()).nudges, { timeout: 30_000 }).toBeGreaterThan(0)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    expect(errors).toEqual([])
  })

  test('hold-to-steer (default), drag, finger and two halves are in settings and steer', async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ version: 3, settings: { control: 'two-halves', shake: 1, sound: true, music: true, reduceFlash: false } })] as const)
    await page.goto('/')
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint .halves')).toBeVisible()
    const touch = await page.context().newCDPSession(page)
    const press = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
      touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
    await press('touchStart', 80, 500)
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: 10_000 })
    await press('touchEnd', 80, 500)
    await page.reload()
    await page.getByTestId('open-settings').tap()
    await expect(page.getByTestId('opt-two-halves')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('opt-follow').tap()
    await expect(page.getByTestId('opt-follow')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('opt-follow')).toHaveText('Toward finger')
    await page.getByTestId('close').tap()
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint')).toContainText('Hold anywhere')
    // Hold-to-steer shows no stick: the cue is drawn on the ice.
    await press('touchStart', 200, 760)
    await press('touchMove', 260, 720)
    await expect(page.locator('#stick')).toBeHidden()
    await press('touchEnd', 260, 720)
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').tap()
    await page.getByTestId('close').tap()
    await page.getByTestId('open-settings').tap()
    await page.getByTestId('opt-drag').tap()
    await page.getByTestId('close').tap()
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint')).toContainText('Drag anywhere to steer')
    // Drag option: the stick base appears under the thumb.
    await press('touchStart', 200, 760)
    await press('touchMove', 260, 720)
    await expect(page.locator('#stick')).toBeVisible()
    await press('touchEnd', 260, 720)
    await expect(page.locator('#stick')).toBeHidden()
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').tap()
    await page.getByTestId('close').tap()
    await page.getByTestId('open-settings').tap()
    await page.getByTestId('opt-joystick').tap()
    await expect(page.getByTestId('opt-joystick')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('close').tap()
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint')).toContainText('follows your finger')
    await press('touchStart', 200, 600)
    await press('touchMove', 260, 560)
    await expect(page.locator('#stick')).toBeHidden()
    await press('touchEnd', 260, 560)
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE)
    expect(stored.settings.control).toBe('joystick')
    expect(errors).toEqual([])
  })

  test('saves on the old drag default get hold-to-steer; an old stick pick stays drag', async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ version: 4, settings: { control: 'follow', shake: 1, sound: true, music: true, reduceFlash: false } })] as const)
    await page.goto('/')
    await page.getByTestId('open-settings').tap()
    await expect(page.getByTestId('opt-follow')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.panel')).toContainText('the skater heads for your finger')
    const older = await page.context().newPage()
    await older.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ version: 3, settings: { control: 'joystick', shake: 1, sound: true, music: true, reduceFlash: false } })] as const)
    await older.goto('/')
    await older.getByTestId('open-settings').tap()
    await expect(older.getByTestId('opt-drag')).toHaveAttribute('aria-pressed', 'true')
  })

  test('a held finger steers the skater toward it, the camera keeps him clear of the finger, and on him nothing flips', async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ version: 4, runsPlayed: 8, settings: { control: 'follow', shake: 1, sound: false, music: false, reduceFlash: false } })] as const)
    await page.goto('/')
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint')).toContainText('Hold anywhere')
    const touch = await page.context().newCDPSession(page)
    type Probe = { x: number; y: number; heading: number; turning: number }
    const skater = () =>
      page.evaluate((): Probe => {
        const game = (window as unknown as { frostloop: { run: () => { skater: { x: number; y: number; heading: number; turning: number } }; view: () => { camera: { toScreen: (x: number, y: number) => { x: number; y: number } } } } }).frostloop
        const s = game.run().skater
        const at = game.view().camera.toScreen(s.x, s.y)
        return { x: at.x, y: at.y, heading: s.heading, turning: s.turning }
      })
    // Thumb low on the right: the skater turns down and to the right and keeps heading there.
    const finger = { x: 330, y: 760 }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...finger, id: 1 }] })
    let closest = Infinity
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(150)
      const s = await skater()
      closest = Math.min(closest, Math.hypot(finger.x - s.x, finger.y - s.y))
    }
    const s = await skater()
    expect(Math.cos(s.heading), 'heading right').toBeGreaterThan(0.2)
    expect(Math.sin(s.heading), 'heading down').toBeGreaterThan(0.2)
    expect(closest, 'never under the thumb').toBeGreaterThan(120)
    // Finger kept on the skater (the dead zone): no flip, he carries on as with the finger lifted.
    let on = s
    for (let i = 0; i < 12; i++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: on.x, y: on.y, id: 1 }] })
      await page.waitForTimeout(40)
      on = await skater()
    }
    const before = on
    for (let i = 0; i < 5; i++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: on.x, y: on.y, id: 1 }] })
      await page.waitForTimeout(40)
      on = await skater()
    }
    expect(Math.abs(on.turning - before.turning)).toBeLessThan(0.05)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    expect(errors).toEqual([])
  })

  test('landscape phone keeps the title actions on screen', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await page.goto('/')
    await expect(page.getByTestId('play')).toBeInViewport()
    await expect(page.getByTestId('open-shop')).toBeInViewport()
  })
})

for (const [width, height] of [
  [390, 844],
  [360, 740],
] as const) {
  test.describe(`first minute for a newcomer, ${width}×${height} touch`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })

    const start = async (page: Page) => {
      await page.goto('/')
      await page.getByTestId('play').tap()
      await expect(page.locator('#hint')).toContainText('Hold anywhere: the skater heads for your finger')
      return page.context().newCDPSession(page)
    }

    test('a finger held anywhere closes the first loop within 10 s, and the hint stays small at the top', async ({ page }) => {
      const errors = watchErrors(page)
      const touch = await start(page)
      // The hint sits above the lake's upper fifth and leaves the middle and the opening coins free.
      const box = (await page.locator('#hint > *').boundingBox())!
      expect(box.y + box.height).toBeLessThan(height * 0.2)
      expect(box.height).toBeLessThan(70)
      // Thumb resting in the middle of the screen, not on the coins.
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: height / 2, id: 1 }] })
      await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: 10_000 })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expect(page.locator('#hint')).toBeEmpty()
      expect(errors).toEqual([])
    })

    test('short random taps also close the first loop within 10 s', async ({ page }) => {
      const touch = await start(page)
      const spots = [
        [0.8, 0.3],
        [0.2, 0.9],
        [0.6, 0.15],
        [0.3, 0.5],
        [0.9, 0.8],
        [0.5, 0.4],
      ]
      const began = Date.now()
      for (const [fx, fy] of spots) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width * fx, y: height * fy, id: 1 }] })
        await page.waitForTimeout(100)
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        if ((await page.getByTestId('hud-coins').innerText()) !== '0') break
        await page.waitForTimeout(900)
      }
      await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: Math.max(1000, 10_000 - (Date.now() - began)) })
    })

    test('a thumb wandering low on the screen steers the skater and still closes the first loop within 10 s', async ({ page }) => {
      const touch = await start(page)
      const y = height * 0.85
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y, id: 1 }] })
      const began = Date.now()
      for (const [dx, dy] of [[140, -10], [-130, -30], [10, 30], [-140, 5], [130, -25]]) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: width / 2 + dx, y: y + dy, id: 1 }] })
        await expect(page.locator('#stick')).toBeHidden()
        if ((await page.getByTestId('hud-coins').innerText()) !== '0') break
        await page.waitForTimeout(1200)
      }
      await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: Math.max(1000, 10_000 - (Date.now() - began)) })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    })

    test('from the third run the hint says the player now draws the loop', async ({ page }) => {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ version: 4, runsPlayed: 2, settings: { control: 'follow', shake: 1, sound: false, music: false, reduceFlash: false } })] as const)
      await page.goto('/')
      await page.getByTestId('play').tap()
      await expect(page.locator('#hint')).toContainText('Now you draw the loop')
    })
  })
}

test.describe('desktop, keyboard', () => {
  test.use({ viewport: { width: 1366, height: 768 } })

  test('first minute: keys steer, Escape pauses, the shop, album, lakes and settings work', async ({ page }) => {
    test.setTimeout(60_000)
    const errors = watchErrors(page)
    // A new player with some coins already, so the shop has something to sell after one loop.
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ coins: 100, missions: [], runsPlayed: 0, bestRun: 0 })] as const)
    await page.goto('/')
    await page.getByTestId('play').click()
    // An older save that still had the old two-halves default now follows the mouse; the arrows still steer.
    await expect(page.locator('#hint')).toContainText('Click: the skater heads for the cursor')
    // Hold until the opening loop closes (the sim runs slower when the machine is busy).
    await page.keyboard.down('ArrowRight')
    await expect(page.locator('#hint')).toBeEmpty({ timeout: 10_000 })
    await page.keyboard.up('ArrowRight')
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0')

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('pause-menu')).toBeVisible()
    await page.getByTestId('resume').click()
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').click()
    await expect(page.getByTestId('results')).toBeVisible()
    await expect(page.getByTestId('again')).toBeEnabled()
    await page.getByTestId('results-shop').click()

    await expect(page.getByTestId('shop')).toBeVisible()
    const coinsBefore = Number((await page.getByTestId('shop-coins').innerText()).replace(/\D/g, ''))
    await page.getByTestId('buy-blade').click()
    const coinsAfter = Number((await page.getByTestId('shop-coins').innerText()).replace(/\D/g, ''))
    expect(coinsAfter).toBe(coinsBefore - 12)
    await page.getByTestId('tab-skater').click()
    await expect(page.getByTestId('outfit-classic')).toBeVisible()
    await page.getByTestId('tab-trails').click()
    await expect(page.getByTestId('trail-frost')).toBeVisible()
    await expect(page.getByTestId('trail-mint')).toBeDisabled()
    await page.getByTestId('close').click()

    await page.getByTestId('open-album').click()
    await expect(page.getByTestId('album')).toBeVisible()
    await page.getByTestId('close').click()
    await page.getByTestId('open-lakes').click()
    await expect(page.getByTestId('lake-mountain')).toHaveAttribute('aria-disabled', 'true')
    await page.getByTestId('close').click()
    await page.getByTestId('open-settings').click()
    await expect(page.getByTestId('opt-follow')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('opt-one-button').click()
    await expect(page.getByTestId('opt-one-button')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('close').click()
    await expect(page.getByTestId('play')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a click hands the steering to the mouse and the skater circles the coins under the cursor', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('/')
    await page.getByTestId('play').click()
    // The left opening cluster on a 1366 × 768 screen: lake 960 × 500 under the tilted camera (src/game/view/camera.ts).
    await page.mouse.click(600, 540)
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: 10_000 })
    expect(errors).toEqual([])
  })

  test('lake stars show on the lakes screen; trails are bought in the shop', async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ coins: 400 })] as const)
    await page.goto('/')
    await page.getByTestId('open-lakes').click()
    await expect(page.getByTestId('lake-pond').locator('.stars .on')).toHaveCount(2)
    await expect(page.getByTestId('lake-mountain')).not.toHaveAttribute('aria-disabled', 'true')
    await page.getByTestId('close').click()
    await page.getByTestId('open-shop').click()
    await page.getByTestId('tab-trails').click()
    await page.getByTestId('trail-mint').click()
    await expect(page.getByTestId('shop-coins')).toContainText('50')
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE)
    expect(stored.trail).toBe('mint')
    expect(errors).toEqual([])
  })

  test('daily lake opens after the first lake and shows its target during the run', async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({})] as const)
    await page.goto('/')
    await page.getByTestId('open-daily').click()
    await expect(page.getByTestId('daily')).toBeVisible()
    await page.getByTestId('daily-play').click()
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(600)
    await page.keyboard.up('ArrowLeft')
    await expect(page.getByTestId('mission-chip')).toContainText(/Target/)
    expect(errors).toEqual([])
  })

  test('a browser that refuses storage still plays and says progress is not saved', async ({ page }) => {
    const errors = watchErrors(page)
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('denied', 'SecurityError')
        },
      })
    })
    await page.goto('/')
    await page.getByTestId('play').click()
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(2400)
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').click()
    await expect(page.getByTestId('results')).toBeVisible()
    await page.getByTestId('close').click()
    await expect(page.locator('.title-screen .note')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('Czech browsers get Czech text', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'cs-CZ' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByTestId('play')).toContainText('Bruslit')
    await context.close()
    // The first-run hint on a Czech phone, in one line.
    const phone = await browser.newContext({ locale: 'cs-CZ', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const touchPage = await phone.newPage()
    await touchPage.goto('/')
    await touchPage.getByTestId('play').tap()
    await expect(touchPage.getByTestId('steer-hint')).toHaveText('Drž prst kdekoli: bruslař jede jeho směrem')
    await phone.close()
  })
})
