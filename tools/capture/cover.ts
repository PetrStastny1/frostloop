// Store covers from the real 2.5D renderer: the skater closing a golden loop on Night Fjord ice, the logo as the only text.
// Opened by tools/capture/media.ts on the dev server: /tools/capture/cover.html?w=1920&h=1080
import '../../src/styles/main.css'
import { lakeById, outfitById, TRAILS } from '../../src/game/logic/config.ts'
import { createRun, type Item } from '../../src/game/logic/run.ts'
import { Fx } from '../../src/game/render/fx.ts'
import { preloadRelicGlyph } from '../../src/game/render/glyphs.ts'
import { drawOverlay } from '../../src/game/render/overlay.ts'
import { createLakeWorld } from '../../src/game/render3d/world.ts'
import { CAMERA_PITCH, Projection } from '../../src/game/view/camera.ts'

const params = new URLSearchParams(location.search)
const W = Number(params.get('w') ?? 1920)
const H = Number(params.get('h') ?? 1080)
const lakeId = (params.get('lake') ?? 'fjord') as 'fjord'

const style = document.createElement('style')
style.textContent = `
  .cover-body { width: ${W}px; height: ${H}px; position: relative; overflow: hidden; }
  .cover-body #world, .cover-body #game { position: absolute; inset: 0; width: ${W}px; height: ${H}px; }
  .cover-logo { position: absolute; left: 0; right: 0; top: ${H > W ? 6 : 5}%; text-align: center; pointer-events: none; }
  .cover-logo h1 { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-weight: 800;
    font-size: ${Math.round(Math.min(W, H * 1.3) * 0.15)}px; letter-spacing: -0.04em; line-height: 1;
    background: linear-gradient(180deg, #ffffff 0%, #eafaff 55%, #9fe4fa 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 4px 0 #1d3f8a) drop-shadow(0 10px 30px rgba(20, 40, 120, 0.45)); }
  .cover-logo h1 span { background: linear-gradient(180deg, #fff3c4, #ffcf5a 55%, #f0a024); -webkit-background-clip: text; background-clip: text; color: transparent; }
`
document.head.append(style)

const portrait = H > W
const width = portrait ? 500 : 960
const height = portrait ? 960 : 500
const run = createRun({ lake: { ...lakeById(lakeId), hazards: [], fish: 0, orbs: 0, cracks: 0, edgeCrackChance: 0, drifts: 0, holes: 0 }, width, height, duration: 60, trailLength: 900, speed: 200, seed: 11, relic: null })
run.items = []
run.cracks = []
run.twins = []
run.started = true
const cx = width / 2
const cy = height * (portrait ? 0.56 : 0.6)
const R = 105

let id = 1
const item = (kind: Item['kind'], x: number, y: number, relic?: string): Item => ({ id: id++, kind, x, y, vx: 0, vy: 0, bornAt: -5, nudgedAt: -99, cluster: 1, ...(relic ? { relic } : {}) })
// Treasure inside the loop round a frozen compass, more of it waiting outside.
const inside: Item[] = [item('relic', cx, cy, 'compass')]
for (let i = 0; i < 9; i++) {
  const a = i * 2.399963 + 0.6
  const d = R * 0.36 + (i % 3) * R * 0.13
  inside.push(item(i % 4 === 1 ? 'gem' : 'coin', cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85))
}
const outside: Item[] = []
const clusters = portrait
  ? [[0.2, 0.86], [0.8, 0.88], [0.78, 0.34], [0.22, 0.3]]
  : [[0.2, 0.78], [0.8, 0.8], [0.8, 0.32], [0.2, 0.3]]
for (const [fx, fy] of clusters) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.399963
    const d = 9 * Math.sqrt(i + 0.4)
    outside.push(item(i === 3 ? 'gem' : 'coin', width * fx + Math.cos(a) * d * 1.6, height * fy + Math.sin(a) * d * 1.6))
  }
}
run.items = [...inside, ...outside]

// The closed loop: a hand-drawn blob; the skater carves away from its closing point, towards the camera.
const loop: { x: number; y: number }[] = []
for (let i = 0; i <= 48; i++) {
  const a = (i / 48) * Math.PI * 2 - Math.PI * 0.25
  const wobble = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 2) * 0.05
  loop.push({ x: cx + Math.cos(a) * R * 1.15 * wobble, y: cy + Math.sin(a) * R * 0.9 * wobble })
}
const exit = loop[2]
run.skater.x = exit.x + 6
run.skater.y = exit.y + 16
run.skater.heading = Math.PI * 0.62
run.skater.turning = 0.8
run.trail = [loop[0], loop[1], loop[2], { x: run.skater.x - 2, y: run.skater.y - 8 }]
run.streak = 4

const fx = new Fx()
fx.flash(loop, 'gold', 1)
fx.ring({ x: cx, y: cy }, R * 1.1, R * 1.5, '#ffe08a', 1, 3)
fx.popup({ x: cx, y: cy - 30 }, '×5', 64, '#ffc93c', 0, 2)
const spark = Math.random
Math.random = (() => {
  let s = 7
  return () => (s = (s * 16807) % 2147483647) / 2147483647
})()
for (let i = 0; i < loop.length; i += 2) fx.burst(loop[i], 2, i % 4 ? '#fff2c0' : '#ffffff', R * 1.4, 'spark', 3)
Math.random = spark
fx.update(0.3)
for (const p of fx.particles) p.life = Math.max(p.life, p.max * 0.7)
fx.flashes[0].life = fx.flashes[0].max * 0.6
fx.popups[0].life = fx.popups[0].max * 0.6

// A closer camera than in play: the loop and the skater fill the picture under the logo.
const camera = new Projection(
  { tx: cx - width / 2 + (portrait ? 0 : W === H ? 45 : 10), tz: cy - height / 2 - (portrait ? 70 : 55), distance: portrait ? 1500 : 1050, pitch: CAMERA_PITCH, fov: 20 },
  { width: W, height: H },
  { width, height },
)
document.body.style.margin = '0'
await preloadRelicGlyph('compass')
const worldCanvas = document.querySelector<HTMLCanvasElement>('#world')!
const world = createLakeWorld(worldCanvas, true)
if (!world) throw new Error('WebGL is needed for the covers')
world.setSize(W, H, 1)
const options = { outfit: outfitById('classic'), trail: TRAILS[0].colors, enclosed: new Set<number>(), reduceMotion: false, itemScale: 1.6 }
world.render(run, camera, fx, 2.2, options)
const overlay = document.querySelector<HTMLCanvasElement>('#game')!
overlay.width = W
overlay.height = H
drawOverlay(overlay.getContext('2d')!, run, camera, fx, 2.2, 1, { guide: 'none', target: null, enclosed: new Set(), trail: TRAILS[0].colors, itemScale: 1.6 })
document.body.dataset.ready = '1'
