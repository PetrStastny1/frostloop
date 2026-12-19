// Real-browser check of the first-run coach with a simulated thumb (CDP touch events, frame-stepped clock).
// Usage: npm run dev -- --port 5180 (another shell), then node tools/capture/coach.ts http://127.0.0.1:5180 [outDir]
// Players on a 390×844 phone, fresh save (run 1) and a save with two runs played (run 3):
//   still     the thumb goes down low and stays there (the critic's newcomer)
//   late      as still until the first nudge, then follows the ghost thumb (0.35 s late, re-read every 0.25 s)
//   follower  follows the ghost thumb as soon as it shows
// Prints own loops (not the led first loop), nudges and when the ghost showed; saves screenshots of the ghost.
import { chromium, type CDPSession, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { seededProgress } from './seed.ts'

const [base = 'http://127.0.0.1:5180', out = '/tmp/coach-shots'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
type Kind = 'still' | 'late' | 'follower'

interface CoachState {
  on: boolean
  show: boolean
  nudges: number
  thumb: { x: number; y: number } | null
}

async function play(kind: Kind, runsPlayed: number, seconds: number): Promise<string> {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
  const page: Page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-US' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (runsPlayed > 0) {
    await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress('pond', { runsPlayed, missions: [], topRuns: {}, bestByLake: {}, upgrades: { blade: 0, speed: 0, stamina: 0 } }))
  }
  await page.addInitScript(() => {
    let seed = 4242
    Math.random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  })
  await page.goto(`${base}/?manual`)
  await page.waitForFunction(() => 'captureFrame' in window)
  const cdp: CDPSession = await page.context().newCDPSession(page)
  let now = await page.evaluate(() => performance.now())
  const frame = () => page.evaluate((t) => (window as unknown as { captureFrame: (n: number) => void }).captureFrame(t), (now += 1000 / 30))
  await frame()
  await page.getByTestId('play').click()
  for (let i = 0; i < 5; i++) await frame()
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 12, radiusY: 12, force: 1 }] })
  let thumb = { x: 195, y: 770 }
  await touch('touchStart', thumb.x, thumb.y)
  const state = () =>
    page.evaluate(() => {
      const f = (window as unknown as { frostloop: { run: () => { loops: number; time: number; setup: { tutorial?: boolean }; ended: boolean }; coach: () => CoachState } }).frostloop
      const run = f.run()
      return { loops: run.loops, time: run.time, tutorial: run.setup.tutorial === true, ended: run.ended, coach: f.coach() }
    })
  let following = kind === 'follower'
  let ledLoops = 0
  let ghostAt = Infinity
  let firstOwn = Infinity
  let lastLoops = 0
  let shots = 0
  const pending: { at: number; x: number; y: number }[] = []
  let nextLook = 0
  for (let i = 0; i < seconds * 30; i++) {
    await frame()
    const s = await state()
    if (s.ended) break
    if (s.loops > lastLoops) {
      if (s.tutorial && lastLoops === 0) ledLoops++
      else if (firstOwn === Infinity) firstOwn = s.time
      lastLoops = s.loops
    }
    if (s.coach.show && ghostAt === Infinity) ghostAt = s.time
    if (kind === 'late' && s.coach.nudges > 0) following = true
    if (following && s.coach.show && s.coach.thumb && s.time >= nextLook) {
      nextLook = s.time + 0.25
      pending.push({ at: s.time + 0.35, x: s.coach.thumb.x, y: s.coach.thumb.y })
    }
    while (pending.length && pending[0].at <= s.time) {
      const p = pending.shift()!
      thumb = { x: Math.max(4, Math.min(386, p.x)), y: Math.max(70, Math.min(840, p.y)) }
      await touch('touchMove', thumb.x, thumb.y)
    }
    if (s.coach.show && shots < 2 && (shots === 0 ? s.time > ghostAt + 1 : s.coach.nudges > 0)) {
      await page.screenshot({ path: `${out}/coach-${kind}-run${runsPlayed + 1}-${shots === 0 ? 'ghost' : 'nudge'}.png` })
      shots++
    }
  }
  const s = await state()
  await touch('touchEnd', 0, 0)
  await browser.close()
  const own = s.loops - ledLoops
  return `${kind.padEnd(8)} run ${runsPlayed + 1}: led ${ledLoops}, own loops ${own}${firstOwn < Infinity ? ` (first at ${firstOwn.toFixed(1)} s)` : ''}, ghost from ${ghostAt.toFixed(1)} s, nudges ${s.coach.nudges}${errors.length ? `, errors: ${errors.join(' | ')}` : ''}`
}

const kinds = (process.env.KINDS?.split(',') ?? ['still', 'late', 'follower']) as Kind[]
for (const runsPlayed of [0, 2]) {
  for (const kind of kinds) console.log(await play(kind, runsPlayed, Number(process.env.SECONDS ?? 30)))
}
