// Frame-rate check on the heaviest lake. Usage: node tools/capture/perf.ts <baseUrl> [cpuThrottle]
// "main thread" is the page's busy time per frame (scripts, style, layout, canvas calls): what a CPU throttle
// slows down. Without a GPU, Chrome draws WebGL in software (SwiftShader), so fps here is far below a phone's.
import { chromium } from '@playwright/test'
import { seededProgress } from './seed.ts'

const [base = 'http://127.0.0.1:4173/', throttle = '1'] = process.argv.slice(2)
for (const [name, viewport, dpr] of [
  ['phone', { width: 390, height: 844 }, 2],
  ['desktop', { width: 1366, height: 768 }, 1],
] as const) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })
  const page = await (await browser.newContext({ viewport, deviceScaleFactor: dpr })).newPage()
  await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress(process.env.LAKE ?? 'crater'))
  await page.goto(base)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(throttle) })
  // PERF=title measures the title screen (the attract run behind the menu) instead of a run.
  const title = process.env.PERF === 'title'
  if (!title) await page.getByTestId('play').click()
  await page.keyboard.down('ArrowLeft')
  // Warm-up lets the adaptive resolution settle; the number reported is the steady state.
  await page.waitForTimeout(Number(process.env.WARMUP ?? 6000))
  await cdp.send('Performance.enable')
  const busy = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')?.value ?? 0
  const busyBefore = await busy()
  const frames = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const times: number[] = []
        let last = performance.now()
        const end = last + 8000
        const tick = (now: number) => {
          times.push(now - last)
          last = now
          if (now < end) requestAnimationFrame(tick)
          else resolve(times)
        }
        requestAnimationFrame(tick)
      }),
  )
  const busyAfter = await busy()
  // On the dev server the game also reports its own per-frame cost, without the wait for the software GPU.
  const own = await page.evaluate(() => {
    const cost = (window as unknown as { frostloop?: { frameCost: { ms: number; frames: number } } }).frostloop?.frameCost
    return cost && cost.frames > 0 ? cost.ms / cost.frames : null
  })
  await page.keyboard.up('ArrowLeft')
  const sorted = [...frames].sort((a, b) => a - b)
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length
  console.log(`${title ? 'title ' : ''}${name} x${throttle}: avg ${(1000 / avg).toFixed(1)} fps, p95 frame ${sorted[Math.floor(sorted.length * 0.95)].toFixed(1)} ms, frames ${frames.length}, main thread ${(((busyAfter - busyBefore) * 1000) / frames.length).toFixed(1)} ms per frame${own === null ? '' : `, game code ${own.toFixed(1)} ms per frame`}`)
  await browser.close()
}
