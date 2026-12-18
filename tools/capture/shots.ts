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

/** Saves with every lake open, so each lake can be shown on the title and in a run. */
export function seededProgress(lake: string, extra: Record<string, unknown> = {}): string {
  const lakes = ['pond', 'mountain', 'forest', 'fjord', 'glacier', 'canal', 'aurora', 'crater']
  const kinds: Record<string, string[]> = {
    pond: ['bestLoop6', 'runCoins70'], mountain: ['bestLoop8', 'streak4'], forest: ['amber5', 'loops9'], fjord: ['fish2', 'bestLoop10'],
    glacier: ['gem12', 'cleanLoops5'], canal: ['loops11', 'streak4'], aurora: ['orb3', 'bestLoop10'], crater: ['cleanLoops5', 'fish2'],
  }
  const missions = lakes.flatMap((l) => kinds[l].map((k) => `${l}-${k}`))
  return JSON.stringify({ version: 2, coins: 1284, upgrades: { blade: 4, speed: 3, stamina: 4 }, missions, lake, runsPlayed: 30, bestRun: 300, bestByLake: {}, relics: ['key-round', 'bell', 'compass', 'feather', 'anchor', 'ship-wheel', 'telescope'], outfit: 'classic', outfits: ['classic'], daily: { day: null, best: 0, lastDone: null, streak: 3 }, settings: { control: 'two-halves', shake: 1, sound: false, music: false, reduceFlash: false }, ...extra })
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
