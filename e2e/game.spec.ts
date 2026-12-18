import { expect, test, type Page } from '@playwright/test'

function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text())
  })
  return errors
}

const SAVE = 'smycka.progress.v1'

function save(extra: Record<string, unknown>): string {
  return JSON.stringify({
    version: 2,
    coins: 500,
    upgrades: { blade: 0, speed: 0, stamina: 0 },
    missions: ['pond-bestLoop6', 'pond-runCoins70'],
    lake: 'pond',
    runsPlayed: 4,
    bestRun: 80,
    bestByLake: {},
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

  test('first minute: hold a finger on the opening coins, the skater circles them, finish the run, results guard taps, play again', async ({ page }) => {
    test.setTimeout(90_000)
    const errors = watchErrors(page)
    await page.goto('/')
    const play = page.getByTestId('play')
    await expect(play).toBeInViewport()
    await expect(play).toContainText('Village Pond')
    await play.tap()
    const hint = page.locator('#hint')
    await expect(hint).toContainText('Drag to steer')
    // The skater waits for the first touch, so a slow first press still closes the opening loop.
    await page.waitForTimeout(1200)
    const touch = await page.context().newCDPSession(page)
    // The left opening cluster on a 390 × 844 phone (lake 500 × 960 at scale 0.74).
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

  test('two halves and the joystick stay available in settings and steer', async ({ page }) => {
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
    await page.getByTestId('opt-joystick').tap()
    await expect(page.getByTestId('opt-joystick')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('close').tap()
    await page.getByTestId('play').tap()
    await expect(page.locator('#hint')).toContainText('Drag anywhere')
    await press('touchStart', 200, 600)
    await press('touchMove', 260, 560)
    await expect(page.locator('#stick')).toBeVisible()
    await press('touchEnd', 260, 560)
    await expect(page.locator('#stick')).toBeHidden()
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE)
    expect(stored.settings.control).toBe('joystick')
    expect(errors).toEqual([])
  })

  test('landscape phone keeps the title actions on screen', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 })
    await page.goto('/')
    await expect(page.getByTestId('play')).toBeInViewport()
    await expect(page.getByTestId('open-shop')).toBeInViewport()
  })
})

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
    await expect(page.locator('#hint')).toContainText('Click, then steer with the mouse')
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
    // The left opening cluster on a 1366 × 768 screen (lake 960 × 500 at scale 1.376).
    await page.mouse.click(598, 607)
    await expect(page.getByTestId('hud-coins')).not.toHaveText('0', { timeout: 10_000 })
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
  })
})
