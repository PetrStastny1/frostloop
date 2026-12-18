import { expect, test, type Page } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

/**
 * The CrazyGames Full Launch build against a fake portal SDK (the real script URL is intercepted), for SDK
 * failures the portal can produce: an init that never finishes and ad requests that throw synchronously.
 */
const port = Number(process.env.E2E_PORT ?? '43381') + 1
const url = `http://127.0.0.1:${port}/`
const SAVE = 'smycka.progress.v1'

let server: ViteDevServer

test.beforeAll(async () => {
  server = await createServer({ mode: 'crazygames-full', logLevel: 'silent', server: { host: '127.0.0.1', port, strictPort: true } })
  await server.listen()
})

test.afterAll(async () => {
  await server.close()
})

test.use({ viewport: { width: 1366, height: 768 } })

const SOFTWARE_GL_NOTE = /GL Driver Message \(OpenGL, Performance, [A-Z_]+, High\): GPU stall due to ReadPixels/

function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !SOFTWARE_GL_NOTE.test(m.text())) errors.push(m.text())
  })
  return errors
}

/** A fake SDK v3 whose init hangs or whose requestAd throws, recording the ad requests in `__ads`. */
async function fakePortal(page: Page, behaviour: { initHangs: boolean }): Promise<void> {
  const script = `
    window.__ads = []
    window.CrazyGames = { SDK: {
      environment: 'crazygames',
      init: () => ${behaviour.initHangs ? 'new Promise(() => {})' : 'Promise.resolve()'},
      game: {
        gameplayStart() {}, gameplayStop() {}, loadingStart() {}, loadingStop() {}, happytime() {},
        settings: { muteAudio: false },
        addSettingsChangeListener() {},
      },
      ad: { requestAd(type) { window.__ads.push(type); throw new Error('adblock') } },
      user: { systemInfo: { locale: 'en-US', device: { type: 'desktop' } } },
    } }`
  await page.route('https://sdk.crazygames.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: script }))
}

/** Lets a test move the wall clock forward (the midgame gap), leaving animation timing alone. */
async function skewableClock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const real = Date.now
    Object.assign(window, { __skew: 0 })
    Date.now = () => real() + (window as unknown as { __skew: number }).__skew
  })
}

function save(extra: Record<string, unknown>): string {
  return JSON.stringify({ version: 5, coins: 500, upgrades: { blade: 0, speed: 0, stamina: 0 }, missions: [], lake: 'pond', runsPlayed: 0, bestRun: 0, bestByLake: {}, topRuns: {}, relics: [], outfit: 'classic', outfits: ['classic'], trail: 'frost', trails: ['frost'], daily: { day: null, best: 0, lastDone: null, streak: 0 }, settings: { control: 'follow', shake: 1, sound: true, music: true, reduceFlash: false }, unlocked: ['pond'], ...extra })
}

test('an SDK init that never finishes still lets the game start, without portal features', async ({ page }) => {
  test.setTimeout(45_000)
  const errors = watchErrors(page)
  await fakePortal(page, { initHangs: true })
  await page.goto(url)
  await expect(page.getByTestId('play')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('play').click()
  await expect(page.getByTestId('hud-coins')).toBeVisible()
  expect(errors).toEqual([])
})

test('a rewarded ad that throws gives the button back and pays nothing; a throwing midgame still starts the run', async ({ page }) => {
  test.setTimeout(60_000)
  const errors = watchErrors(page)
  await fakePortal(page, { initHangs: false })
  await skewableClock(page)
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE, save({ runsPlayed: 0 })] as const)
  await page.goto(url)
  await page.getByTestId('play').click()
  // The guided first loop pays coins, so the results offer the rewarded double.
  await page.keyboard.down('ArrowRight')
  await expect(page.locator('#hint')).toBeEmpty({ timeout: 10_000 })
  await page.keyboard.up('ArrowRight')
  await expect(page.getByTestId('hud-coins')).not.toHaveText('0')
  await page.keyboard.press('Escape')
  await page.getByTestId('quit').click()

  const double = page.getByTestId('double-coins')
  await expect(double).toBeEnabled()
  const earned = await page.getByTestId('earned').innerText()
  const coinsBefore = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').coins, SAVE)
  await double.click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __ads: string[] }).__ads)).toEqual(['rewarded'])
  await expect(double).toBeEnabled()
  await expect(page.getByTestId('earned')).toHaveText(earned)
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').coins, SAVE)).toBe(coinsBefore)

  // Three runs in and past the midgame gap: the midgame request throws, the next run starts anyway.
  for (let run = 2; run <= 3; run++) {
    await page.getByTestId('again').click()
    await expect(page.getByTestId('hud-coins')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').click()
  }
  await page.evaluate(() => Object.assign(window, { __skew: 4 * 60_000 }))
  await page.getByTestId('again').click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __ads: string[] }).__ads)).toEqual(['rewarded', 'midgame'])
  await expect(page.getByTestId('hud-coins')).toBeVisible()
  await expect(page.getByTestId('results')).toHaveCount(0)
  expect(errors).toEqual([])
})
