import { ITEM_RADIUS, TURN_RADIUS, type LakeId } from '../logic/config.ts'
import type { Vec } from '../logic/geometry.ts'
import type { Crack, Hazard, Item, RunState } from '../logic/run.ts'
import { easeOutBack, type Fx } from './fx.ts'

export interface View {
  scale: number
  offsetX: number
  offsetY: number
  dpr: number
  width: number
  height: number
  /** Draw scale for treasures and the skater; above 1 on small screens. */
  itemScale: number
}

interface Palette {
  top: string
  bottom: string
  pools: string[]
  outside: string
  rim: string
}

// Each lake has its own time of day: teal winter noon, lilac mountain dusk, aurora night.
const PALETTES: Record<LakeId, Palette> = {
  pond: { top: '#2a6c86', bottom: '#123f58', pools: ['rgba(170, 255, 240, 0.16)', 'rgba(255, 255, 255, 0.08)'], outside: '#0b2332', rim: '#e8fbff' },
  mountain: { top: '#4a4b8c', bottom: '#1f1d47', pools: ['rgba(255, 160, 200, 0.14)', 'rgba(170, 190, 255, 0.14)'], outside: '#110e25', rim: '#f2e9ff' },
  fjord: { top: '#0a1c3a', bottom: '#030814', pools: ['rgba(110, 255, 200, 0.12)', 'rgba(170, 120, 255, 0.12)'], outside: '#02050c', rim: '#9fe8ff' },
}

/** Shore props painted into the ice edge, so lakes differ at a glance. */
function paintShore(ctx: CanvasRenderingContext2D, lake: LakeId, width: number, height: number, rand: () => number): void {
  const edgePoint = (): { x: number; y: number; nx: number; ny: number } => {
    const side = Math.floor(rand() * 4)
    const along = rand()
    if (side === 0) return { x: along * width, y: 0, nx: 0, ny: 1 }
    if (side === 1) return { x: along * width, y: height, nx: 0, ny: -1 }
    if (side === 2) return { x: 0, y: along * height, nx: 1, ny: 0 }
    return { x: width, y: along * height, nx: -1, ny: 0 }
  }
  ctx.save()
  if (lake === 'pond') {
    // Snow drifts and reed tufts along the banks.
    for (let i = 0; i < 26; i++) {
      const p = edgePoint()
      const r = 14 + rand() * 26
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      g.addColorStop(0, 'rgba(245, 252, 255, 0.55)')
      g.addColorStop(1, 'rgba(245, 252, 255, 0)')
      ctx.fillStyle = g
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
    }
    ctx.lineCap = 'round'
    for (let i = 0; i < 18; i++) {
      const p = edgePoint()
      for (let blade = 0; blade < 5; blade++) {
        const lean = (rand() - 0.5) * 0.9
        const length = 10 + rand() * 16
        const bx = p.x + (rand() - 0.5) * 10
        const by = p.y + (rand() - 0.5) * 10
        ctx.strokeStyle = `rgba(${90 + rand() * 40}, ${80 + rand() * 30}, 50, 0.75)`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(bx + (p.nx + lean * p.ny) * length, by + (p.ny + lean * p.nx) * length)
        ctx.stroke()
      }
    }
  } else if (lake === 'mountain') {
    // Peaks mirrored in the ice, then snow-capped boulders on the shore.
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 5; i++) {
      const x = (i / 5 + rand() * 0.12) * width
      const w = 120 + rand() * 160
      const h = 90 + rand() * 150
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, 'rgba(255, 190, 220, 0.10)')
      g.addColorStop(1, 'rgba(255, 190, 220, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x - w / 2, 0)
      ctx.lineTo(x, h)
      ctx.lineTo(x + w / 2, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 16; i++) {
      const p = edgePoint()
      const r = 9 + rand() * 15
      const cx = p.x + p.nx * r * 0.3
      const cy = p.y + p.ny * r * 0.3
      ctx.fillStyle = 'rgba(10, 8, 28, 0.35)'
      ctx.beginPath()
      ctx.ellipse(cx + 3, cy + 4, r, r * 0.7, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#5d5a7e'
      ctx.beginPath()
      for (let a = 0; a < 7; a++) {
        const angle = (a / 7) * Math.PI * 2
        const rr = r * (0.75 + rand() * 0.3)
        const px = cx + Math.cos(angle) * rr
        const py = cy + Math.sin(angle) * rr * 0.8
        if (a === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(245, 240, 255, 0.85)'
      ctx.beginPath()
      ctx.ellipse(cx - r * 0.1, cy - r * 0.35, r * 0.6, r * 0.32, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    // Aurora reflected across the ice and a few stars.
    ctx.globalCompositeOperation = 'lighter'
    for (const [hue, offset] of [
      ['110, 255, 190', 0.25],
      ['170, 120, 255', 0.55],
      ['110, 255, 210', 0.8],
    ] as const) {
      const g = ctx.createLinearGradient(0, 0, width, 0)
      g.addColorStop(0, `rgba(${hue}, 0)`)
      g.addColorStop(0.5, `rgba(${hue}, 0.11)`)
      g.addColorStop(1, `rgba(${hue}, 0)`)
      ctx.strokeStyle = g
      ctx.lineWidth = 46 + rand() * 30
      ctx.lineCap = 'round'
      ctx.beginPath()
      const y0 = height * offset
      ctx.moveTo(-20, y0)
      for (let x = 0; x <= width + 40; x += 40) ctx.lineTo(x, y0 + Math.sin(x / 90 + offset * 9) * 38)
      ctx.stroke()
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(230, 245, 255, ${0.25 + rand() * 0.45})`
      ctx.beginPath()
      ctx.arc(rand() * width, rand() * height, 0.6 + rand() * 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

export const TRAIL_COLORS = ['#7ee8ff', '#b9a3ff', '#ffd86b'] as const

export function trailColor(streak: number): string {
  return streak >= 4 ? TRAIL_COLORS[2] : streak >= 2 ? TRAIL_COLORS[1] : TRAIL_COLORS[0]
}

/** Rasterised once per lake and size: gradient, light pools, frost speckle and old scratches. */
function paintIce(lake: LakeId, width: number, height: number, pxScale: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * pxScale)
  canvas.height = Math.ceil(height * pxScale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(pxScale, pxScale)
  const palette = PALETTES[lake]
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const base = ctx.createLinearGradient(0, 0, width * 0.3, height)
  base.addColorStop(0, palette.top)
  base.addColorStop(1, palette.bottom)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, width, height)

  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 7; i++) {
    const x = rand() * width
    const y = rand() * height
    const r = 120 + rand() * 260
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, palette.pools[i % palette.pools.length])
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.globalCompositeOperation = 'source-over'

  // Frozen-in bubbles and frost speckle.
  for (let i = 0; i < (width * height) / 900; i++) {
    ctx.fillStyle = `rgba(220, 240, 255, ${0.02 + rand() * 0.06})`
    ctx.fillRect(rand() * width, rand() * height, 1 + rand() * 1.4, 1 + rand() * 1.4)
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * width
    const y = rand() * height
    const r = 1.5 + rand() * 4
    ctx.strokeStyle = `rgba(210, 240, 255, ${0.08 + rand() * 0.1})`
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  // Old blade scratches.
  ctx.lineCap = 'round'
  for (let i = 0; i < 40; i++) {
    const x = rand() * width
    const y = rand() * height
    const a = rand() * Math.PI * 2
    const len = 60 + rand() * 200
    const bend = (rand() - 0.5) * 120
    ctx.strokeStyle = `rgba(230, 245, 255, ${0.03 + rand() * 0.05})`
    ctx.lineWidth = 0.6 + rand()
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, y + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }
  paintShore(ctx, lake, width, height, rand)
  // Inner rim: a lit edge and soft shadow so the lake reads as a sheet of ice.
  const rim = 26
  const edges: [number, number, number, number, number, number, number, number][] = [
    [0, 0, 0, rim, 0, 0, width, rim],
    [0, height, 0, height - rim, 0, height - rim, width, rim],
    [0, 0, rim, 0, 0, 0, rim, height],
    [width, 0, width - rim, 0, width - rim, 0, rim, height],
  ]
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, 'rgba(0, 6, 14, 0.55)')
    g.addColorStop(1, 'rgba(0, 6, 14, 0)')
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  ctx.strokeStyle = palette.rim
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 2
  ctx.strokeRect(1, 1, width - 2, height - 2)
  return canvas
}

export class Scene {
  private ice: HTMLCanvasElement | null = null
  private iceKey = ''
  private scratches: HTMLCanvasElement | null = null
  private scratchCtx: CanvasRenderingContext2D | null = null
  private lastSkater: Vec | null = null
  private scarf: Vec[] = []
  private flakes: { x: number; y: number; r: number; v: number; drift: number }[] = []
  private vignette: CanvasGradient | null = null
  private vignetteKey = ''

  prepare(run: RunState, view: View): void {
    const { width, height, lake } = run.setup
    const pxScale = view.scale * view.dpr
    const key = `${lake.id}:${width}:${height}:${pxScale.toFixed(3)}`
    if (key === this.iceKey) return
    this.iceKey = key
    this.ice = paintIce(lake.id, width, height, pxScale, 9301 + width)
    this.scratches = document.createElement('canvas')
    this.scratches.width = this.ice.width
    this.scratches.height = this.ice.height
    this.scratchCtx = this.scratches.getContext('2d')
    this.scratchCtx?.scale(pxScale, pxScale)
    this.lastSkater = null
    this.scarf = []
  }

  /** First run only: a dashed ring shows the circle to skate around the opening coins. */
  guide = false

  draw(ctx: CanvasRenderingContext2D, run: RunState, view: View, fx: Fx, now: number): void {
    this.prepare(run, view)
    const palette = PALETTES[run.setup.lake.id]
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    ctx.fillStyle = palette.outside
    ctx.fillRect(0, 0, view.width, view.height)

    const shake = fx.shake()
    ctx.save()
    ctx.translate(view.width / 2 + shake.x, view.height / 2 + shake.y)
    ctx.rotate(shake.roll)
    ctx.translate(-view.width / 2, -view.height / 2)
    ctx.translate(view.offsetX, view.offsetY)
    ctx.scale(view.scale, view.scale)

    const { width, height } = run.setup
    if (this.ice) ctx.drawImage(this.ice, 0, 0, width, height)
    this.updateScratches(run)
    if (this.scratches) ctx.drawImage(this.scratches, 0, 0, width, height)

    for (const crack of run.cracks) drawCrack(ctx, crack, now)
    if (this.guide && run.loops === 0) for (const centre of run.openings) drawGuide(ctx, centre, now)
    for (const item of run.items) if (item.kind === 'fish') drawFish(ctx, item, now, view.itemScale)
    drawTrail(ctx, run, now)
    fx.drawWorld(ctx)
    for (const item of run.items) if (item.kind !== 'fish') drawItem(ctx, item, run.time, now, view.itemScale)
    for (const hazard of run.hazards) drawHazard(ctx, hazard, now)
    this.drawSkater(ctx, run, now, view.itemScale)
    for (const f of fx.flyers) {
      const { pos, scale } = fx.flyerPosition(f)
      drawItemAt(ctx, f.kind, pos.x, pos.y, ITEM_RADIUS[f.kind] * scale * view.itemScale, now, 0)
    }
    fx.drawPopups(ctx)
    ctx.restore()

    this.drawSnowfall(ctx, view, now)
    this.drawVignette(ctx, view)
  }

  private updateScratches(run: RunState): void {
    const ctx = this.scratchCtx
    if (!ctx) return
    const s = run.skater
    if (this.lastSkater && run.time >= s.fallenUntil) {
      ctx.strokeStyle = 'rgba(230, 246, 255, 0.10)'
      ctx.lineWidth = 1.1
      ctx.lineCap = 'round'
      for (const side of [-3, 3]) {
        const nx = -Math.sin(s.heading) * side
        const ny = Math.cos(s.heading) * side
        ctx.beginPath()
        ctx.moveTo(this.lastSkater.x + nx, this.lastSkater.y + ny)
        ctx.lineTo(s.x + nx, s.y + ny)
        ctx.stroke()
      }
    }
    this.lastSkater = { x: s.x, y: s.y }
  }

  private drawSkater(ctx: CanvasRenderingContext2D, run: RunState, now: number, size: number): void {
    const s = run.skater
    const fallen = run.time < s.fallenUntil
    this.scarf.unshift({ x: s.x, y: s.y })
    if (this.scarf.length > 14) this.scarf.length = 14

    ctx.save()
    ctx.translate(s.x, s.y)
    // Soft shadow.
    ctx.fillStyle = 'rgba(0, 6, 14, 0.35)'
    ctx.beginPath()
    ctx.ellipse(3, 5, 15 * size, 11 * size, 0, 0, Math.PI * 2)
    ctx.fill()
    const spin = fallen ? (s.fallenUntil - run.time) * 9 : 0
    if (fallen && Math.floor(now * 12) % 2 === 0) ctx.globalAlpha = 0.6
    ctx.rotate(s.heading + Math.PI / 2 + spin)
    const lean = s.turning * 0.18
    ctx.transform(1, 0, lean, 1, 0, 0)
    ctx.scale(1.35 * size, 1.35 * size)

    // Blades.
    ctx.strokeStyle = '#dfe9f3'
    ctx.lineWidth = 1.6
    ctx.lineCap = 'round'
    for (const x of [-4.5, 4.5]) {
      ctx.beginPath()
      ctx.moveTo(x, -9)
      ctx.lineTo(x, 9)
      ctx.stroke()
    }
    // Arms swing with the stride.
    const swing = Math.sin(now * 9) * (fallen ? 0 : 3)
    ctx.fillStyle = '#26384d'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(side * 11, swing * side, 3.4, 6, side * 0.3, 0, Math.PI * 2)
      ctx.fill()
    }
    // Coat.
    const coat = ctx.createLinearGradient(-10, -8, 10, 8)
    coat.addColorStop(0, '#3b5470')
    coat.addColorStop(1, '#16253a')
    ctx.fillStyle = coat
    ctx.beginPath()
    ctx.ellipse(0, 1, 10, 8, 0, 0, Math.PI * 2)
    ctx.fill()
    // Head with knit hat.
    ctx.fillStyle = '#f2ede6'
    ctx.beginPath()
    ctx.arc(0, -2, 5.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ff6b4a'
    ctx.beginPath()
    ctx.arc(0, -3.2, 2.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Scarf ribbon trails behind along recent positions.
    if (this.scarf.length > 3 && !fallen) {
      ctx.save()
      ctx.strokeStyle = '#ff6b4a'
      ctx.lineCap = 'round'
      for (let i = 1; i < Math.min(this.scarf.length, 7); i++) {
        ctx.globalAlpha = 1 - i / 8
        ctx.lineWidth = 3.2 - i * 0.3
        ctx.beginPath()
        const wobble = Math.sin(now * 14 + i) * 0.8
        ctx.moveTo(this.scarf[i - 1].x + wobble, this.scarf[i - 1].y)
        ctx.lineTo(this.scarf[i].x + wobble, this.scarf[i].y)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  private drawSnowfall(ctx: CanvasRenderingContext2D, view: View, now: number): void {
    if (this.flakes.length === 0) {
      for (let i = 0; i < 46; i++) {
        this.flakes.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.015 + Math.random() * 0.03, drift: Math.random() * 6 })
      }
    }
    ctx.save()
    for (const f of this.flakes) {
      const y = (f.y + now * f.v) % 1
      const x = (f.x + Math.sin(now * 0.4 + f.drift) * 0.01 + 1) % 1
      ctx.globalAlpha = 0.25 + f.r * 0.15
      ctx.fillStyle = '#eaf6ff'
      ctx.beginPath()
      ctx.arc(x * view.width, y * view.height, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawVignette(ctx: CanvasRenderingContext2D, view: View): void {
    const key = `${view.width}x${view.height}`
    if (key !== this.vignetteKey || !this.vignette) {
      this.vignetteKey = key
      const r = Math.hypot(view.width, view.height) / 2
      this.vignette = ctx.createRadialGradient(view.width / 2, view.height / 2, r * 0.45, view.width / 2, view.height / 2, r)
      this.vignette.addColorStop(0, 'rgba(0, 4, 10, 0)')
      this.vignette.addColorStop(1, 'rgba(0, 4, 10, 0.55)')
    }
    ctx.fillStyle = this.vignette
    ctx.fillRect(0, 0, view.width, view.height)
  }
}

function drawGuide(ctx: CanvasRenderingContext2D, centre: Vec, now: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(126, 232, 255, 0.55)'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 8])
  ctx.lineDashOffset = -now * 30
  ctx.beginPath()
  ctx.arc(centre.x, centre.y, TURN_RADIUS + 4, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawTrail(ctx: CanvasRenderingContext2D, run: RunState, now: number): void {
  const trail = run.trail
  const s = run.skater
  if (trail.length < 2) return
  const points = [...trail, { x: s.x, y: s.y }]
  const color = trailColor(run.streak)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const chunks = 10
  const per = Math.ceil(points.length / chunks)
  const shimmer = 0.85 + Math.sin(now * 6) * 0.15
  for (const [width, alpha, stroke] of [
    [16, 0.08, color],
    [8, 0.28, color],
    [2.6, 0.95, '#ffffff'],
  ] as const) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    for (let c = 0; c < chunks; c++) {
      const start = c * per
      if (start >= points.length - 1) break
      const end = Math.min(points.length - 1, start + per)
      // Older end fades so the player sees which part disappears first.
      ctx.globalAlpha = alpha * (0.15 + 0.85 * ((c + 1) / chunks)) * shimmer
      ctx.beginPath()
      ctx.moveTo(points[start].x, points[start].y)
      for (let i = start + 1; i <= end; i++) ctx.lineTo(points[i].x, points[i].y)
      ctx.stroke()
    }
  }
  // Closing hint: when the head approaches an older part of the trail, mark the spot.
  const head = points[points.length - 1]
  let nearest = Infinity
  let target: Vec | null = null
  for (let i = 0; i < points.length - 30; i++) {
    const d = Math.hypot(points[i].x - head.x, points[i].y - head.y)
    if (d < nearest) {
      nearest = d
      target = points[i]
    }
  }
  if (target && nearest < TURN_RADIUS * 1.6) {
    const k = 1 - nearest / (TURN_RADIUS * 1.6)
    ctx.globalAlpha = 0.25 + 0.5 * k
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(target.x, target.y, 7 + 5 * Math.sin(now * 10), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, simTime: number, now: number, size: number): void {
  const stagger = (item.id % 9) * 0.035
  const age = Math.max(0, simTime - item.bornAt - stagger)
  const appear = age >= 0.35 ? 1 : Math.max(0, easeOutBack(age / 0.35))
  if (appear <= 0) return
  // Skated over without a loop: a short shake says "not like this".
  const since = simTime - item.nudgedAt
  const wobble = since < 0.45 ? Math.sin(since * 60) * 4 * (1 - since / 0.45) : 0
  drawItemAt(ctx, item.kind, item.x + wobble, item.y, ITEM_RADIUS[item.kind] * appear * size, now, item.id)
}

export function drawItemAt(ctx: CanvasRenderingContext2D, kind: Item['kind'], x: number, y: number, r: number, now: number, seed: number): void {
  if (kind === 'coin') drawCoin(ctx, x, y, r, now, seed)
  else if (kind === 'gem') drawGem(ctx, x, y, r, now, seed)
  else drawFishBody(ctx, x, y, r, now, 0, 1)
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, seed: number): void {
  const bob = 1 + Math.sin(now * 3 + seed) * 0.04
  const rr = r * bob
  ctx.save()
  ctx.fillStyle = 'rgba(0, 6, 14, 0.35)'
  ctx.beginPath()
  ctx.ellipse(x + 2, y + 3, rr, rr * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.1, x, y, rr)
  g.addColorStop(0, '#fff7cf')
  g.addColorStop(0.35, '#ffd451')
  g.addColorStop(0.8, '#d4921b')
  g.addColorStop(1, '#8c5a0e')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, rr, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 240, 180, 0.65)'
  ctx.lineWidth = rr * 0.1
  ctx.beginPath()
  ctx.arc(x, y, rr * 0.62, 0, Math.PI * 2)
  ctx.stroke()
  // Specular sweep crossing the face every couple of seconds.
  const phase = ((now * 0.45 + seed * 0.137) % 1) * 3 - 1
  ctx.beginPath()
  ctx.arc(x, y, rr, 0, Math.PI * 2)
  ctx.clip()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.translate(x + phase * rr * 1.6, y)
  ctx.rotate(0.5)
  ctx.fillRect(-rr * 0.18, -rr * 2, rr * 0.36, rr * 4)
  ctx.restore()
}

function drawGem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, seed: number): void {
  const bob = 1 + Math.sin(now * 2.6 + seed) * 0.05
  const rr = r * bob
  ctx.save()
  ctx.fillStyle = 'rgba(0, 6, 14, 0.35)'
  ctx.beginPath()
  ctx.ellipse(x + 2, y + 4, rr * 0.9, rr * 0.6, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(x, y)
  const top = -rr
  const mid = -rr * 0.25
  const bottom = rr * 1.05
  const g = ctx.createLinearGradient(-rr, top, rr, bottom)
  g.addColorStop(0, '#d9fbff')
  g.addColorStop(0.45, '#5cc8ff')
  g.addColorStop(1, '#5a3fe0')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-rr * 0.55, top)
  ctx.lineTo(rr * 0.55, top)
  ctx.lineTo(rr, mid)
  ctx.lineTo(0, bottom)
  ctx.lineTo(-rr, mid)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.beginPath()
  ctx.moveTo(-rr * 0.55, top)
  ctx.lineTo(rr * 0.55, top)
  ctx.lineTo(rr * 0.3, mid)
  ctx.lineTo(-rr * 0.3, mid)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(230, 250, 255, 0.7)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-rr, mid)
  ctx.lineTo(rr, mid)
  ctx.moveTo(-rr * 0.3, mid)
  ctx.lineTo(0, bottom)
  ctx.lineTo(rr * 0.3, mid)
  ctx.stroke()
  const twinkle = Math.max(0, Math.sin(now * 2.2 + seed * 1.7))
  if (twinkle > 0.85) {
    const s = (twinkle - 0.85) * 40
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(rr * 0.4, top - s)
    ctx.lineTo(rr * 0.4 + s * 0.2, top)
    ctx.lineTo(rr * 0.4, top + s)
    ctx.lineTo(rr * 0.4 - s * 0.2, top)
    ctx.closePath()
    ctx.moveTo(rr * 0.4 - s, top)
    ctx.lineTo(rr * 0.4, top + s * 0.2)
    ctx.lineTo(rr * 0.4 + s, top)
    ctx.lineTo(rr * 0.4, top - s * 0.2)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function drawFish(ctx: CanvasRenderingContext2D, item: Item, now: number, size: number): void {
  const heading = Math.atan2(item.vy, item.vx)
  // Under the ice: a soft halo first, then the body slightly faded.
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const halo = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, 38)
  halo.addColorStop(0, 'rgba(255, 190, 70, 0.35)')
  halo.addColorStop(1, 'rgba(255, 190, 70, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(item.x - 38, item.y - 38, 76, 76)
  ctx.restore()
  drawFishBody(ctx, item.x, item.y, ITEM_RADIUS.fish * size, now, heading, 0.85)
}

function drawFishBody(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, heading: number, alpha: number): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.rotate(heading)
  const tail = Math.sin(now * 8) * 0.35
  const g = ctx.createLinearGradient(-r, -r * 0.5, r, r * 0.5)
  g.addColorStop(0, '#ffb238')
  g.addColorStop(0.6, '#ffe08a')
  g.addColorStop(1, '#fff6d8')
  ctx.fillStyle = '#e68a1e'
  ctx.save()
  ctx.translate(-r * 0.8, 0)
  ctx.rotate(tail)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-r * 0.7, -r * 0.5)
  ctx.lineTo(-r * 0.55, 0)
  ctx.lineTo(-r * 0.7, r * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#3a2208'
  ctx.beginPath()
  ctx.arc(r * 0.55, -r * 0.12, r * 0.08, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawHazard(ctx: CanvasRenderingContext2D, h: Hazard, now: number): void {
  ctx.save()
  ctx.fillStyle = 'rgba(0, 6, 14, 0.4)'
  ctx.beginPath()
  ctx.ellipse(h.x + 4, h.y + 6, h.radius, h.radius * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()
  if (h.kind === 'snowball') {
    const g = ctx.createRadialGradient(h.x - h.radius * 0.4, h.y - h.radius * 0.45, h.radius * 0.1, h.x, h.y, h.radius)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.6, '#d6e6f4')
    g.addColorStop(1, '#8aa6c1')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2)
    ctx.fill()
    // Rolling texture.
    ctx.clip()
    const roll = now * (Math.hypot(h.vx, h.vy) / h.radius)
    ctx.fillStyle = 'rgba(120, 150, 180, 0.35)'
    for (let i = 0; i < 6; i++) {
      const a = i * 1.7 + roll
      ctx.beginPath()
      ctx.arc(h.x + Math.cos(a) * h.radius * 0.55, h.y + Math.sin(a * 1.3) * h.radius * 0.5, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    const g = ctx.createRadialGradient(h.x - h.radius * 0.3, h.y - h.radius * 0.3, 1, h.x, h.y, h.radius)
    g.addColorStop(0, '#c4ccd4')
    g.addColorStop(1, '#4b5561')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#e0b84a'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    const a = Math.atan2(h.vy, h.vx) + now * 2
    ctx.beginPath()
    ctx.moveTo(h.x - Math.cos(a) * h.radius * 0.5, h.y - Math.sin(a) * h.radius * 0.5)
    ctx.lineTo(h.x + Math.cos(a) * h.radius * 0.5, h.y + Math.sin(a) * h.radius * 0.5)
    ctx.stroke()
  }
  ctx.restore()
}

function drawCrack(ctx: CanvasRenderingContext2D, crack: Crack, now: number): void {
  ctx.save()
  ctx.translate(crack.x, crack.y)
  // Thin-ice halo: darker water showing through.
  const pulse = 0.85 + Math.sin(now * 2 + crack.id) * 0.15
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34)
  g.addColorStop(0, `rgba(0, 4, 10, ${0.75 * pulse})`)
  g.addColorStop(1, 'rgba(0, 4, 10, 0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, 34, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [stroke, width, dx] of [
    ['rgba(0, 4, 10, 0.9)', 3.2, 0],
    ['rgba(200, 235, 255, 0.75)', 1, -1],
  ] as const) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.beginPath()
    for (const arm of crack.shape) {
      ctx.moveTo(dx, dx)
      const midX = arm.x * 0.5 + arm.y * 0.15
      const midY = arm.y * 0.5 - arm.x * 0.15
      ctx.lineTo(midX + dx, midY + dx)
      ctx.lineTo(arm.x + dx, arm.y + dx)
      ctx.moveTo(midX + dx, midY + dx)
      ctx.lineTo(midX + arm.y * 0.3 + dx, midY - arm.x * 0.3 + dx)
    }
    ctx.stroke()
  }
  ctx.restore()
}
