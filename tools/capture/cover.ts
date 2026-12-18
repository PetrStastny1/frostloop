// Store covers from the real renderer: a staged golden loop on Night Fjord ice, the logo as the only text.
// Opened by tools/capture/media.ts on the dev server: /tools/capture/cover.html?w=1920&h=1080
import '../../src/styles/main.css'
import { lakeById, outfitById } from '../../src/game/logic/config.ts'
import { createRun, type Item } from '../../src/game/logic/run.ts'
import { Fx } from '../../src/game/render/fx.ts'
import { preloadRelicGlyph } from '../../src/game/render/glyphs.ts'
import { Scene } from '../../src/game/render/scene.ts'

const params = new URLSearchParams(location.search)
const W = Number(params.get('w') ?? 1920)
const H = Number(params.get('h') ?? 1080)
const lakeId = (params.get('lake') ?? 'fjord') as 'fjord'

const style = document.createElement('style')
style.textContent = `
  .cover-body { width: ${W}px; height: ${H}px; position: relative; overflow: hidden; }
  /* Brighter than the in-game night for a thumbnail among many, still Polar Night: lifted ice and a teal moonlit glow. */
  .cover-body #stage { filter: brightness(1.06) saturate(1.15) contrast(1.06); }
  .cover-glow { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: screen;
    background: radial-gradient(ellipse 70% 60% at 50% 58%, rgba(70, 200, 230, 0.22), transparent 70%),
      radial-gradient(ellipse 60% 40% at 50% 0%, rgba(126, 232, 255, 0.18), transparent 75%); }
  .cover-logo { position: absolute; left: 0; right: 0; top: ${H > W ? 7 : 6}%; text-align: center; pointer-events: none; }
  .cover-logo h1 { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-weight: 800;
    font-size: ${Math.round(Math.min(W, H * 1.3) * 0.15)}px; letter-spacing: -0.04em; line-height: 1;
    background: linear-gradient(180deg, #ffffff 0%, #dff6ff 50%, #8fdcf5 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 8px 40px rgba(126, 232, 255, 0.35)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.6)); }
  .cover-logo h1 span { background: linear-gradient(180deg, #fff3c4, #ffcf5a 55%, #e9a032); -webkit-background-clip: text; background-clip: text; color: transparent; }
`
document.head.append(style)

// World: short side 500 like the game; the focal loop sits slightly below centre, under the logo.
// The lake reaches MARGIN units past every edge of the picture, so its pale shore line is cropped away
// (portals want covers without a frame); placement below is in the visible part.
const MARGIN = 24
const portrait = H > W
const visibleW = portrait ? 500 : Math.round((500 * W) / H)
const visibleH = portrait ? Math.round((500 * H) / W) : 500
const scale = W / visibleW
const width = visibleW + MARGIN * 2
const height = visibleH + MARGIN * 2
const run = createRun({ lake: { ...lakeById(lakeId), hazards: [], fish: 0, orbs: 0, cracks: 0, edgeCrackChance: 0 }, width, height, duration: 60, trailLength: 900, speed: 200, seed: 11, relic: null })
run.items = []
run.cracks = []
run.twins = []
run.started = true
const cx = MARGIN + visibleW / 2
const cy = MARGIN + visibleH * (portrait ? 0.6 : 0.62)
const R = Math.min(visibleW, visibleH) * 0.27

let id = 1
const item = (kind: Item['kind'], x: number, y: number, relic?: string): Item => ({ id: id++, kind, x, y, vx: kind === 'fish' ? 30 : 0, vy: kind === 'fish' ? -12 : 0, bornAt: -5, nudgedAt: -99, cluster: 1, ...(relic ? { relic } : {}) })
// Treasure inside the loop: coins round a frozen compass, crystals.
const inside: Item[] = [item('relic', cx, cy, 'compass')]
for (let i = 0; i < 9; i++) {
  const a = i * 2.399963 + 0.6
  const d = R * 0.32 + (i % 3) * R * 0.14
  inside.push(item(i % 4 === 1 ? 'gem' : 'coin', cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85))
}
// More treasure around it, so the cover reads as "a lake full of things to circle".
const outside: Item[] = []
const clusters = portrait
  ? [[0.22, 0.86], [0.8, 0.88], [0.8, 0.36]]
  : [[0.16, 0.78], [0.84, 0.74], [0.82, 0.3], [0.16, 0.34]]
for (const [fx, fy] of clusters) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.399963
    const d = 9 * Math.sqrt(i + 0.4)
    outside.push(item(i === 3 ? 'gem' : 'coin', MARGIN + visibleW * fx + Math.cos(a) * d * 1.6, MARGIN + visibleH * fy + Math.sin(a) * d * 1.6))
  }
}
outside.push(item('fish', MARGIN + visibleW * (portrait ? 0.3 : 0.66), MARGIN + visibleH * (portrait ? 0.3 : 0.2)))
run.items = [...inside, ...outside]

// The closed loop: a hand-drawn blob, the skater carving away from its closing point.
const loop: { x: number; y: number }[] = []
for (let i = 0; i <= 48; i++) {
  const a = (i / 48) * Math.PI * 2 - Math.PI * 0.75
  const wobble = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 2) * 0.05
  loop.push({ x: cx + Math.cos(a) * R * wobble, y: cy + Math.sin(a) * R * 0.86 * wobble })
}
const exit = loop[2]
run.skater.x = exit.x + 10
run.skater.y = exit.y - 18
run.skater.heading = -Math.PI * 0.32
run.skater.turning = 1
run.trail = [loop[1], loop[2], { x: run.skater.x - 4, y: run.skater.y + 8 }]
run.streak = 4

const fx = new Fx()
const scene = new Scene(document.querySelector<HTMLElement>('#ice-layer')!)
const canvas = document.querySelector<HTMLCanvasElement>('#game')!
canvas.width = W
canvas.height = H
canvas.style.width = `${W}px`
canvas.style.height = `${H}px`
const ctx = canvas.getContext('2d')!
fx.flash(loop, 'gold', 1)
fx.ring({ x: cx, y: cy }, R * 1.1, R * 1.5, '#ffe08a', 1, 3)
fx.ring({ x: cx, y: cy }, R * 1.25, R * 1.7, '#fff2c0', 1, 1.5)
const spark = Math.random
Math.random = (() => {
  let s = 7
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
})()
// Sparks thrown off the glowing rim, not piled on the treasure.
for (let i = 0; i < loop.length; i += 2) fx.burst(loop[i], 2, i % 4 ? '#fff2c0' : '#ffffff', R * 1.4, 'spark', 3)
Math.random = spark
// Let the flash, rings and sparks spread a little before the picture is taken.
fx.update(0.12)
for (const p of fx.particles) p.life = Math.max(p.life, p.max * 0.7)
// Freeze the hero flash near full strength.
fx.flashes[0].life = fx.flashes[0].max * 0.92
document.body.style.margin = '0'
await preloadRelicGlyph('compass')
scene.draw(ctx, run, { scale, offsetX: -MARGIN * scale, offsetY: -MARGIN * scale, dpr: 1, width: W, height: H, itemScale: 1.75 }, fx, 2.2, { outfit: outfitById('classic'), guide: 'none', target: null, reduceMotion: true })
document.body.dataset.ready = '1'
