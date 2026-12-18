import { ITEM_RADIUS, TURN_RADIUS, type OutfitConfig } from '../logic/config.ts'
import { FOLLOW_ORBIT } from '../logic/steer.ts'
import type { Vec } from '../logic/geometry.ts'
import type { Crack, Hazard, Item, RunState, Zone } from '../logic/run.ts'
import { easeOutBack, type Fx } from './fx.ts'
import { relicGlyphImage } from './glyphs.ts'
import { LAKE_LOOKS, paintIce } from './lakes.ts'
import { stamp, stampCached } from './sprites.ts'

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

export const TRAIL_COLORS = ['#7ee8ff', '#b9a3ff', '#ffd86b'] as const

export function trailColor(streak: number, colors: readonly [string, string, string] = TRAIL_COLORS): string {
  return streak >= 4 ? colors[2] : streak >= 2 ? colors[1] : colors[0]
}

/** Signed angle the open trail sweeps around a point; near ±2π means the loop being drawn encloses it. */
function sweptAngle(points: readonly Vec[], p: Vec): number {
  let total = 0
  let prev = Math.atan2(points[0].y - p.y, points[0].x - p.x)
  for (let i = 1; i < points.length; i++) {
    const a = Math.atan2(points[i].y - p.y, points[i].x - p.x)
    let d = a - prev
    if (d > Math.PI) d -= Math.PI * 2
    else if (d < -Math.PI) d += Math.PI * 2
    total += d
    prev = a
  }
  return total
}

const ENCLOSING = Math.PI * 1.55

export interface SceneOptions {
  outfit: OutfitConfig
  /** Blade trail colours bought in the shop; the default frost when absent. */
  trail?: readonly [string, string, string]
  /** First run: show where the first loop goes, drawn for how the player steers. */
  guide: 'none' | 'hold' | 'follow'
  /** Follow steering: the point the finger or cursor holds, in world units. */
  target: Vec | null
  reduceMotion: boolean
}

export class Scene {
  /**
   * The ice is its own canvas element under the game canvas, positioned with CSS. It is painted once
   * per lake and size, blade scratches are cut into it as the skater moves, and nothing redraws it per frame.
   */
  private readonly iceHost: HTMLElement

  constructor(iceHost: HTMLElement) {
    this.iceHost = iceHost
  }

  private ice: HTMLCanvasElement | null = null
  private iceKey = ''
  /** Blade scratches are cut straight into the cached ice, so the lake stays one image per frame. */
  private scratchCtx: CanvasRenderingContext2D | null = null
  private lastSkater: Vec | null = null
  private flakes: { x: number; y: number; r: number; v: number; drift: number }[] = []
  /** Ids of items and cracks inside the loop being drawn, refreshed every few frames. */
  private enclosed = new Set<number>()
  private frame = 0

  private placeIce(run: RunState, view: View): void {
    if (!this.ice) return
    const style = this.ice.style
    style.left = `${view.offsetX}px`
    style.top = `${view.offsetY}px`
    style.width = `${run.setup.width * view.scale}px`
    style.height = `${run.setup.height * view.scale}px`
  }

  prepare(run: RunState, view: View): void {
    const { width, height, lake } = run.setup
    const pxScale = view.scale * view.dpr
    const key = `${lake.id}:${width}:${height}:${pxScale.toFixed(3)}`
    if (key === this.iceKey) return
    this.iceKey = key
    this.ice = paintIce(lake.id, width, height, pxScale, 9301 + width)
    this.ice.className = 'ice'
    this.iceHost.replaceChildren(this.ice)
    document.body.style.background = LAKE_LOOKS[lake.id].outside
    this.scratchCtx = this.ice.getContext('2d')
    this.scratchCtx?.setTransform(pxScale, 0, 0, pxScale, 0, 0)
    this.lastSkater = null
  }

  draw(ctx: CanvasRenderingContext2D, run: RunState, view: View, fx: Fx, now: number, options: SceneOptions): void {
    this.prepare(run, view)
    this.frame++
    if (this.frame % 3 === 0) this.updateEnclosed(run)
    const px = view.scale * view.dpr
    const size = view.itemScale
    this.placeIce(run, view)
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    ctx.clearRect(0, 0, view.width, view.height)
    // Screen shake moves both layers with one CSS transform (see main.ts), not the canvas content.
    ctx.save()
    ctx.translate(view.offsetX, view.offsetY)
    ctx.scale(view.scale, view.scale)
    this.updateScratches(run)

    for (const zone of run.zones) {
      stampCached(ctx, `zone${zone.id}:${zone.kind}:${zone.radius.toFixed(1)}`, zone.x, zone.y, zone.radius + 24, px, (c) => drawZone(c, { ...zone, x: 0, y: 0 }))
      if (zone.kind === 'hole') drawRipple(ctx, zone, now)
    }
    for (const crack of run.cracks) {
      const enclosed = this.enclosed.has(crack.id)
      const grow = Math.min(1, (run.time - crack.bornAt) / 0.5)
      if (enclosed) drawCrackWarning(ctx, crack, now)
      stampCached(ctx, `crack${crack.id}:${enclosed}`, crack.x, crack.y, 40, px, (c) => drawCrack(c, { ...crack, x: 0, y: 0 }, enclosed), grow)
    }
    drawTwins(ctx, run, now)
    if (options.guide === 'hold' && run.loops === 0) for (const centre of run.openings) drawGuide(ctx, centre, TURN_RADIUS + 4, now)
    if (options.guide === 'follow' && run.loops === 0) for (const centre of openingClusters(run)) drawFollowGuide(ctx, centre, now)
    if (options.target && !run.ended) drawFollowTarget(ctx, options.target, now)
    for (const item of run.items) if (item.kind === 'fish') drawFish(ctx, item, now, size)
    drawTrail(ctx, run, now, options.trail)
    fx.drawWorld(ctx)
    for (const item of run.items) {
      if (item.kind === 'fish') continue
      drawItem(ctx, item, run.time, now, size, px, this.enclosed.has(item.id))
    }
    for (const hazard of run.hazards) drawHazard(ctx, hazard, px)
    drawSkater(ctx, run, now, size, px, options.outfit)
    for (const f of fx.flyers) {
      const { pos, scale } = fx.flyerPosition(f)
      if (f.kind === 'fish') drawFishBody(ctx, pos.x, pos.y, ITEM_RADIUS.fish * scale * size, now, 0, 1)
      else stamp(ctx, f.kind, pos.x, pos.y, ITEM_RADIUS[f.kind] * scale * size, px)
    }
    drawWind(ctx, run, now)
    fx.drawPopups(ctx)
    ctx.restore()

    if (!options.reduceMotion) this.drawSnowfall(ctx, view, now)
  }

  private updateEnclosed(run: RunState): void {
    this.enclosed.clear()
    const trail = run.trail
    if (trail.length < 24) return
    const points = [...trail, { x: run.skater.x, y: run.skater.y }]
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const p of points) {
      minX = Math.min(minX, p.x)
      minY = Math.min(minY, p.y)
      maxX = Math.max(maxX, p.x)
      maxY = Math.max(maxY, p.y)
    }
    const within = (p: Vec) => p.x > minX && p.x < maxX && p.y > minY && p.y < maxY
    for (const item of run.items) if (within(item) && Math.abs(sweptAngle(points, item)) > ENCLOSING) this.enclosed.add(item.id)
    for (const crack of run.cracks) if (within(crack) && Math.abs(sweptAngle(points, crack)) > ENCLOSING) this.enclosed.add(crack.id)
  }

  private updateScratches(run: RunState): void {
    const ctx = this.scratchCtx
    if (!ctx) return
    const s = run.skater
    if (this.lastSkater && run.time >= s.fallenUntil && Math.hypot(s.x - this.lastSkater.x, s.y - this.lastSkater.y) < 40) {
      ctx.strokeStyle = 'rgba(230, 246, 255, 0.09)'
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

  private drawSnowfall(ctx: CanvasRenderingContext2D, view: View, now: number): void {
    if (this.flakes.length === 0) {
      for (let i = 0; i < 46; i++) {
        this.flakes.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.015 + Math.random() * 0.03, drift: Math.random() * 6 })
      }
    }
    ctx.save()
    ctx.fillStyle = '#eaf6ff'
    for (const f of this.flakes) {
      const y = (f.y + now * f.v) % 1
      const x = (f.x + Math.sin(now * 0.4 + f.drift) * 0.01 + 1) % 1
      ctx.globalAlpha = 0.22 + f.r * 0.14
      ctx.beginPath()
      ctx.arc(x * view.width, y * view.height, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

}

function drawGuide(ctx: CanvasRenderingContext2D, centre: Vec, radius: number, now: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(126, 232, 255, 0.6)'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 8])
  ctx.lineDashOffset = -now * 30
  ctx.beginPath()
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** Centres of the opening clusters still on the ice (their items are born before the clock starts). */
function openingClusters(run: RunState): Vec[] {
  const sums = new Map<number, { x: number; y: number; n: number }>()
  for (const item of run.items) {
    if (item.bornAt !== -1) continue
    const sum = sums.get(item.cluster) ?? { x: 0, y: 0, n: 0 }
    sum.x += item.x
    sum.y += item.y
    sum.n++
    sums.set(item.cluster, sum)
  }
  return [...sums.values()].map((s) => ({ x: s.x / s.n, y: s.y / s.n }))
}

/** Follow steering, first run: the circle the skater will skate and a pulsing touch spot in its middle. */
function drawFollowGuide(ctx: CanvasRenderingContext2D, centre: Vec, now: number): void {
  drawGuide(ctx, centre, FOLLOW_ORBIT, now)
  const pulse = (now * 0.8) % 1
  ctx.save()
  ctx.strokeStyle = `rgba(220, 246, 255, ${0.7 * (1 - pulse)})`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(centre.x, centre.y, 10 + pulse * 22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** Where the finger or cursor steers to: a soft ring, so the player sees what the skater is chasing. */
function drawFollowTarget(ctx: CanvasRenderingContext2D, target: Vec, now: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(220, 246, 255, 0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(target.x, target.y, 12 + Math.sin(now * 6) * 1.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** Twin clusters share a faint golden halo: one loop around both pays the bigger multiplier. */
function drawTwins(ctx: CanvasRenderingContext2D, run: RunState, now: number): void {
  for (const [a, b] of run.twins) {
    const members = run.items.filter((i) => i.cluster === a || i.cluster === b)
    if (!members.some((i) => i.cluster === a) || !members.some((i) => i.cluster === b)) continue
    let cx = 0
    let cy = 0
    for (const m of members) {
      cx += m.x
      cy += m.y
    }
    cx /= members.length
    cy /= members.length
    let rx = 0
    const first = members.find((i) => i.cluster === a)!
    const second = members.find((i) => i.cluster === b)!
    const angle = Math.atan2(second.y - first.y, second.x - first.x)
    let ry = 0
    for (const m of members) {
      const dx = m.x - cx
      const dy = m.y - cy
      rx = Math.max(rx, Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)))
      ry = Math.max(ry, Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle)))
    }
    const age = Math.min(1, (run.time - Math.max(0, first.bornAt)) / 0.6)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.globalCompositeOperation = 'lighter'
    const pulse = 0.75 + Math.sin(now * 2.4) * 0.25
    ctx.globalAlpha = 0.55 * age * pulse
    ctx.strokeStyle = 'rgba(255, 214, 110, 0.55)'
    ctx.lineWidth = 2
    ctx.setLineDash([3, 9])
    ctx.lineDashOffset = now * 14
    ctx.beginPath()
    ctx.ellipse(0, 0, rx + 26, ry + 24, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 0.18 * age * pulse
    ctx.lineWidth = 12
    ctx.stroke()
    ctx.restore()
  }
}

function drawTrail(ctx: CanvasRenderingContext2D, run: RunState, now: number, colors?: readonly [string, string, string]): void {
  const trail = run.trail
  const s = run.skater
  if (trail.length < 2) return
  const points = [...trail, { x: s.x, y: s.y }]
  const color = trailColor(run.streak, colors)
  ctx.save()
  // A soft dark bed under the glow keeps the trail readable on the lighter twilight ice.
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 8
  ctx.strokeStyle = 'rgba(4, 18, 38, 0.32)'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.stroke()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const chunks = 10
  const per = Math.ceil(points.length / chunks)
  const shimmer = 0.85 + Math.sin(now * 6) * 0.15
  for (const [width, alpha, stroke] of [
    [18, 0.1, color],
    [9, 0.3, color],
    [3, 0.95, '#ffffff'],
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
    ctx.globalAlpha = 0.3 + 0.6 * k
    ctx.strokeStyle = color
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(target.x, target.y, 7 + 5 * Math.sin(now * 10), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, simTime: number, now: number, size: number, px: number, enclosed: boolean): void {
  const stagger = (item.id % 9) * 0.035
  const age = Math.max(0, simTime - item.bornAt - stagger)
  const appear = age >= 0.35 ? 1 : Math.max(0, easeOutBack(age / 0.35))
  if (appear <= 0) return
  // Skated over without a loop: a short shake says "not like this".
  const since = simTime - item.nudgedAt
  const wobble = since < 0.45 ? Math.sin(since * 60) * 4 * (1 - since / 0.45) : 0
  const bob = 1 + Math.sin(now * 3 + item.id) * 0.04
  const r = ITEM_RADIUS[item.kind] * appear * size * bob
  const x = item.x + wobble
  if (enclosed) {
    // Inside the loop being drawn: a warm ring promises the catch before it closes.
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.75)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, item.y, r + 5 + Math.sin(now * 12) * 1.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (item.kind === 'fish') return
  stamp(ctx, item.kind, x, item.y, r, px)
  if (item.kind === 'relic' && item.relic) {
    const glyph = relicGlyphImage(item.relic)
    if (glyph) {
      const g = r * 1.15
      ctx.save()
      ctx.translate(x, item.y)
      ctx.rotate(-0.18)
      ctx.drawImage(glyph, -g / 2, -g / 2, g, g)
      ctx.restore()
    }
    // A slow beacon so a relic is spotted from across the lake.
    const t = (now * 0.6) % 1
    ctx.save()
    ctx.globalAlpha = (1 - t) * 0.6
    ctx.strokeStyle = '#ffd58a'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(x, item.y, r * (1.4 + t * 2.4), 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (item.kind === 'gem') {
    const twinkle = Math.max(0, Math.sin(now * 2.2 + item.id * 1.7))
    if (twinkle > 0.85) sparkle(ctx, x + r * 0.4, item.y - r, (twinkle - 0.85) * 40)
  }
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(x, y - s)
  ctx.lineTo(x + s * 0.2, y)
  ctx.lineTo(x, y + s)
  ctx.lineTo(x - s * 0.2, y)
  ctx.closePath()
  ctx.moveTo(x - s, y)
  ctx.lineTo(x, y + s * 0.2)
  ctx.lineTo(x + s, y)
  ctx.lineTo(x, y - s * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawFish(ctx: CanvasRenderingContext2D, item: Item, now: number, size: number): void {
  const heading = Math.atan2(item.vy, item.vx)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const halo = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, 42)
  halo.addColorStop(0, 'rgba(255, 180, 60, 0.4)')
  halo.addColorStop(1, 'rgba(255, 180, 60, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(item.x - 42, item.y - 42, 84, 84)
  ctx.restore()
  drawFishBody(ctx, item.x, item.y, ITEM_RADIUS.fish * size, now, heading, 0.85)
}

export function drawFishBody(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number, heading: number, alpha: number): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.rotate(heading)
  const tail = Math.sin(now * 8) * 0.35
  ctx.fillStyle = '#e8891c'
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
  const g = ctx.createLinearGradient(-r, 0, r, 0)
  g.addColorStop(0, '#ffb238')
  g.addColorStop(0.6, '#ffe08a')
  g.addColorStop(1, '#fff6d8')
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

function drawHazard(ctx: CanvasRenderingContext2D, h: Hazard, px: number): void {
  // Motion streaks behind the hazard show where it is heading.
  const speed = Math.hypot(h.vx, h.vy)
  const dx = h.vx / speed
  const dy = h.vy / speed
  ctx.save()
  ctx.strokeStyle = h.kind === 'puck' ? 'rgba(255, 150, 120, 0.25)' : 'rgba(230, 245, 255, 0.18)'
  ctx.lineCap = 'round'
  ctx.lineWidth = 2
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * h.radius * 0.6
    ctx.beginPath()
    ctx.moveTo(h.x - dx * h.radius * 1.3 - dy * off, h.y - dy * h.radius * 1.3 + dx * off)
    ctx.lineTo(h.x - dx * h.radius * (2.6 + (i % 2)) - dy * off, h.y - dy * h.radius * (2.6 + (i % 2)) + dx * off)
    ctx.stroke()
  }
  ctx.restore()
  stamp(ctx, h.kind, h.x, h.y, h.radius, px)
}

function drawRipple(ctx: CanvasRenderingContext2D, zone: Zone, now: number): void {
  const t = (now * 0.5 + zone.id * 0.3) % 1
  ctx.strokeStyle = `rgba(160, 220, 255, ${0.35 * (1 - t)})`
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(zone.x, zone.y, zone.radius * (0.3 + t * 0.6), 0, Math.PI * 2)
  ctx.stroke()
}

function drawZone(ctx: CanvasRenderingContext2D, zone: Zone): void {
  ctx.save()
  if (zone.kind === 'drift') {
    // A soft snow mound: brighter centre, wind-carved rim.
    const g = ctx.createRadialGradient(zone.x - zone.radius * 0.2, zone.y - zone.radius * 0.25, zone.radius * 0.1, zone.x, zone.y, zone.radius)
    g.addColorStop(0, 'rgba(245, 250, 255, 0.55)')
    g.addColorStop(0.7, 'rgba(210, 230, 250, 0.32)')
    g.addColorStop(1, 'rgba(210, 230, 250, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.lineWidth = 1.2
    for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      ctx.arc(zone.x + 6, zone.y + 4, zone.radius * (0.45 + k * 0.17), -2.4, -0.6)
      ctx.stroke()
    }
  } else {
    // Open water in a fishing hole, ringed by broken ice.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
    ctx.beginPath()
    ctx.arc(zone.x + 2, zone.y + 3, zone.radius + 6, 0, Math.PI * 2)
    ctx.fill()
    const g = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, zone.radius)
    g.addColorStop(0, '#02060c')
    g.addColorStop(0.8, '#06182a')
    g.addColorStop(1, '#2b5a7c')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(230, 248, 255, 0.85)'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(zone.x, zone.y, zone.radius + 1, 0, Math.PI * 2)
    ctx.stroke()
    // A red-tipped fishing flag so the hole reads as a hazard at a glance.
    ctx.strokeStyle = '#c9d6e2'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(zone.x + zone.radius + 4, zone.y)
    ctx.lineTo(zone.x + zone.radius + 4, zone.y - 18)
    ctx.stroke()
    ctx.fillStyle = '#ff6b4a'
    ctx.beginPath()
    ctx.moveTo(zone.x + zone.radius + 4, zone.y - 18)
    ctx.lineTo(zone.x + zone.radius + 14, zone.y - 14)
    ctx.lineTo(zone.x + zone.radius + 4, zone.y - 10)
    ctx.fill()
  }
  ctx.restore()
}

function drawCrackWarning(ctx: CanvasRenderingContext2D, crack: Crack, now: number): void {
  // The loop being drawn would sink here: warn before it closes.
  const warn = 0.6 + Math.sin(now * 14) * 0.4
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = warn
  stamp(ctx, 'warning', crack.x, crack.y, 15, 2)
  ctx.restore()
}

function drawCrack(ctx: CanvasRenderingContext2D, crack: Crack, enclosed: boolean): void {
  ctx.save()
  ctx.translate(crack.x, crack.y)
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 38)
  g.addColorStop(0, 'rgba(0, 3, 8, 0.8)')
  g.addColorStop(1, 'rgba(0, 3, 8, 0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, 38, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [stroke, width, dx] of [
    ['rgba(0, 3, 8, 0.95)', 3.4, 0],
    [enclosed ? 'rgba(255, 140, 120, 0.95)' : 'rgba(205, 238, 255, 0.8)', 1.1, -1],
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

/** Gust warning and push: pale streaks blowing across the lake in the wind's direction. */
function drawWind(ctx: CanvasRenderingContext2D, run: RunState, now: number): void {
  const gust = run.gust
  if (!gust) return
  const { width, height } = run.setup
  const t = run.time
  const strength = t < gust.startAt ? ((t - gust.warnAt) / (gust.startAt - gust.warnAt)) * 0.5 : t < gust.endAt ? 1 - ((t - gust.startAt) / (gust.endAt - gust.startAt)) * 0.6 : 0
  if (strength <= 0) return
  const dx = Math.cos(gust.angle)
  const dy = Math.sin(gust.angle)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(225, 245, 255, 1)'
  ctx.lineWidth = 1.4
  const span = Math.hypot(width, height)
  for (let i = 0; i < 26; i++) {
    const seed = i * 97.13
    const lane = ((seed * 7.31) % 1) * span - span / 2
    const travel = ((now * 0.55 + (seed % 1)) % 1) * span * 1.4 - span * 0.7
    const cx = width / 2 + dx * travel - dy * lane
    const cy = height / 2 + dy * travel + dx * lane
    const len = 26 + (i % 4) * 12
    ctx.globalAlpha = strength * (0.18 + (i % 3) * 0.08)
    ctx.beginPath()
    ctx.moveTo(cx - dx * len, cy - dy * len)
    ctx.lineTo(cx, cy)
    ctx.stroke()
  }
  ctx.restore()
}

/** The skater seen from above, in the chosen outfit; also used for outfit previews in the shop. */
export function drawSkaterFigure(ctx: CanvasRenderingContext2D, outfit: OutfitConfig, heading: number, turning: number, now: number, fallen: boolean): void {
  ctx.save()
  ctx.rotate(heading + Math.PI / 2)
  ctx.transform(1, 0, turning * 0.18, 1, 0, 0)
  ctx.scale(1.5, 1.5)
  // Blades and a stride: the legs push out in turn.
  const stride = fallen ? 0 : Math.sin(now * 9)
  ctx.strokeStyle = '#e6eef6'
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  for (const [x, phase] of [
    [-4.5, stride],
    [4.5, -stride],
  ] as const) {
    ctx.beginPath()
    ctx.moveTo(x + phase * 1.2, -8 + phase * 2)
    ctx.lineTo(x + phase * 2.2, 9 + phase * 2)
    ctx.stroke()
  }
  ctx.fillStyle = outfit.coat[1]
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * 11, stride * side * 2.5, 3.4, 6, side * 0.35, 0, Math.PI * 2)
    ctx.fill()
  }
  const coat = ctx.createLinearGradient(-10, -8, 10, 8)
  coat.addColorStop(0, outfit.coat[0])
  coat.addColorStop(1, outfit.coat[1])
  ctx.fillStyle = coat
  ctx.beginPath()
  ctx.ellipse(0, 1, 10, 8, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(160, 230, 255, 0.55)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.ellipse(0, 1, 10, 8, 0, -2.6, -0.6)
  ctx.stroke()
  ctx.fillStyle = '#f2ede6'
  ctx.beginPath()
  ctx.arc(0, -2, 5.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = outfit.hat
  ctx.beginPath()
  ctx.arc(0, -2.6, 4.6, Math.PI * 0.9, Math.PI * 2.1)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, -3.6, 2.2, 0, Math.PI * 2)
  ctx.fill()
  // Scarf tail flutters behind.
  ctx.strokeStyle = outfit.scarf
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-2, 5)
  ctx.quadraticCurveTo(-6 + Math.sin(now * 12) * 2, 13, -3 + Math.sin(now * 9) * 3, 21)
  ctx.stroke()
  ctx.restore()
}

function drawSkater(ctx: CanvasRenderingContext2D, run: RunState, now: number, size: number, px: number, outfit: OutfitConfig): void {
  const s = run.skater
  const fallen = run.time < s.fallenUntil
  ctx.save()
  ctx.translate(s.x, s.y)
  ctx.fillStyle = 'rgba(0, 4, 10, 0.45)'
  ctx.beginPath()
  ctx.ellipse(4 * size, 6 * size, 17 * size, 12 * size, 0, 0, Math.PI * 2)
  ctx.fill()
  // A faint cold glow under the skater keeps them readable on the darkest lakes.
  stamp(ctx, 'glow', 0, 0, 11 * size, px)
  if (fallen && Math.floor(now * 12) % 2 === 0) ctx.globalAlpha = 0.6
  ctx.scale(size, size)
  const spin = fallen ? (s.fallenUntil - run.time) * 9 : 0
  drawSkaterFigure(ctx, outfit, s.heading + spin, s.turning, now, fallen)
  ctx.restore()
}
