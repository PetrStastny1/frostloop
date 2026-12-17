import { expect, test } from '@playwright/test'

test('first run: hold to loop, run ends with results and the run is counted', async ({ page }) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?debug=1')
  await page.getByTestId('play').click()
  await page.waitForTimeout(1200)
  await page.keyboard.down('Space')
  await page.waitForTimeout(2200)
  await page.keyboard.up('Space')
  await expect(page.getByTestId('again')).toBeVisible({ timeout: 40_000 })
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('smycka.playtest.v1') ?? '{}'))
  expect(stats.runs).toBe(1)
  await expect(page.locator('#debug')).toContainText('runs 1')
  expect(errors).toEqual([])
})

test('upgrades can be bought with saved coins', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem(
      'smycka.progress.v1',
      JSON.stringify({ version: 1, coins: 100, upgrades: { blade: 0, speed: 0, stamina: 0 }, missions: [], lake: 'pond', runsPlayed: 3, bestRun: 0, settings: { control: 'one-button', shake: 1, sound: false, reduceFlash: false } }),
    )
  })
  await page.reload()
  await page.getByTestId('open-shop').click()
  await page.getByTestId('buy-blade').click()
  await expect(page.getByTestId('shop-coins')).toHaveText('85')
})

test('touch: two-halves scheme can be chosen and a run starts on a phone viewport', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: /settings|nastavení/i }).click()
  await page.getByTestId('opt-two-halves').click()
  await page.getByTestId('close').click()
  await page.getByTestId('play').click()
  await expect(page.getByTestId('hud-coins')).toBeVisible()
  await context.close()
})
