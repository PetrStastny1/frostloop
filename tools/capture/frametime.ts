// CPU cost per frame with a stepped clock (no GPU here, so real-time fps is meaningless): the autopilot skates a run
// on the heaviest lake and every frame is timed inside the page. Reports median, p95, p99 and max of the main-thread
// time one frame takes, plus the JS heap growth (a proxy for garbage made per frame).
// Usage: npm run dev -- --port 5180 (another shell), then node tools/capture/frametime.ts http://127.0.0.1:5180 [cpuThrottle] [seconds]
import { chromium } from '@playwright/test'
import { seededProgress } from './seed.ts'

const [base = 'http://127.0.0.1:5180', throttle = '4', seconds = '30'] = process.argv.slice(2)
const only = process.env.VIEW
for (const [name, viewport, dpr, touch] of [
  ['phone', { width: 390, height: 844 }, 2, true],
  ['desktop', { width: 1366, height: 768 }, 1, false],
] as const) {
  if (only && only !== name) continue
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] })
  const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch })
  await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress(process.env.LAKE ?? 'crater', { upgrades: { blade: 6, speed: 4, stamina: 8 } }))
  // Same run every time (the run seed and the effects use Math.random), so two builds can be compared.
  await page.addInitScript(() => {
    let seed = 12345
    Math.random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  })
  await page.goto(`${base}/?autoplay&manual`)
  await page.waitForFunction(() => 'captureFrame' in window)
  const cdp = await page.context().newCDPSession(page)
  const result = await page.evaluate(
    async () => {
      const w = window as unknown as { captureFrame: (n: number) => void; gc?: () => void }
      let t = performance.now()
      w.captureFrame(t)
      ;(document.querySelector('[data-testid="play"]') as HTMLElement).click()
      // Warm-up: shaders compile, pools fill.
      for (let i = 0; i < 120; i++) w.captureFrame((t += 1000 / 60))
      return { t }
    },
  )
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
  const stats = await page.evaluate(
    async ({ total, t0 }) => {
      const w = window as unknown as { captureFrame: (n: number) => void; gc?: () => void }
      const mem = () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0
      w.gc?.()
      let t = t0
      const times: number[] = []
      let allocated = 0
      let last = mem()
      for (let i = 0; i < total; i++) {
        const a = performance.now()
        w.captureFrame((t += 1000 / 60))
        times.push(performance.now() - a)
        const now = mem()
        if (now > last) allocated += now - last
        last = now
        // Yield now and then so the page stays responsive (GC and GPU process get their turn as in a real frame loop).
        if (i % 30 === 29) await new Promise((r) => setTimeout(r, 0))
      }
      return { times, allocated }
    },
    { total: Number(seconds) * 60, t0: result.t },
  )
  const sorted = [...stats.times].sort((a, b) => a - b)
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(1)
  console.log(
    `${name} x${throttle}: median ${q(0.5)} ms, p95 ${q(0.95)} ms, p99 ${q(0.99)} ms, max ${sorted[sorted.length - 1].toFixed(1)} ms, frames ${sorted.length}, heap growth ~${(stats.allocated / stats.times.length / 1024).toFixed(1)} kB/frame`,
  )
  await browser.close()
}
