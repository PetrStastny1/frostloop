// Store media from the real game on the dev server: three covers and two silent videos that open on the cover.
// Usage: npm run dev -- --port 5180 (in another shell), then node tools/capture/media.ts http://127.0.0.1:5180 submission
import { chromium, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
import { seededProgress } from './seed.ts'

const [base = 'http://127.0.0.1:5180', outDir = 'submission'] = process.argv.slice(2)
const covers = `${outDir}/covers`
const videos = `${outDir}/video`
mkdirSync(covers, { recursive: true })
mkdirSync(videos, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })

for (const [name, w, h] of (process.env.SKIP_COVERS ? [] : [
  ['cover-1920x1080', 1920, 1080],
  ['cover-800x1200', 800, 1200],
  ['cover-800x800', 800, 800],
  // Larger renders used as the first video frames.
  ['frame-1080x1620', 1080, 1620],
] as const)) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.goto(`${base}/tools/capture/cover.html?w=${w}&h=${h}`)
  await page.waitForSelector('body[data-ready]')
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${covers}/${name}.png` })
  if (!name.startsWith('frame')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${covers}/${name}.png`, '-q:v', '2', `${covers}/${name}.jpg`])
  await page.close()
}

async function record(page: Page, frames: string, seconds: number, query = ''): Promise<void> {
  rmSync(frames, { recursive: true, force: true })
  mkdirSync(frames, { recursive: true })
  await page.addInitScript((save) => localStorage.setItem('smycka.progress.v1', save), seededProgress(process.env.LAKE ?? 'fjord', { upgrades: { blade: 5, speed: 3, stamina: 8 } }))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('console:', m.text())
  })
  page.on('pageerror', (e) => console.log('pageerror:', e.message))
  await page.goto(`${base}/?autoplay&manual${query}`)
  await page.waitForFunction(() => 'captureFrame' in window)
  const t0 = await page.evaluate(() => performance.now())
  const step = (t: number) => page.evaluate((now) => (window as unknown as { captureFrame: (n: number) => void }).captureFrame(now), t)
  await step(t0)
  await page.getByTestId('play').click()
  for (let i = 1; i <= seconds * 30; i++) {
    await step(t0 + (i * 1000) / 30)
    // Software WebGL on a machine without a GPU can stall for a while; the frame clock waits for it.
    await page.screenshot({ path: `${frames}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, timeout: 180_000 })
  }
}

// Landscape shows the desktop (mouse) steering hint, portrait the phone (finger) one. Landscape is recorded on a
// small 800 × 450 window at 2.4× so the HUD, treasures and skater fill more of the 1920 × 1080 frame. Portrait is a
// phone-sized 432 × 648 window at 2.5× with the touch camera following the skater, a little closer than in play
// (`zoom`, `near`), so on a phone the video reads like the game does (critic m2).
for (const [name, viewport, dpr, cover, touch] of [
  ['frostloop-landscape-1920x1080', { width: 800, height: 450 }, 2.4, `${covers}/cover-1920x1080.png`, false],
  ['frostloop-portrait-1080x1620', { width: 432, height: 648 }, 2.5, `${covers}/frame-1080x1620.png`, true],
] as const) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch })
  const frames = `/tmp/frostloop-frames-${name}`
  await record(page, frames, 15.5, touch ? '&zoom=1.45&near=0.8' : '')
  await page.close()
  const w = viewport.width * dpr
  const h = viewport.height * dpr
  // 1.5 s of the static cover, then gameplay; H.264, no audio track, 30 fps.
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-loop', '1', '-t', '1.5', '-framerate', '30', '-i', cover,
    '-framerate', '30', '-i', `${frames}/%04d.jpg`,
    '-filter_complex', `[0:v]scale=${w}:${h},setsar=1,format=yuv420p[a];[1:v]scale=${w}:${h},setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0[v]`,
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart',
    `${videos}/${name}.mp4`,
  ])
}
if (!process.env.KEEP_FRAME) rmSync(`${covers}/frame-1080x1620.png`, { force: true })
await browser.close()
