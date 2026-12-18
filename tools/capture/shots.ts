// Captures key screens from a running build. Usage: node tools/capture/shots.ts <baseUrl> <outDir> [prefix]
import { chromium, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const [base = 'http://127.0.0.1:4173/', out = '/tmp/shots', prefix = ''] = process.argv.slice(2)
mkdirSync(out, { recursive: true })

async function session(name: string, viewport: { width: number; height: number }, touch: boolean, act: (p: Page) => Promise<void>) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
  const context = await browser.newContext({ viewport, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch, locale: 'en-US' })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })
  await page.goto(base)
  await page.waitForTimeout(1200)
  await act(page)
  if (errors.length) console.log(name, 'console:', errors.join(' | '))
  await browser.close()
}

const shot = (p: Page, n: string) => p.screenshot({ path: `${out}/${prefix}${n}.png` })

const mode = process.env.SHOTS ?? 'basic'
if (mode === 'basic') {
  for (const [n, vp, touch] of [['d', { width: 1440, height: 900 }, false], ['m', { width: 390, height: 844 }, true]] as const) {
    await session(n, vp, touch, async (p) => {
      await shot(p, `${n}-title`)
      await p.getByTestId('play').click()
      await p.waitForTimeout(400)
      await p.keyboard.down('ArrowLeft')
      await p.waitForTimeout(1900)
      await shot(p, `${n}-loop`)
      await p.keyboard.up('ArrowLeft')
      await p.waitForTimeout(6000)
      await shot(p, `${n}-mid`)
    })
  }
}
