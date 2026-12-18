import { expect, test } from '@playwright/test'

test('first runs: hold to loop, hint clears per run, results are tap-guarded, the run is counted', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?debug=1')
  await page.getByTestId('play').click()
  const hint = page.locator('#hint')
  await expect(hint).not.toBeEmpty()
  // The skater waits at the start, so a late first press still closes the opening loop.
  await page.waitForTimeout(1500)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(2400)
  await page.keyboard.up('ArrowLeft')
  await expect(hint).toBeEmpty()
  await expect(page.getByTestId('hud-coins')).not.toHaveText('0')

  await page.keyboard.press('Escape')
  await page.getByTestId('quit').click()
  const again = page.getByTestId('again')
  await expect(again).toBeDisabled()
  await expect(again).toBeEnabled()
  await again.click()

  // Second run: the hint is back until this run's first loop, then it goes.
  await expect(hint).not.toBeEmpty()
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(2400)
  await page.keyboard.up('ArrowRight')
  await expect(hint).toBeEmpty()
  await expect(again).toBeVisible({ timeout: 45_000 })
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('smycka.playtest.v1') ?? '{}'))
  expect(stats.runs).toBe(2)
  await expect(page.locator('#debug')).toContainText('runs 2')
  expect(errors).toEqual([])
})

test('a fresh player steers with two screen halves; one button stays in Settings', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /settings|nastavení/i }).click()
  await expect(page.getByTestId('opt-two-halves')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('opt-one-button')).toHaveAttribute('aria-pressed', 'false')
  await page.getByTestId('opt-one-button').click()
  await expect(page.getByTestId('opt-one-button')).toHaveAttribute('aria-pressed', 'true')
})

test('upgrades can be bought with saved coins', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem(
      'smycka.progress.v1',
      JSON.stringify({ version: 1, coins: 100, upgrades: { blade: 0, speed: 0, stamina: 0 }, missions: [], lake: 'pond', runsPlayed: 3, bestRun: 0, settings: { control: 'one-button', shake: 1, sound: false, music: false, reduceFlash: false } }),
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
