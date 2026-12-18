import type { Vec } from '../logic/geometry.ts'

/**
 * The 2.5D view of the flat lake: a perspective camera tilted over the ice. The rules stay in 2D world units
 * (x right, y towards the player); this module only maps them to the screen and back, with no DOM or WebGL,
 * so pointer input, the overlay and the WebGL scene all share one camera.
 *
 * 3D axes as in three.js: X = x - width / 2, Y = height above the ice, Z = y - height / 2.
 */

export interface CameraPose {
  /** Point on the ice the camera looks at, in 3D (lake centre is 0, 0). */
  tx: number
  tz: number
  distance: number
  /** Tilt from straight down, radians. */
  pitch: number
  /** Vertical field of view, degrees. */
  fov: number
}

export interface ScreenPoint {
  x: number
  y: number
  /** CSS px per world unit at this point. */
  scale: number
  /** Distance along the view axis; larger is farther. */
  depth: number
}

/** Tilt from straight down: the brief asks for 35–45°, the mock settled on 40°. */
export const CAMERA_PITCH = (40 * Math.PI) / 180

export class Projection {
  readonly pose: CameraPose
  readonly width: number
  readonly height: number
  readonly lakeWidth: number
  readonly lakeHeight: number
  /** Eye position in 3D. */
  readonly eye: readonly [number, number, number]
  private readonly tanV: number
  private readonly tanH: number
  private readonly fwd: readonly [number, number, number]
  private readonly up: readonly [number, number, number]

  constructor(pose: CameraPose, screen: { width: number; height: number }, lake: { width: number; height: number }) {
    this.pose = pose
    this.width = screen.width
    this.height = screen.height
    this.lakeWidth = lake.width
    this.lakeHeight = lake.height
    const c = Math.cos(pose.pitch)
    const s = Math.sin(pose.pitch)
    this.eye = [pose.tx, pose.distance * c, pose.tz + pose.distance * s]
    this.fwd = [0, -c, -s]
    this.up = [0, s, -c]
    this.tanV = Math.tan((pose.fov * Math.PI) / 360)
    this.tanH = this.tanV * (screen.width / screen.height)
  }

  /** World point (game units) at `lift` units above the ice to CSS px. */
  toScreen(x: number, y: number, lift = 0): ScreenPoint {
    const vx = x - this.lakeWidth / 2 - this.eye[0]
    const vy = lift - this.eye[1]
    const vz = y - this.lakeHeight / 2 - this.eye[2]
    const depth = vx * this.fwd[0] + vy * this.fwd[1] + vz * this.fwd[2]
    const cy = vy * this.up[1] + vz * this.up[2]
    const ndcX = vx / (depth * this.tanH)
    const ndcY = cy / (depth * this.tanV)
    return { x: ((ndcX + 1) / 2) * this.width, y: ((1 - ndcY) / 2) * this.height, scale: this.height / (2 * this.tanV * depth), depth }
  }

  /** CSS px to the point on the ice under it (game units); null above the horizon. */
  toWorld(sx: number, sy: number): Vec | null {
    const ndcX = (sx / this.width) * 2 - 1
    const ndcY = 1 - (sy / this.height) * 2
    const dx = this.fwd[0] + ndcX * this.tanH
    const dy = this.fwd[1] + this.up[1] * ndcY * this.tanV
    const dz = this.fwd[2] + this.up[2] * ndcY * this.tanV
    if (dy >= 0) return null
    const t = -this.eye[1] / dy
    return { x: this.eye[0] + dx * t + this.lakeWidth / 2, y: this.eye[2] + dz * t + this.lakeHeight / 2 }
  }

  withTarget(tz: number): Projection {
    return new Projection({ ...this.pose, tz }, { width: this.width, height: this.height }, { width: this.lakeWidth, height: this.lakeHeight })
  }
}

/** Screen band the lake is framed in, CSS px from each edge. */
export interface Band {
  top: number
  bottom: number
  side: number
}

export interface CameraFit {
  base: Projection
  /** Camera target range along Z; equal ends mean a still camera. */
  tzMin: number
  tzMax: number
  /** Touch: the skater is kept between these screen heights (CSS px) while the lake allows it. */
  followTop: number
  followBottom: number
}

export interface FitOptions {
  screen: { width: number; height: number }
  lake: { width: number; height: number }
  band: Band
  fov: number
  /** True: the whole lake stays in the band and the camera holds still (desktop, title). */
  whole: boolean
  /** Touch: lowest screen height (fraction) for the skater, so the thumb below never covers them. */
  followBottom?: number
  followTop?: number
  /** Touch: highest the near edge of the lake rises (fraction) once the camera has run out of lake. */
  nearEdge?: number
  /** With `whole`: where spare height goes. Bottom leaves the sky and far shore room above the lake. */
  align?: 'centre' | 'bottom'
}

/** Touch follow band (fractions of the screen height) the skater is kept in while the lake allows it. */
export const FOLLOW_TOP = 0.36
export const FOLLOW_BOTTOM = 0.5
/** At the near end of the lake the camera stops with the near edge this high, the thumb zone below it. */
export const NEAR_EDGE = 0.62

/** Snowy shore kept in view past the lake edges, world units. */
const SHORE = 6

function solve(f: (v: number) => number, target: number, lo: number, hi: number): number {
  // f increases with v.
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) < target) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Places the camera so the lake fills the band: full width always, full depth when `whole`. */
export function fitCamera(options: FitOptions): CameraFit {
  const { screen, lake, band, fov } = options
  const make = (distance: number, tz: number) => new Projection({ tx: 0, tz, distance, pitch: CAMERA_PITCH, fov }, screen, lake)
  const near = lake.height + SHORE
  const far = -SHORE
  // Width: the near corners are the widest on screen.
  const widthFits = (d: number) => {
    const p = make(d, 0)
    return p.toScreen(-SHORE, near).x >= band.side && p.toScreen(lake.width + SHORE, near).x <= screen.width - band.side
  }
  const bandHeight = screen.height - band.top - band.bottom
  const depthSpan = (d: number) => {
    const p = make(d, 0)
    return p.toScreen(lake.width / 2, near).y - p.toScreen(lake.width / 2, far).y
  }
  let lo = 50
  let hi = 20000
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const ok = widthFits(mid) && (!options.whole || depthSpan(mid) <= bandHeight)
    if (ok) hi = mid
    else lo = mid
  }
  const distance = hi
  // Moving the target towards the player (larger tz) moves everything up on screen.
  const yAt = (worldY: number) => (tz: number) => -make(distance, tz).toScreen(lake.width / 2, worldY).y
  const span = lake.height * 2
  const farAtTop = solve(yAt(far), -band.top, -span, span)
  if (options.whole) {
    const nearAtBottom = solve(yAt(near), -(screen.height - band.bottom), -span, span)
    const tz = options.align === 'bottom' ? nearAtBottom : (farAtTop + nearAtBottom) / 2
    return { base: make(distance, tz), tzMin: tz, tzMax: tz, followTop: 0, followBottom: screen.height }
  }
  // Hold-to-steer: the skater stays a little above the middle, so a thumb anywhere below or beside him gives a
  // clear direction and the camera carries him on before he reaches it.
  const followBottom = screen.height * (options.followBottom ?? FOLLOW_BOTTOM)
  const followTop = Math.min(followBottom, Math.max(band.top + 40, screen.height * (options.followTop ?? FOLLOW_TOP)))
  // The camera never shows more than the shore past the far edge, and stops once the near edge is at nearEdge.
  const nearAtFollow = solve(yAt(near), -Math.max(followBottom, screen.height * (options.nearEdge ?? NEAR_EDGE)), -span, span)
  // At rest the far shore sits under the HUD; the camera only ever moves on towards the player.
  return { base: make(distance, farAtTop), tzMin: farAtTop, tzMax: Math.max(farAtTop, nearAtFollow), followTop, followBottom }
}

/** Camera target that keeps the skater between followTop and followBottom, within the fit's range. */
export function followTarget(fit: CameraFit, current: number, skater: Vec): number {
  if (fit.tzMin === fit.tzMax) return fit.tzMin
  const reach = fit.base.lakeHeight
  const negY = (tz: number) => -fit.base.withTarget(tz).toScreen(skater.x, skater.y).y
  const y = -negY(current)
  let next = current
  if (y > fit.followBottom) next = solve(negY, -fit.followBottom, fit.tzMin - reach, fit.tzMax + reach)
  else if (y < fit.followTop) next = solve(negY, -fit.followTop, fit.tzMin - reach, fit.tzMax + reach)
  return Math.min(fit.tzMax, Math.max(fit.tzMin, next))
}
