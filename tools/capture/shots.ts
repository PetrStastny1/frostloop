// Captures key screens from a running build. Usage: node tools/capture/shots.ts <baseUrl> <outDir> [prefix]
import { chromium, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { seededProgress } from './seed.ts'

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

if (mode === 'lakes') {
  for (const lake of (process.env.LAKES ?? 'pond,mountain,forest,fjord,glacier,canal,aurora,crater').split(',')) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage()
    await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress(lake))
    await page.goto(base)
    await page.getByTestId('play').click()
    await page.waitForTimeout(300)
    // A simple hand: hold left in bursts so loops close now and then.
    for (let i = 0; i < 7; i++) {
      await page.keyboard.down('ArrowLeft')
      await page.waitForTimeout(1900)
      await page.keyboard.up('ArrowLeft')
      await page.waitForTimeout(900)
    }
    await shot(page, `lake-${lake}`)
    await browser.close()
  }
}

if (mode === 'screens') {
  for (const [n, vp, touch] of [['m', { width: 390, height: 844 }, true], ['d', { width: 1440, height: 900 }, false], ['l', { width: 844, height: 390 }, true]] as const) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
    const page = await (await browser.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch })).newPage()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress(process.env.LAKE ?? 'fjord', { coins: 640 }))
    await page.goto(base)
    await page.waitForTimeout(2500)
    await shot(page, `${n}-title`)
    for (const [open, name] of [['open-shop', 'shop'], ['open-lakes', 'lakes'], ['open-album', 'album'], ['open-daily', 'daily'], ['open-settings', 'settings']] as const) {
      await page.getByTestId(open).click()
      await page.waitForTimeout(400)
      await shot(page, `${n}-${name}`)
      if (name === 'shop') {
        await page.getByTestId('tab-skater').click()
        await page.waitForTimeout(300)
        await shot(page, `${n}-skater`)
      }
      await page.getByTestId('close').click()
    }
    await page.getByTestId('play').click()
    for (let i = 0; i < 4; i++) {
      await page.keyboard.down('ArrowLeft')
      await page.waitForTimeout(1900)
      await page.keyboard.up('ArrowLeft')
      await page.waitForTimeout(700)
    }
    await shot(page, `${n}-run`)
    await page.keyboard.press('Escape')
    await page.getByTestId('quit').click()
    await page.waitForTimeout(1600)
    await shot(page, `${n}-results`)
    if (errors.length) console.log(n, errors)
    await browser.close()
  }
}
