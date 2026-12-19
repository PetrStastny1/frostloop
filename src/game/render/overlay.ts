import { ITEM_RADIUS, TURN_RADIUS } from '../logic/config.ts'
import type { Vec } from '../logic/geometry.ts'
import { FOLLOW_ORBIT } from '../logic/steer.ts'
import type { CoachTarget } from '../logic/coach.ts'
import type { RunState } from '../logic/run.ts'
import type { Projection } from '../view/camera.ts'
import { easeOutBack, type Fx } from './fx.ts'
import { stamp } from './sprites.ts'

/**
 * The 2D layer over the 2.5D lake: effects, guides and labels drawn in screen pixels. Shapes that lie on the
 * ice are projected point by point, so circles become the right ellipses; text and sparks stay flat and crisp.
 */

export const TRAIL_COLORS = ['#7ee8ff', '#b9a3ff', '#ffd86b'] as const

export function trailColor(streak: number, colors: readonly [string, string, string] = TRAIL_COLORS): string {
  return streak >= 4 ? colors[2] : streak >= 2 ? colors[1] : colors[0]
}

export interface OverlayOptions {
  /** First run: show where the first loop goes, drawn for how the player steers. */
  guide: 'none' | 'hold' | 'follow'
  /** Follow steering: the point the finger or cursor holds, in world units. */
  target: Vec | null
  /** Hold-to-steer: the point on the ice the skater heads for; a dotted arrow on the ice points there. */
  cue?: Vec | null
  enclosed: ReadonlySet<number>
  trail: readonly [string, string, string]
  itemScale: number
  /** First runs: the coach's ghost path, pulsing target and (touch) ghost thumb; null when hidden. */
  coach?: CoachView | null
}

export interface CoachView {
  target: CoachTarget
  /** Ghost thumb in CSS px, or null (mouse: the pulsing target is where the cursor goes). */
  thumb: { x: number; y: number } | null
  /** Seconds since the last nudge (large when none). */
  nudgeAge: number
  /** 0..1 fade in. */
  alpha: number
}

function tracePolygon(ctx: CanvasRenderingContext2D, p: Projection, points: readonly Vec[], close: boolean, lift = 0): void {
  ctx.beginPath()
  for (let i = 0; i < points.length; i++) {
    const s = p.at(points[i].x, points[i].y, lift)
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  if (close) ctx.closePath()
}

/** A circle lying on the ice, as the ellipse the camera sees. */
function traceCircle(ctx: CanvasRenderingContext2D, p: Projection, cx: number, cy: number, r: number, lift = 0, rx = r, rotation = 0): void {
  const segments = Math.max(16, Math.min(48, Math.round(r / 2)))
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  ctx.beginPath()
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2
    const ex = Math.cos(a) * rx
    const ey = Math.sin(a) * r
    const s = p.at(cx + ex * cos - ey * sin, cy + ex * sin + ey * cos, lift)
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
}

/** atan2 to within ~0.005 rad: the enclosure test calls it for every trail point and treasure. */
function fastAtan2(y: number, x: number): number {
  const ax = Math.abs(x)
  const ay = Math.abs(y)
  if (ax === 0 && ay === 0) return 0
  const a = Math.min(ax, ay) / Math.max(ax, ay)
  const s = a * a
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a
  if (ay > ax) r = Math.PI / 2 - r
  if (x < 0) r = Math.PI - r
  return y < 0 ? -r : r
}

/** Signed angle the open trail (and then the skater, `tail`) sweeps around a point; near ±2π means it encloses it. */
function sweptAngle(points: readonly Vec[], tail: Vec, p: Vec): number {
  let total = 0
  let prev = fastAtan2(points[0].y - p.y, points[0].x - p.x)
  for (let i = 1; i <= points.length; i++) {
    const q = i < points.length ? points[i] : tail
    const a = fastAtan2(q.y - p.y, q.x - p.x)
    let d = a - prev
    if (d > Math.PI) d -= Math.PI * 2
    else if (d < -Math.PI) d += Math.PI * 2
    total += d
    prev = a
  }
  return total
}

const ENCLOSING = Math.PI * 1.55

/**
 * Items and cracks inside the loop being drawn (both the 3D lake and the overlay use it). Written into `into`
 * (cleared first) when given, so the per-frame caller reuses one set.
 */
export function enclosedBy(run: RunState, into = new Set<number>()): Set<number> {
  const found = into
  found.clear()
  const trail = run.trail
  if (trail.length < 24) return found
  const tail = run.skater
  let minX = tail.x
  let minY = tail.y
  let maxX = tail.x
  let maxY = tail.y
  for (const p of trail) {
    if (p.x < minX) minX = p.x
    else if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    else if (p.y > maxY) maxY = p.y
  }
  for (const item of run.items) {
    if (item.x > minX && item.x < maxX && item.y > minY && item.y < maxY && Math.abs(sweptAngle(trail, tail, item)) > ENCLOSING) found.add(item.id)
  }
  for (const crack of run.cracks) {
    if (crack.x > minX && crack.x < maxX && crack.y > minY && crack.y < maxY && Math.abs(sweptAngle(trail, tail, crack)) > ENCLOSING) found.add(crack.id)
  }
  return found
}

export function drawOverlay(ctx: CanvasRenderingContext2D, run: RunState, p: Projection, fx: Fx, now: number, dpr: number, options: OverlayOptions): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, p.width, p.height)
  for (const zone of run.zones) if (zone.kind === 'hole') drawRipple(ctx, p, zone.x, zone.y, zone.radius, now + zone.id * 0.6)
  for (const crack of run.cracks) {
    if (!options.enclosed.has(crack.id)) continue
    // The loop being drawn would sink here: a red pulse warns before it closes.
    const s = p.toScreen(crack.x, crack.y)
    ctx.save()
    ctx.globalAlpha = 0.6 + Math.sin(now * 14) * 0.4
    stamp(ctx, 'warning', s.x, s.y, 15 * s.scale, dpr)
    ctx.restore()
  }
  drawTwins(ctx, p, run, now)
  if (options.guide === 'hold' && run.loops === 0) for (const centre of run.openings) drawGuide(ctx, p, centre, TURN_RADIUS + 4, now)
  if (options.guide === 'follow' && run.loops === 0) for (const centre of openingClusters(run)) drawFollowGuide(ctx, p, centre, now)
  if (options.coach && !run.ended) drawCoach(ctx, p, run, options.coach, now)
  if (options.target && !run.ended) drawFollowTarget(ctx, p, options.target, now)
  if (options.cue && !run.ended) drawSteerCue(ctx, p, run, options.cue, now)
  drawClosingHint(ctx, p, run, now, trailColor(run.streak, options.trail))
  for (const item of run.items) {
    if (item.kind === 'relic') {
      // A slow beacon so a relic is spotted from across the lake.
      const t = (now * 0.6) % 1
      const r = ITEM_RADIUS.relic * options.itemScale
      ctx.save()
      ctx.globalAlpha = (1 - t) * 0.8
      ctx.strokeStyle = '#ffcf6a'
      ctx.lineWidth = 2.5
      traceCircle(ctx, p, item.x, item.y, r * (1.4 + t * 2.6))
      ctx.stroke()
      ctx.restore()
    }
    if (item.kind === 'gem' || item.kind === 'coin') {
      const twinkle = Math.max(0, Math.sin(now * 2.2 + item.id * 1.7))
      if (twinkle > 0.9) {
        const r = ITEM_RADIUS[item.kind] * options.itemScale
        const s = p.at(item.x + r * 0.5, item.y, r * 2.2)
        sparkle(ctx, s.x, s.y, (twinkle - 0.9) * 90 * s.scale)
      }
    }
  }
  for (const h of run.hazards) drawHazardTrail(ctx, p, h.x, h.y, h.vx, h.vy, h.radius, h.kind === 'puck')
  drawWind(ctx, p, run, now)
  drawEffects(ctx, p, fx)
  drawPopups(ctx, p, fx, dpr)
  for (const f of fx.flyers) {
    // Flyers travel in screen pixels, from where the loop closed to the coin counter.
    const { pos, scale } = fx.flyerPosition(f)
    const r = ITEM_RADIUS[f.kind] * scale * 1.15
    if (f.kind === 'fish') stamp(ctx, 'coin', pos.x, pos.y, r, dpr)
    else stamp(ctx, f.kind, pos.x, pos.y, r, dpr)
  }
}

function drawGuide(ctx: CanvasRenderingContext2D, p: Projection, centre: Vec, radius: number, now: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.lineWidth = 2.5
  ctx.setLineDash([7, 8])
  ctx.lineDashOffset = -now * 30
  ctx.shadowColor = 'rgba(20, 60, 140, 0.6)'
  ctx.shadowBlur = 4
  traceCircle(ctx, p, centre.x, centre.y, radius)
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

function drawFollowGuide(ctx: CanvasRenderingContext2D, p: Projection, centre: Vec, now: number): void {
  drawGuide(ctx, p, centre, FOLLOW_ORBIT, now)
  const pulse = (now * 0.8) % 1
  ctx.save()
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * (1 - pulse)})`
  ctx.lineWidth = 2.5
  traceCircle(ctx, p, centre.x, centre.y, 10 + pulse * 22)
  ctx.stroke()
  ctx.restore()
}

/**
 * Coach: a pulsing gold target round the chosen cluster, the ghost path (a dashed circle with chevrons running the
 * way round, and a dotted lead-in from the skater to where it joins the circle), and on touch a ghost thumb showing
 * where to hold the thumb now. No words. A nudge makes all of it bigger and brighter for a moment.
 */
function drawCoach(ctx: CanvasRenderingContext2D, p: Projection, run: RunState, coach: CoachView, now: number): void {
  const { centre, radius, side } = coach.target
  const nudge = coach.nudgeAge < 1.4 ? 1 - coach.nudgeAge / 1.4 : 0
  ctx.save()
  ctx.globalAlpha = coach.alpha
  // Target: a warm glow and rings that keep growing out of the cluster.
  const breathe = 0.5 + 0.5 * Math.sin(now * 4)
  ctx.fillStyle = `rgba(255, 206, 84, ${0.14 + 0.1 * breathe + 0.2 * nudge})`
  traceCircle(ctx, p, centre.x, centre.y, radius * (0.62 + 0.06 * breathe))
  ctx.fill()
  for (let k = 0; k < 2; k++) {
    const u = (now * 0.9 + k * 0.5) % 1
    ctx.globalAlpha = coach.alpha * (1 - u) * (0.9 + nudge * 0.1)
    ctx.strokeStyle = '#ffd25a'
    ctx.lineWidth = 3 + nudge * 2
    traceCircle(ctx, p, centre.x, centre.y, 12 + u * (radius * 0.75 + nudge * 30))
    ctx.stroke()
  }
  ctx.globalAlpha = coach.alpha
  // Ghost path: a dashed circle whose dashes run the way round.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.lineWidth = 3 + nudge * 1.5
  ctx.shadowColor = 'rgba(20, 60, 140, 0.55)'
  ctx.shadowBlur = 4
  ctx.setLineDash([10, 9])
  ctx.lineDashOffset = -side * now * 40
  traceCircle(ctx, p, centre.x, centre.y, radius)
  ctx.stroke()
  ctx.setLineDash([])
  // Three chevrons travelling round it.
  for (let k = 0; k < 3; k++) {
    const a = side * now * 1.3 + (k * Math.PI * 2) / 3
    const x = centre.x + Math.cos(a) * radius
    const y = centre.y + Math.sin(a) * radius
    // Way of travel: angle increasing for side 1.
    drawChevron(ctx, p, x, y, -Math.sin(a) * side, Math.cos(a) * side, 9 + nudge * 4)
  }
  // Lead-in: dots from the skater to where the path meets the circle.
  const s = run.skater
  const d = Math.hypot(s.x - centre.x, s.y - centre.y)
  if (d > radius + 14) {
    const base = Math.atan2(s.y - centre.y, s.x - centre.x)
    const spread = Math.acos(radius / d)
    let join = { x: 0, y: 0 }
    for (const a of [base + spread, base - spread]) {
      const q = { x: centre.x + Math.cos(a) * radius, y: centre.y + Math.sin(a) * radius }
      // The tangent point where arriving from the skater carries on the right way round.
      if ((q.x - s.x) * -Math.sin(a) * side + (q.y - s.y) * Math.cos(a) * side > 0) join = q
    }
    const length = Math.hypot(join.x - s.x, join.y - s.y)
    const ux = (join.x - s.x) / length
    const uy = (join.y - s.y) / length
    const drift = (now * 40) % 18
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = 'rgba(18, 48, 96, 0.5)'
    ctx.lineWidth = 1.2
    for (let t = 26 + drift; t < length; t += 18) {
      const at = p.at(s.x + ux * t, s.y + uy * t, 1)
      ctx.globalAlpha = coach.alpha * 0.85 * Math.min(1, (t - 26) / 14)
      ctx.beginPath()
      ctx.arc(at.x, at.y, Math.max(2, 3 * at.scale), 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }
  ctx.restore()
  if (coach.thumb) drawGhostThumb(ctx, coach.thumb.x, coach.thumb.y, now, nudge, coach.alpha)
}

/** A chevron lying on the ice at (x, y), pointing along (dx, dy). */
function drawChevron(ctx: CanvasRenderingContext2D, p: Projection, x: number, y: number, dx: number, dy: number, size: number): void {
  const a = p.toScreen(x - dx * size - dy * size * 0.8, y - dy * size + dx * size * 0.8, 1)
  const b = p.toScreen(x, y, 1)
  const c = p.toScreen(x - dx * size + dy * size * 0.8, y - dy * size - dx * size * 0.8, 1)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.stroke()
}

/** Ghost thumb: a pale fingertip with a press ripple, where the real thumb should rest now. */
function drawGhostThumb(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, nudge: number, alpha: number): void {
  const r = 17 * (1 + nudge * 0.35)
  const press = (now * 1.6) % 1
  ctx.save()
  ctx.globalAlpha = alpha * (1 - press) * 0.8
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(x, y, r + press * 22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = alpha * (0.62 + nudge * 0.3)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.strokeStyle = 'rgba(18, 48, 96, 0.55)'
  ctx.lineWidth = 2
  ctx.beginPath()
  // A fingertip seen from above: a rounded oval, a little longer than wide, with a nail.
  ctx.ellipse(x, y + r * 0.15, r * 0.82, r, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(18, 48, 96, 0.18)'
  ctx.beginPath()
  ctx.ellipse(x, y - r * 0.32, r * 0.42, r * 0.36, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawFollowTarget(ctx: CanvasRenderingContext2D, p: Projection, target: Vec, now: number): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.lineWidth = 2.5
  traceCircle(ctx, p, target.x, target.y, 12 + Math.sin(now * 6) * 1.5)
  ctx.stroke()
  ctx.restore()
}

/** Dots of the steering cue, world units: the first one clear of the skater, then this far apart. */
const CUE_START = 22
const CUE_GAP = 15
/** The cue stops short of the finger (which covers its end) and never runs longer than this. */
const CUE_MAX = 150

/**
 * Hold-to-steer cue: a short dotted line on the ice from the skater toward the finger, ending in a chevron.
 * The dots drift outward, so it reads as "this way" even while the skater is still turning to it.
 */
function drawSteerCue(ctx: CanvasRenderingContext2D, p: Projection, run: RunState, target: Vec, now: number): void {
  const s = run.skater
  const dx = target.x - s.x
  const dy = target.y - s.y
  const distance = Math.hypot(dx, dy)
  const length = Math.min(CUE_MAX, distance - 18)
  if (length < CUE_START + CUE_GAP) return
  const ux = dx / distance
  const uy = dy / distance
  const drift = (now * 30) % CUE_GAP
  ctx.save()
  // White with a thin ink rim: readable on pale ice and on snow alike.
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = 'rgba(18, 48, 96, 0.5)'
  ctx.lineWidth = 1.2
  for (let d = CUE_START + drift; d < length - 8; d += CUE_GAP) {
    const fade = Math.min(1, (d - CUE_START) / 12) * (1 - (d / length) * 0.4)
    const at = p.at(s.x + ux * d, s.y + uy * d, 1)
    ctx.globalAlpha = 0.9 * fade
    ctx.beginPath()
    ctx.arc(at.x, at.y, Math.max(2.2, 3.4 * at.scale), 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  // Chevron at the end, lying on the ice.
  const tip = { x: s.x + ux * length, y: s.y + uy * length }
  const back = 11
  const wing = 9
  const a = p.toScreen(tip.x - ux * back - uy * wing, tip.y - uy * back + ux * wing, 1)
  const b = p.toScreen(tip.x, tip.y, 1)
  const c = p.toScreen(tip.x - ux * back + uy * wing, tip.y - uy * back - ux * wing, 1)
  const width = Math.max(2.4, 3.4 * b.scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.globalAlpha = 0.45
  ctx.strokeStyle = 'rgb(18, 48, 96)'
  ctx.lineWidth = width + 2.4
  ctx.stroke()
  ctx.globalAlpha = 0.95
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = width
  ctx.stroke()
  ctx.restore()
}

/** Twin clusters share a golden dashed halo: one loop around both pays the bigger multiplier. */
function drawTwins(ctx: CanvasRenderingContext2D, p: Projection, run: RunState, now: number): void {
  for (const [a, b] of run.twins) {
    const members = run.items.filter((i) => i.cluster === a || i.cluster === b)
    const first = members.find((i) => i.cluster === a)
    const second = members.find((i) => i.cluster === b)
    if (!first || !second) continue
    let cx = 0
    let cy = 0
    for (const m of members) {
      cx += m.x
      cy += m.y
    }
    cx /= members.length
    cy /= members.length
    const angle = Math.atan2(second.y - first.y, second.x - first.x)
    let rx = 0
    let ry = 0
    for (const m of members) {
      const dx = m.x - cx
      const dy = m.y - cy
      rx = Math.max(rx, Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)))
      ry = Math.max(ry, Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle)))
    }
    const age = Math.min(1, (run.time - Math.max(0, first.bornAt)) / 0.6)
    const pulse = 0.75 + Math.sin(now * 2.4) * 0.25
    ctx.save()
    traceCircle(ctx, p, cx, cy, ry + 24, 0, rx + 26, angle)
    ctx.globalAlpha = 0.3 * age * pulse
    ctx.strokeStyle = '#ffb22e'
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.globalAlpha = 0.95 * age * pulse
    ctx.strokeStyle = '#fff3c4'
    ctx.lineWidth = 2.2
    ctx.setLineDash([4, 9])
    ctx.lineDashOffset = now * 14
    ctx.stroke()
    ctx.restore()
  }
}

/** When the head approaches an older part of the trail, mark the spot where the loop will close. */
function drawClosingHint(ctx: CanvasRenderingContext2D, p: Projection, run: RunState, now: number, colour: string): void {
  const points = run.trail
  if (points.length < 32) return
  const head = run.skater
  let nearest = Infinity
  let target: Vec | null = null
  for (let i = 0; i < points.length - 30; i++) {
    const d = Math.hypot(points[i].x - head.x, points[i].y - head.y)
    if (d < nearest) {
      nearest = d
      target = points[i]
    }
  }
  if (!target || nearest >= TURN_RADIUS * 1.6) return
  const k = 1 - nearest / (TURN_RADIUS * 1.6)
  ctx.save()
  ctx.globalAlpha = 0.4 + 0.6 * k
  ctx.strokeStyle = colour
  ctx.lineWidth = 3
  traceCircle(ctx, p, target.x, target.y, 8 + 5 * Math.sin(now * 10), 1)
  ctx.stroke()
  ctx.restore()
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

/** Motion streaks behind a hazard show where it is heading. */
function drawHazardTrail(ctx: CanvasRenderingContext2D, p: Projection, x: number, y: number, vx: number, vy: number, radius: number, puck: boolean): void {
  const speed = Math.hypot(vx, vy) || 1
  const dx = vx / speed
  const dy = vy / speed
  ctx.save()
  ctx.strokeStyle = puck ? 'rgba(255, 120, 90, 0.5)' : 'rgba(255, 255, 255, 0.75)'
  ctx.lineCap = 'round'
  ctx.lineWidth = 2.5
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * radius * 0.6
    const a = p.toScreen(x - dx * radius * 1.3 - dy * off, y - dy * radius * 1.3 + dx * off, 2)
    const b = p.toScreen(x - dx * radius * (2.6 + (i % 2)) - dy * off, y - dy * radius * (2.6 + (i % 2)) + dx * off, 2)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawRipple(ctx: CanvasRenderingContext2D, p: Projection, x: number, y: number, radius: number, now: number): void {
  const t = (now * 0.5) % 1
  ctx.save()
  ctx.strokeStyle = `rgba(190, 235, 255, ${0.6 * (1 - t)})`
  ctx.lineWidth = 1.5
  traceCircle(ctx, p, x, y, radius * (0.3 + t * 0.6), 0.5)
  ctx.stroke()
  ctx.restore()
}

/** Gust warning and push: pale streaks blowing across the lake in the wind's direction. */
function drawWind(ctx: CanvasRenderingContext2D, p: Projection, run: RunState, now: number): void {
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
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  const span = Math.hypot(width, height)
  for (let i = 0; i < 26; i++) {
    const seed = i * 97.13
    const lane = ((seed * 7.31) % 1) * span - span / 2
    const travel = ((now * 0.55 + (seed % 1)) % 1) * span * 1.4 - span * 0.7
    const cx = width / 2 + dx * travel - dy * lane
    const cy = height / 2 + dy * travel + dx * lane
    const len = 26 + (i % 4) * 12
    ctx.globalAlpha = strength * (0.35 + (i % 3) * 0.12)
    const a = p.toScreen(cx - dx * len, cy - dy * len, 18)
    const b = p.toScreen(cx, cy, 18)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.restore()
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/** Loop rims, shock rings, shattered trail, sparks and snow. The loop's fill itself is the 3D shimmer. */
function drawEffects(ctx: CanvasRenderingContext2D, p: Projection, fx: Fx): void {
  for (const f of fx.flashes) {
    const k = f.life / f.max
    ctx.save()
    tracePolygon(ctx, p, f.polygon, true, 1)
    ctx.lineJoin = 'round'
    if (f.tone === 'water') {
      ctx.strokeStyle = `rgba(160, 210, 255, ${0.7 * k})`
      ctx.lineWidth = 2.5
      ctx.stroke()
    } else if (f.tone === 'gold') {
      // The hero moment (STYLE.md): a thick glowing rim and a bright core line round the gold fill.
      ctx.globalCompositeOperation = 'lighter'
      const strength = fx.reduceFlash ? 0.35 : 1
      for (const [width, alpha] of [
        [22, 0.16],
        [10, 0.4],
      ] as const) {
        ctx.strokeStyle = `rgba(255, 180, 60, ${alpha * k * strength})`
        ctx.lineWidth = width
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = `rgba(255, 250, 230, ${k})`
      ctx.lineWidth = 2.6 + 2 * k
      ctx.stroke()
    } else {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * k})`
      ctx.lineWidth = 2 + 4 * k
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.save()
  for (const r of fx.rings) {
    const k = 1 - r.life / r.max
    const radius = r.from + (r.to - r.from) * easeOutCubic(k)
    ctx.strokeStyle = r.color
    ctx.globalAlpha = 1 - k
    ctx.lineWidth = (r.width + 0.5) * (1 - k * 0.6)
    ctx.setLineDash(r.dashed ? [6, 7] : [])
    traceCircle(ctx, p, r.x, r.y, radius, 1)
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.globalAlpha = 1
  for (const s of fx.shards) {
    const k = s.life / s.max
    const cx = (s.a.x + s.b.x) / 2
    const cy = (s.a.y + s.b.y) / 2
    const c = Math.cos(s.rot)
    const sn = Math.sin(s.rot)
    const ax = (s.a.x - cx) * c - (s.a.y - cy) * sn + cx
    const ay = (s.a.x - cx) * sn + (s.a.y - cy) * c + cy
    const a = p.toScreen(ax, ay, 4)
    const b = p.toScreen(2 * cx - ax, 2 * cy - ay, 4)
    ctx.strokeStyle = s.color
    ctx.globalAlpha = k
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  for (const particle of fx.particles) {
    const k = particle.life / particle.max
    const at = p.at(particle.x, particle.y, particle.kind === 'spark' ? 14 : 3)
    const size = particle.size * at.scale * 1.15
    ctx.globalAlpha = Math.min(1, k * 1.5)
    ctx.fillStyle = particle.color
    if (particle.kind === 'spark') {
      // Four-point star glint, rotated by hand (no save/translate/rotate/restore per spark).
      const s = size * (0.6 + k)
      const c = Math.cos(particle.rot)
      const n = Math.sin(particle.rot)
      const x = at.x
      const y = at.y
      // Long arm along (c, n) and across (-n, c), short waist 0.2 of the arm.
      const lx = c * s * 2
      const ly = n * s * 2
      const wx = -n * s * 0.4
      const wy = c * s * 0.4
      ctx.beginPath()
      ctx.moveTo(x + wx * 5, y + wy * 5)
      ctx.lineTo(x + lx * 0.2, y + ly * 0.2)
      ctx.lineTo(x - wx * 5, y - wy * 5)
      ctx.lineTo(x - lx * 0.2, y - ly * 0.2)
      ctx.closePath()
      ctx.moveTo(x - lx, y - ly)
      ctx.lineTo(x + wx, y + wy)
      ctx.lineTo(x + lx, y + ly)
      ctx.lineTo(x - wx, y - wy)
      ctx.closePath()
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.arc(at.x, at.y, Math.max(1, size * (particle.kind === 'bubble' ? 1 + (1 - k) : k + 0.3)), 0, Math.PI * 2)
      ctx.fill()
      // Snow and ice spray are white on white ice: a thin blue rim lets them read.
      if (particle.kind === 'snow') {
        ctx.strokeStyle = 'rgba(40, 90, 170, 0.5)'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

/** Popup text is laid out at this size and scaled: setting `ctx.font` per popup per frame re-parses the font. */
const POPUP_BASE = 40
const POPUP_FONT = `800 ${POPUP_BASE}px ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`

function drawPopups(ctx: CanvasRenderingContext2D, p: Projection, fx: Fx, dpr: number): void {
  if (fx.popups.length === 0) return
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = POPUP_FONT
  ctx.lineWidth = POPUP_BASE * 0.2
  ctx.strokeStyle = 'rgba(20, 30, 80, 0.85)'
  ctx.lineJoin = 'round'
  for (const popup of fx.popups) {
    if (popup.delay > 0) continue
    const age = 1 - popup.life / popup.max
    const pop = age < 0.25 ? easeOutBack(age / 0.25) : 1
    const fade = age > 0.7 ? 1 - (age - 0.7) / 0.3 : 1
    const at = p.at(popup.x, popup.y, 40 + age * 30)
    const size = popup.size * pop * Math.max(0.9, Math.min(1.5, at.scale * 1.25))
    if (size <= 0.5) continue
    const k = (size / POPUP_BASE) * dpr
    ctx.setTransform(k, 0, 0, k, at.x * dpr, at.y * dpr)
    ctx.globalAlpha = Math.max(0, fade)
    ctx.strokeText(popup.text, 0, 0)
    ctx.fillStyle = popup.color
    ctx.fillText(popup.text, 0, 0)
  }
  ctx.restore()
}
