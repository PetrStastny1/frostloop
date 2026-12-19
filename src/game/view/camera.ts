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
  private readonly scratch: ScreenPoint = { x: 0, y: 0, scale: 1, depth: 1 }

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
    return this.project({ x: 0, y: 0, scale: 1, depth: 1 }, x, y, lift)
  }

  /**
   * As `toScreen`, written into one object the projection keeps and returns each time: for per-frame drawing loops
   * that read the point before projecting the next one, so they make no garbage.
   */
  at(x: number, y: number, lift = 0): ScreenPoint {
    return this.project(this.scratch, x, y, lift)
  }

  private project(out: ScreenPoint, x: number, y: number, lift: number): ScreenPoint {
    const vx = x - this.lakeWidth / 2 - this.eye[0]
    const vy = lift - this.eye[1]
    const vz = y - this.lakeHeight / 2 - this.eye[2]
    const depth = vx * this.fwd[0] + vy * this.fwd[1] + vz * this.fwd[2]
    const cy = vy * this.up[1] + vz * this.up[2]
    const ndcX = vx / (depth * this.tanH)
    const ndcY = cy / (depth * this.tanV)
    out.x = ((ndcX + 1) / 2) * this.width
    out.y = ((1 - ndcY) / 2) * this.height
    out.scale = this.height / (2 * this.tanV * depth)
    out.depth = depth
    return out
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

  withTarget(tz: number, tx = this.pose.tx): Projection {
    return new Projection({ ...this.pose, tx, tz }, { width: this.width, height: this.height }, { width: this.lakeWidth, height: this.lakeHeight })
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
  /** Camera target range along Z and X; equal ends mean a still camera. */
  tzMin: number
  tzMax: number
  txMin: number
  txMax: number
  /**
   * Touch: camera target minus the skater's 3D position that puts him on the anchor (a little above the middle
   * of the screen). The camera carries him toward the finger, so he never reaches it.
   */
  offset: { x: number; z: number }
}

export interface CameraTarget {
  tx: number
  tz: number
}

export interface FitOptions {
  screen: { width: number; height: number }
  lake: { width: number; height: number }
  band: Band
  fov: number
  /** True: the whole lake stays in the band and the camera holds still (desktop, title). */
  whole: boolean
  /** Touch: how much closer than the full-width fit the camera sits (1 = the whole width in view). */
  zoom?: number
  /** Touch: screen height (fraction) the skater is held at. */
  anchor?: number
  /** Touch: highest the near edge of the lake rises (fraction) once the camera has run out of lake. */
  nearEdge?: number
  /** With `whole`: where spare height goes. Bottom leaves the sky and far shore room above the lake. */
  align?: 'centre' | 'bottom'
}

/** Touch: the skater is held at this screen height (fraction), a little above the middle. */
export const ANCHOR = 0.44
/** Touch: camera this much closer than the full-width fit, so it can follow sideways as well (1.3 until LOG 74). */
export const TOUCH_ZOOM = 1.2
/** At the near end of the lake the camera stops with the near edge this high, the thumb zone below it. */
export const NEAR_EDGE = 0.62
/** At the far end the camera stops with the far shore this low, so he is not driven up under a finger there either. */
export const FAR_EDGE = 0.3
/** Sideways the camera shows at most this share of the screen width of shore past a lake edge. */
const SIDE_SHORE = 0.22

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
  const distance = options.whole ? hi : hi / (options.zoom ?? TOUCH_ZOOM)
  // Moving the target towards the player (larger tz) moves everything up on screen.
  const yAt = (worldY: number) => (tz: number) => -make(distance, tz).toScreen(lake.width / 2, worldY).y
  const span = lake.height * 2
  const farAtTop = solve(yAt(far), -band.top, -span, span)
  if (options.whole) {
    const nearAtBottom = solve(yAt(near), -(screen.height - band.bottom), -span, span)
    const tz = options.align === 'bottom' ? nearAtBottom : (farAtTop + nearAtBottom) / 2
    return { base: make(distance, tz), tzMin: tz, tzMax: tz, txMin: 0, txMax: 0, offset: { x: 0, z: 0 } }
  }
  // Hold-to-steer: the skater stays a little above the middle, so a thumb anywhere gives a clear direction and the
  // camera carries him toward it. Moving the camera moves everything on screen alike, so one offset does it.
  const rest = make(distance, 0)
  const anchorY = screen.height * (options.anchor ?? ANCHOR)
  const under = rest.toWorld(screen.width / 2, anchorY)!
  const offset = { x: -(under.x - lake.width / 2), z: -(under.y - lake.height / 2) }
  // Far end: the far shore comes down to FAR_EDGE at most. Near end: the camera stops once the near edge is at nearEdge.
  const farAtLimit = solve(yAt(far), -Math.max(band.top, Math.min(anchorY, screen.height * FAR_EDGE)), -span, span)
  const nearAtLimit = solve(yAt(near), -Math.max(anchorY, screen.height * (options.nearEdge ?? NEAR_EDGE)), -span, span)
  // Sideways: at the skater's row, no more than SIDE_SHORE of the width shows shore past either edge.
  const left = rest.toWorld(0, anchorY)!
  const right = rest.toWorld(screen.width, anchorY)!
  const visible = right.x - left.x
  const reach = Math.max(0, lake.width / 2 + SHORE - visible * (0.5 - SIDE_SHORE))
  return { base: make(distance, farAtLimit), tzMin: farAtLimit, tzMax: Math.max(farAtLimit, nearAtLimit), txMin: -reach, txMax: reach, offset }
}

/** Camera target that holds the skater on the anchor, within the fit's range (a still camera stays put). */
export function followTarget(fit: CameraFit, skater: Vec): CameraTarget {
  const lake = fit.base
  const tx = skater.x - lake.lakeWidth / 2 + fit.offset.x
  const tz = skater.y - lake.lakeHeight / 2 + fit.offset.z
  return { tx: Math.min(fit.txMax, Math.max(fit.txMin, tx)), tz: Math.min(fit.tzMax, Math.max(fit.tzMin, tz)) }
}
