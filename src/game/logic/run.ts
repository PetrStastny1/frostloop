import {
  CATCH_MARGIN,
  DRIFT_SLOW,
  FALL_SECONDS,
  ITEM_RADIUS,
  ITEM_VALUE,
  RELIC_APPEARS_AT,
  SKATER_RADIUS,
  TRAIL_SPACING,
  TURN_RADIUS,
  multiplierFor,
  type HazardKind,
  type HazardSpec,
  type ItemKind,
  type LakeConfig,
} from './config.ts'
import { circleTouchesPolygon, distanceToSegment, pointInPolygon, polygonCentroid, segmentIntersection, type Vec } from './geometry.ts'
import { createRng } from './rng.ts'
import { sweepAround } from './coach.ts'
import { FOLLOW_ORBIT, aimTurn, angleBetween, followTurn } from './steer.ts'

export const STEP = 1 / 60
const NEAR_MISS_MARGIN = 12
const NEAR_MISS_COOLDOWN = 1.2
const MAX_STEPS_PER_FRAME = 8
const TWIN_CHANCE = 0.45
const TWIN_GAP = 100
const PASS_OVER_COOLDOWN = 1.5
/** Opening clusters sit just outside the tightest circle, so they never overlap the waiting skater. */
const OPENING_OFFSET = TURN_RADIUS + 10
const OPENING_SPACING = 22
/** Edge cracks sit outside the tightest circle around their cluster: a neat loop is safe, a sloppy one sinks. */
const EDGE_CRACK_DISTANCE = [66, 76] as const
const MAX_CRACKS = 6
const CRACK_CLEARANCE = 85
const WIND_WARNING = 1.2
/** Tutorial: a drag within this angle (radians) of an opening cluster counts as heading for it. */
const TUTORIAL_AIM_CONE = 1.2
/** Tutorial: seconds after which the first loop is led round the coins whatever the thumb does. */
const TUTORIAL_TAKEOVER = 2.5
/** Coached runs: a loop counts as half drawn round a cluster after this sweep (radians) within CLOSE_REACH units. */
const CLOSE_SWEEP = Math.PI * 0.7
const CLOSE_REACH = 190
/** The circle the skater keeps round a half-looped cluster: his distance, within these bounds (shorter than the base blade). */
const CLOSE_MAX_ORBIT = 92
/** Moving the finger this far (radians) back against the circle takes the steering back from the closing help. */
const CLOSE_YIELD = 1
/** Steps between checks for a half-drawn loop (0.1 s). */
const CLOSE_CHECK_STEPS = 6

export interface SteerInput {
  left: boolean
  right: boolean
  /** Follow steering: the point the finger or cursor holds, in world units. Turn buttons win over it. */
  target?: Vec
  /** Joystick steering: the heading (radians) the stick points to. Turn buttons win over it. */
  aim?: number
  /** Follow or joystick steering with the finger lifted: keep carving the current curve. */
  coast?: boolean
  /** A finger is down (drag steering with the thumb still resting): enough to start the run. */
  press?: boolean
  /**
   * Hold-to-steer on touch: the camera keeps the skater ahead of the thumb, so the target only gives the direction
   * and is never reached. The orbit help (which circles a point the skater can reach) is left out.
   */
  direct?: boolean
}

export interface Item extends Vec {
  id: number
  kind: ItemKind
  bornAt: number
  /** Sim time when the skater last skated over it without catching it. */
  nudgedAt: number
  vx: number
  vy: number
  /** Cluster the item was spawned in; -1 for single treasures. */
  cluster: number
  /** Album id for relics. */
  relic?: string
}

export interface Hazard extends Vec {
  id: number
  kind: HazardKind
  radius: number
  vx: number
  vy: number
  nearMissReadyAt: number
}

export interface Crack extends Vec {
  id: number
  radius: number
  /** Jagged outline relative to the centre, for rendering. */
  shape: Vec[]
  /** Cluster it guards; the crack heals once that cluster is gone. -1 for cracks that stay all run. */
  cluster: number
  bornAt: number
}

/** Static round areas: snowdrifts slow the skater, open fishing holes trip them. */
export interface Zone extends Vec {
  id: number
  kind: 'drift' | 'hole'
  radius: number
}

export interface Gust {
  angle: number
  /** Sim time when the warning streaks start, the push starts and the push ends. */
  warnAt: number
  startAt: number
  endAt: number
}

export interface Skater extends Vec {
  heading: number
  speed: number
  fallenUntil: number
  /** -1 (tightest left circle) .. 1 (tightest right circle). */
  turning: number
  inDrift: boolean
}

export interface RunSetup {
  lake: LakeConfig
  width: number
  height: number
  duration: number
  trailLength: number
  speed: number
  seed: number
  /** The lake's next missing album relic, or null when the album has all of this lake's relics. */
  relic: string | null
  /**
   * Follow steering help, 0..1: the share of the circle the skater draws round a still finger by itself.
   * 1 in the first runs, then it fades to 0 and the player leads the skater round a cluster. Default 0.
   */
  assist?: number
  /** First runs: until the first paying loop, a held or lifted finger leads the skater round an opening cluster. */
  tutorial?: boolean
  /**
   * Coached runs (the first few): once the player has carved half a loop round a cluster, the skater keeps
   * circling it until the loop closes, so a newcomer's first self-drawn loops land even when drawn slowly.
   */
  coach?: boolean
}

export type RunEvent =
  | { type: 'loop'; polygon: Vec[]; items: Item[]; multiplier: number; gained: number; centre: Vec; streak: number }
  | { type: 'emptyLoop'; polygon: Vec[] }
  | { type: 'collapse'; polygon: Vec[]; items: Item[]; centre: Vec }
  | { type: 'trailBreak'; trail: Vec[]; at: Vec }
  | { type: 'fall'; at: Vec; cause: 'hazard' | 'hole' }
  | { type: 'nearMiss'; at: Vec }
  | { type: 'wall'; at: Vec }
  | { type: 'spawn'; items: Item[] }
  | { type: 'hazardIn'; hazard: Hazard }
  | { type: 'passOver'; item: Item }
  | { type: 'relicIn'; item: Item }
  | { type: 'gustWarn'; gust: Gust }
  | { type: 'end' }

export interface RunState {
  setup: RunSetup
  /** The clock and the skater wait for the first steering input. */
  started: boolean
  time: number
  accumulator: number
  ended: boolean
  skater: Skater
  trail: Vec[]
  trailSpan: number
  items: Item[]
  hazards: Hazard[]
  pendingHazards: number
  cracks: Crack[]
  zones: Zone[]
  /** Cluster pairs where one bigger loop around both pays a higher multiplier. */
  twins: [number, number][]
  gust: Gust | null
  nextGustAt: number
  relicSpawned: boolean
  coins: number
  loops: number
  breaks: number
  collapses: number
  streak: number
  bestStreak: number
  bestLoop: number
  /** Loops closed before the first break or collapse. */
  cleanLoops: number
  clean: boolean
  caught: Record<ItemKind, number>
  relics: string[]
  nextId: number
  nextCluster: number
  spawnCooldown: number
  /** Centres of the tightest left and right circles from the start, each holding an opening cluster. */
  openings: Vec[]
  /** Coached runs: the cluster centre the half-drawn loop goes round, which the skater keeps circling; or null. */
  closing: Vec | null
  /** Circle radius the closing help keeps, chosen when it began. */
  closingOrbit: number
  /** Finger direction (radians) when the closing help began, NaN when no finger was down. */
  closingAim: number
  /** Counts trail restarts (loops, breaks); the help belongs to one trail. */
  trailEpoch: number
  closingEpoch: number
  /** The help stays off for the rest of the trail with this epoch after the player took the steering back. */
  vetoEpoch: number
  random: () => number
}

/**
 * Where the skater waits. On a tall phone lake this is well above the bottom edge, so a thumb resting
 * low on the screen does not cover the opening clusters beside the skater.
 */
export function startY(height: number): number {
  return Math.round(height - Math.max(110, height * 0.36))
}

export function createRun(setup: RunSetup): RunState {
  const random = createRng(setup.seed)
  const { width, height, lake } = setup
  const state: RunState = {
    setup,
    started: false,
    time: 0,
    accumulator: 0,
    ended: false,
    skater: { x: width / 2, y: startY(height), heading: -Math.PI / 2, speed: setup.speed, fallenUntil: 0, turning: 0, inDrift: false },
    trail: [],
    trailSpan: 0,
    items: [],
    hazards: [],
    pendingHazards: 0,
    cracks: [],
    zones: [],
    twins: [],
    gust: null,
    nextGustAt: lake.wind ? lake.wind.every * 0.7 : Infinity,
    relicSpawned: false,
    coins: 0,
    loops: 0,
    breaks: 0,
    collapses: 0,
    streak: 0,
    bestStreak: 0,
    bestLoop: 0,
    cleanLoops: 0,
    clean: true,
    caught: { coin: 0, gem: 0, amber: 0, orb: 0, fish: 0, relic: 0 },
    relics: [],
    nextId: 1,
    nextCluster: 1,
    spawnCooldown: 0.8,
    openings: [
      { x: width / 2 - TURN_RADIUS, y: startY(height) },
      { x: width / 2 + TURN_RADIUS, y: startY(height) },
    ],
    closing: null,
    closingOrbit: FOLLOW_ORBIT,
    closingAim: Number.NaN,
    trailEpoch: 0,
    closingEpoch: -1,
    vetoEpoch: -1,
    random,
  }
  state.trail.push({ x: state.skater.x, y: state.skater.y })
  for (let i = 0; i < lake.cracks; i++) placeCrack(state, findFreeSpot(state, 70, 170), -1)
  for (let i = 0; i < lake.drifts; i++) placeZone(state, 'drift', 42 + random() * 14)
  for (let i = 0; i < lake.holes; i++) placeZone(state, 'hole', 18 + random() * 4)
  // Whichever way the first hold turns, the tightest circle closes around a cluster: the first loop always pays.
  for (const [i, circle] of state.openings.entries()) {
    const side = i === 0 ? -1 : 1
    const centre = { x: state.skater.x + side * OPENING_OFFSET, y: circle.y }
    for (const item of spawnCluster(state, centre, 4, 'coin', OPENING_SPACING)) item.bornAt = -1
  }
  for (let i = 0; i < lake.fish; i++) spawnDrifter(state, 'fish')
  for (let i = 0; i < lake.orbs; i++) spawnDrifter(state, 'orb')
  return state
}

/** Runs fixed steps for one rendered frame; input is sampled per step from sim time. */
export function advance(state: RunState, frameSeconds: number, inputAt: (time: number) => SteerInput): RunEvent[] {
  const events: RunEvent[] = []
  state.accumulator += Math.min(frameSeconds, STEP * MAX_STEPS_PER_FRAME)
  while (state.accumulator >= STEP - 1e-9 && !state.ended) {
    state.accumulator -= STEP
    step(state, inputAt(state.time), events)
  }
  return events
}

export function step(state: RunState, input: SteerInput, events: RunEvent[]): void {
  if (state.ended) return
  if (!state.started) {
    if (!input.left && !input.right && !input.target && input.aim === undefined && !input.press) return
    state.started = true
  }
  state.time += STEP
  if (state.time >= state.setup.duration) {
    state.ended = true
    events.push({ type: 'end' })
    return
  }
  updateGust(state, events)
  if (state.closing && state.closingEpoch !== state.trailEpoch) state.closing = null
  if (state.setup.coach && !state.closing && state.vetoEpoch !== state.trailEpoch && Math.round(state.time / STEP) % CLOSE_CHECK_STEPS === 0) {
    const centre = halfLoopCentre(state)
    if (centre) {
      // Sticky until the loop closes, the trail breaks or the player takes over: the circle he is on, kept.
      state.closing = centre
      state.closingEpoch = state.trailEpoch
      state.closingOrbit = Math.max(FOLLOW_ORBIT, Math.min(CLOSE_MAX_ORBIT, Math.hypot(centre.x - state.skater.x, centre.y - state.skater.y)))
      state.closingAim = fingerDirection(state.skater, input) ?? Number.NaN
    }
  }
  moveSkater(state, input, events)
  moveHazards(state, events)
  moveDrifters(state)
  healCracks(state)
  spawnItems(state, events)
  spawnRelic(state, events)
}

/** Wind push in units per second right now; zero outside a gust. */
export function windNow(state: RunState): Vec {
  const gust = state.gust
  const wind = state.setup.lake.wind
  if (!gust || !wind || state.time < gust.startAt || state.time >= gust.endAt) return { x: 0, y: 0 }
  // Ease in and out so the push never jerks the skater.
  const k = Math.sin(((state.time - gust.startAt) / (gust.endAt - gust.startAt)) * Math.PI)
  return { x: Math.cos(gust.angle) * wind.strength * k, y: Math.sin(gust.angle) * wind.strength * k }
}

function updateGust(state: RunState, events: RunEvent[]): void {
  const wind = state.setup.lake.wind
  if (!wind) return
  if (state.gust && state.time >= state.gust.endAt) state.gust = null
  if (!state.gust && state.time >= state.nextGustAt) {
    const startAt = state.time + WIND_WARNING
    state.gust = { angle: state.random() * Math.PI * 2, warnAt: state.time, startAt, endAt: startAt + wind.duration }
    state.nextGustAt = state.time + wind.every
    events.push({ type: 'gustWarn', gust: state.gust })
  }
}

/**
 * Coached runs: the centre of the cluster near the skater that the trail already goes half round, turning the way
 * the skater turns now; null when there is none. A closed loop restarts the trail, which ends the help.
 */
export function halfLoopCentre(state: RunState): Vec | null {
  const s = state.skater
  if (state.trail.length < 8 || state.time < s.fallenUntil) return null
  const sums = new Map<number, { x: number; y: number; n: number }>()
  for (const item of state.items) {
    if (item.cluster < 0 || state.time < item.bornAt) continue
    const sum = sums.get(item.cluster) ?? { x: 0, y: 0, n: 0 }
    sum.x += item.x
    sum.y += item.y
    sum.n++
    sums.set(item.cluster, sum)
  }
  let best: Vec | null = null
  let bestSweep = CLOSE_SWEEP
  for (const sum of sums.values()) {
    const centre = { x: sum.x / sum.n, y: sum.y / sum.n }
    const d = Math.hypot(centre.x - s.x, centre.y - s.y)
    if (d > CLOSE_REACH) continue
    // The circle the skater would keep must stay on the ice; against the shore he would only grind along it.
    const room = Math.max(FOLLOW_ORBIT, Math.min(CLOSE_MAX_ORBIT, d)) + SKATER_RADIUS
    const { width, height } = state.setup
    if (centre.x < room || centre.y < room || centre.x > width - room || centre.y > height - room) continue
    const sweep = sweepAround(state, centre)
    // Only the way the skater is turning now: a player turning away has changed their mind.
    if (s.turning !== 0 && Math.sign(sweep) !== Math.sign(s.turning)) continue
    if (Math.abs(sweep) >= bestSweep) {
      bestSweep = Math.abs(sweep)
      best = centre
    }
  }
  return best
}

/** Direction (radians) from the skater to where the finger or stick points; null when nothing is held. */
function fingerDirection(s: Skater, input: SteerInput): number | null {
  if (input.target) return Math.atan2(input.target.y - s.y, input.target.x - s.x)
  return input.aim ?? null
}

/** Centre of the opening cluster nearest to `from` that still has treasures, or null when both are gone. */
export function openingCentre(state: RunState, from: Vec): Vec | null {
  const sums = new Map<number, { x: number; y: number; n: number }>()
  for (const item of state.items) {
    if (item.bornAt !== -1) continue
    const sum = sums.get(item.cluster) ?? { x: 0, y: 0, n: 0 }
    sum.x += item.x
    sum.y += item.y
    sum.n++
    sums.set(item.cluster, sum)
  }
  let best: Vec | null = null
  for (const sum of sums.values()) {
    const centre = { x: sum.x / sum.n, y: sum.y / sum.n }
    if (!best || Math.hypot(centre.x - from.x, centre.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y)) best = centre
  }
  return best
}

function turnFor(state: RunState, input: SteerInput): number {
  const s = state.skater
  if (input.left !== input.right) return input.left ? -1 : 1
  // Tutorial: wherever the finger rests, after a tap, when the thumb drags roughly towards the coins, and in any
  // case after a few seconds without a loop, the first loop goes round an opening cluster.
  if (state.setup.tutorial && state.loops === 0 && (input.target || input.coast || input.press || input.aim !== undefined)) {
    const guide = openingCentre(state, input.target ?? s)
    if (guide) {
      const towards = input.aim === undefined || Math.abs(angleBetween(input.aim, Math.atan2(guide.y - s.y, guide.x - s.x))) < TUTORIAL_AIM_CONE
      if (towards || state.time > TUTORIAL_TAKEOVER) return followTurn(s, guide, s.turning, STEP, FOLLOW_ORBIT)
    }
  }
  // Coached runs: half a loop round a cluster is finished by itself, at the distance the player chose.
  if (state.closing && (input.target || input.coast || input.aim !== undefined)) {
    const turn = followTurn(s, state.closing, s.turning, STEP, state.closingOrbit)
    const wanted = fingerDirection(s, input)
    // The player takes the steering back by putting a finger down, or by moving it back against the circle.
    const way = Math.sign(turn) || 1
    const back = wanted === null ? 0 : Number.isNaN(state.closingAim) ? Infinity : -angleBetween(state.closingAim, wanted) * way
    if (back < CLOSE_YIELD) {
      // Follow a finger that moves on round the circle, so only a move back against it counts.
      if (wanted !== null && back < 0) state.closingAim = wanted
      return turn
    }
    state.closing = null
    state.vetoEpoch = state.trailEpoch
  }
  if (input.target) return followTurn(s, input.target, s.turning, STEP, input.direct ? 0 : FOLLOW_ORBIT * Math.max(0, Math.min(1, state.setup.assist ?? 0)))
  if (input.aim !== undefined) return aimTurn(s.heading, input.aim, s.turning, STEP)
  return input.coast ? s.turning : 0
}

function moveSkater(state: RunState, input: SteerInput, events: RunEvent[]): void {
  const s = state.skater
  const { width, height } = state.setup
  const fallen = state.time < s.fallenUntil
  s.inDrift = state.zones.some((z) => z.kind === 'drift' && Math.hypot(z.x - s.x, z.y - s.y) < z.radius)
  const speed = (fallen ? s.speed * 0.25 : s.speed) * (s.inDrift ? DRIFT_SLOW : 1)
  s.turning = fallen ? 0 : turnFor(state, input)
  s.heading += (s.turning * s.speed * STEP) / TURN_RADIUS
  const wind = windNow(state)
  s.x += (Math.cos(s.heading) * speed + wind.x) * STEP
  s.y += (Math.sin(s.heading) * speed + wind.y) * STEP

  let bounced = false
  if (s.x < SKATER_RADIUS || s.x > width - SKATER_RADIUS) {
    s.x = Math.max(SKATER_RADIUS, Math.min(width - SKATER_RADIUS, s.x))
    s.heading = Math.PI - s.heading
    bounced = true
  }
  if (s.y < SKATER_RADIUS || s.y > height - SKATER_RADIUS) {
    s.y = Math.max(SKATER_RADIUS, Math.min(height - SKATER_RADIUS, s.y))
    s.heading = -s.heading
    bounced = true
  }
  if (bounced) events.push({ type: 'wall', at: { x: s.x, y: s.y } })

  if (fallen) return
  for (const hole of state.zones) {
    if (hole.kind !== 'hole') continue
    const d = Math.hypot(s.x - hole.x, s.y - hole.y)
    // Grazing the rim is fine; only the skater's centre over the water trips them.
    if (d >= hole.radius) continue
    // Trip at the rim and slide back out, facing away from the water.
    const away = Math.atan2(s.y - hole.y, s.x - hole.x)
    s.x = hole.x + Math.cos(away) * (hole.radius + SKATER_RADIUS)
    s.y = hole.y + Math.sin(away) * (hole.radius + SKATER_RADIUS)
    s.heading = away
    s.fallenUntil = state.time + FALL_SECONDS
    events.push({ type: 'fall', at: { x: s.x, y: s.y }, cause: 'hole' })
    breakTrail(state, events, { x: s.x, y: s.y })
    return
  }
  for (const item of state.items) {
    if (state.time - item.nudgedAt < PASS_OVER_COOLDOWN) continue
    if (Math.hypot(item.x - s.x, item.y - s.y) < SKATER_RADIUS + ITEM_RADIUS[item.kind]) {
      item.nudgedAt = state.time
      events.push({ type: 'passOver', item })
    }
  }
  const last = state.trail[state.trail.length - 1]
  if (Math.hypot(s.x - last.x, s.y - last.y) < TRAIL_SPACING) return
  const point = { x: s.x, y: s.y }
  if (!closeLoop(state, last, point, events)) {
    state.trail.push(point)
    state.trailSpan += Math.hypot(point.x - last.x, point.y - last.y)
    trimTrail(state)
  }
}

/** Returns true when the new segment closed a loop (the trail is then restarted). */
function closeLoop(state: RunState, from: Vec, to: Vec, events: RunEvent[]): boolean {
  const trail = state.trail
  for (let i = trail.length - 3; i >= 0; i--) {
    const hit = segmentIntersection(trail[i], trail[i + 1], from, to)
    if (!hit) continue
    const polygon = [hit, ...trail.slice(i + 1)]
    resolveLoop(state, polygon, events)
    state.trail = [to]
    state.trailEpoch++
    state.trailSpan = 0
    return true
  }
  return false
}

/** Items a loop of this shape would take: any part inside, with a small margin for the player's aim. */
export function itemsInside(items: readonly Item[], polygon: readonly Vec[]): Item[] {
  return items.filter((item) => circleTouchesPolygon(item, ITEM_RADIUS[item.kind] + CATCH_MARGIN, polygon))
}

function resolveLoop(state: RunState, polygon: Vec[], events: RunEvent[]): void {
  const centre = polygonCentroid(polygon)
  const inside = itemsInside(state.items, polygon)
  const crackInside = state.cracks.some((crack) => pointInPolygon(crack, polygon))
  if (crackInside) {
    state.items = state.items.filter((item) => !inside.includes(item))
    state.streak = 0
    state.collapses += 1
    state.clean = false
    events.push({ type: 'collapse', polygon, items: inside, centre })
    for (const item of inside) if (item.kind === 'fish' || item.kind === 'orb') spawnDrifter(state, item.kind)
    return
  }
  if (inside.length === 0) {
    events.push({ type: 'emptyLoop', polygon })
    return
  }
  const multiplier = multiplierFor(inside.length)
  const gained = inside.reduce((sum, item) => sum + ITEM_VALUE[item.kind], 0) * multiplier
  state.items = state.items.filter((item) => !inside.includes(item))
  state.coins += gained
  state.loops += 1
  if (state.clean) state.cleanLoops += 1
  state.streak += 1
  state.bestStreak = Math.max(state.bestStreak, state.streak)
  state.bestLoop = Math.max(state.bestLoop, inside.length)
  events.push({ type: 'loop', polygon, items: inside, multiplier, gained, centre, streak: state.streak })
  for (const item of inside) {
    state.caught[item.kind] += 1
    if (item.relic) state.relics.push(item.relic)
    if (item.kind === 'fish' || item.kind === 'orb') spawnDrifter(state, item.kind)
  }
}

function trimTrail(state: RunState): void {
  const trail = state.trail
  while (state.trailSpan > state.setup.trailLength && trail.length > 2) {
    state.trailSpan -= Math.hypot(trail[1].x - trail[0].x, trail[1].y - trail[0].y)
    trail.shift()
  }
}

function breakTrail(state: RunState, events: RunEvent[], at: Vec): void {
  const s = state.skater
  events.push({ type: 'trailBreak', trail: state.trail, at })
  state.trail = [{ x: s.x, y: s.y }]
  state.trailEpoch++
  state.trailSpan = 0
  state.streak = 0
  state.breaks += 1
  state.clean = false
}

function moveHazards(state: RunState, events: RunEvent[]): void {
  const { width, height } = state.setup
  const specs = state.setup.lake.hazards
  while (state.pendingHazards < specs.length && state.time >= specs[state.pendingHazards].appearsAt) {
    const hazard = spawnHazard(state, specs[state.pendingHazards])
    state.pendingHazards += 1
    events.push({ type: 'hazardIn', hazard })
  }
  const s = state.skater
  const wind = windNow(state)
  for (const h of state.hazards) {
    // Wind pushes rolling snowballs; heavy stones and low pucks keep their line.
    const push = h.kind === 'snowball' ? 0.6 : 0
    h.x += (h.vx + wind.x * push) * STEP
    h.y += (h.vy + wind.y * push) * STEP
    if (h.x < h.radius || h.x > width - h.radius) h.vx = -h.vx
    if (h.y < h.radius || h.y > height - h.radius) h.vy = -h.vy
    h.x = Math.max(h.radius, Math.min(width - h.radius, h.x))
    h.y = Math.max(h.radius, Math.min(height - h.radius, h.y))

    if (state.time >= s.fallenUntil && Math.hypot(h.x - s.x, h.y - s.y) < h.radius + SKATER_RADIUS) {
      s.fallenUntil = state.time + FALL_SECONDS
      h.vx = -h.vx
      h.vy = -h.vy
      events.push({ type: 'fall', at: { x: s.x, y: s.y }, cause: 'hazard' })
      breakTrail(state, events, { x: s.x, y: s.y })
      continue
    }
    const nearest = nearestTrailDistance(state.trail, h)
    if (nearest < h.radius) {
      breakTrail(state, events, { x: h.x, y: h.y })
    } else if (nearest < h.radius + NEAR_MISS_MARGIN && state.time >= h.nearMissReadyAt && state.trail.length > 4) {
      h.nearMissReadyAt = state.time + NEAR_MISS_COOLDOWN
      events.push({ type: 'nearMiss', at: { x: h.x, y: h.y } })
    }
  }
}

function nearestTrailDistance(trail: readonly Vec[], p: Vec): number {
  let best = Infinity
  for (let i = 0; i < trail.length - 1; i++) {
    best = Math.min(best, distanceToSegment(p, trail[i], trail[i + 1]))
  }
  return best
}

function moveDrifters(state: RunState): void {
  const { width, height } = state.setup
  for (const item of state.items) {
    if (item.kind !== 'fish' && item.kind !== 'orb') continue
    const wander = item.kind === 'fish' ? 0.6 : 0.35
    const turn = Math.sin(state.time * 0.7 + item.id) * wander * STEP
    const vx = item.vx * Math.cos(turn) - item.vy * Math.sin(turn)
    const vy = item.vx * Math.sin(turn) + item.vy * Math.cos(turn)
    item.vx = vx
    item.vy = vy
    item.x += item.vx * STEP
    item.y += item.vy * STEP
    const margin = 40
    if (item.x < margin || item.x > width - margin) item.vx = -item.vx
    if (item.y < margin || item.y > height - margin) item.vy = -item.vy
  }
}

/** Edge cracks heal once the cluster they guard has been taken or sunk. */
function healCracks(state: RunState): void {
  if (!state.cracks.some((c) => c.cluster >= 0)) return
  const live = new Set(state.items.map((item) => item.cluster))
  state.cracks = state.cracks.filter((c) => c.cluster < 0 || live.has(c.cluster))
}

function spawnItems(state: RunState, events: RunEvent[]): void {
  state.spawnCooldown -= STEP
  const lake = state.setup.lake
  const loose = state.items.filter((item) => item.cluster >= 0).length
  if (state.spawnCooldown > 0 || loose >= lake.itemTarget) return
  state.spawnCooldown = 0.9
  const [min, max] = lake.clusterSize
  const size = min + Math.floor(state.random() * (max - min + 1))
  const centre = findFreeSpot(state, 70, 150)
  const spawned = spawnCluster(state, centre, size, null)
  const cluster = spawned[0].cluster
  let twinAngle: number | null = null
  // Twin clusters: one bigger loop around both pays a higher multiplier, if the trail is long enough.
  if (state.random() < TWIN_CHANCE) {
    const angle = state.random() * Math.PI * 2
    const twin = { x: centre.x + Math.cos(angle) * TWIN_GAP, y: centre.y + Math.sin(angle) * TWIN_GAP }
    const { width, height } = state.setup
    const inside = twin.x > 60 && twin.x < width - 60 && twin.y > 60 && twin.y < height - 60
    if (inside && spotIsClear(state, twin)) {
      const twinItems = spawnCluster(state, twin, 3 + Math.floor(state.random() * 3), null)
      spawned.push(...twinItems)
      state.twins.push([cluster, twinItems[0].cluster])
      twinAngle = angle
    }
  }
  if (state.cracks.length < MAX_CRACKS && state.random() < lake.edgeCrackChance) {
    // Beside the cluster, never between twins: the big loop must still be possible, just not sloppy.
    const base = twinAngle === null ? state.random() * Math.PI * 2 : twinAngle + Math.PI
    const angle = base + (state.random() - 0.5) * 1.2
    const distance = EDGE_CRACK_DISTANCE[0] + state.random() * (EDGE_CRACK_DISTANCE[1] - EDGE_CRACK_DISTANCE[0])
    placeCrack(state, { x: centre.x + Math.cos(angle) * distance, y: centre.y + Math.sin(angle) * distance }, cluster)
  }
  state.twins = state.twins.filter(([a, b]) => state.items.some((i) => i.cluster === a) && state.items.some((i) => i.cluster === b))
  events.push({ type: 'spawn', items: spawned })
}

function spawnRelic(state: RunState, events: RunEvent[]): void {
  const relic = state.setup.relic
  if (relic === null || state.relicSpawned || state.time < RELIC_APPEARS_AT) return
  state.relicSpawned = true
  const spot = findFreeSpot(state, 80, 160)
  const item: Item = { id: state.nextId++, kind: 'relic', x: spot.x, y: spot.y, vx: 0, vy: 0, bornAt: state.time, nudgedAt: -Infinity, cluster: -1, relic }
  state.items.push(item)
  events.push({ type: 'relicIn', item })
}

function pickKind(state: RunState): ItemKind {
  const mix = state.setup.lake.mix
  let roll = state.random()
  for (const kind of ['gem', 'amber'] as const) {
    const chance = mix[kind] ?? 0
    if (roll < chance) return kind
    roll -= chance
  }
  return 'coin'
}

function spawnCluster(state: RunState, centre: Vec, size: number, only: ItemKind | null, spacing = 26): Item[] {
  const spawned: Item[] = []
  const cluster = state.nextCluster++
  for (let i = 0; i < size; i++) {
    // Sunflower layout keeps clusters round, so one loop can take all of them.
    const angle = i * 2.399963
    const distance = spacing * 0.62 * Math.sqrt(i + 0.4)
    const item: Item = {
      id: state.nextId++,
      kind: only ?? pickKind(state),
      x: centre.x + Math.cos(angle) * distance,
      y: centre.y + Math.sin(angle) * distance,
      vx: 0,
      vy: 0,
      bornAt: state.time,
      nudgedAt: -Infinity,
      cluster,
    }
    state.items.push(item)
    spawned.push(item)
  }
  return spawned
}

function spawnDrifter(state: RunState, kind: 'fish' | 'orb'): void {
  const spot = findFreeSpot(state, 60, 120)
  const angle = state.random() * Math.PI * 2
  const speed = kind === 'fish' ? 38 : 22
  state.items.push({
    id: state.nextId++,
    kind,
    x: spot.x,
    y: spot.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    bornAt: state.time,
    nudgedAt: -Infinity,
    cluster: -1,
  })
}

function spawnHazard(state: RunState, spec: HazardSpec): Hazard {
  const { width, height } = state.setup
  const s = state.skater
  // Enter from the edge farthest from the skater, aimed across the lake.
  const fromTop = s.y > height / 2
  const x = width * (0.2 + state.random() * 0.6)
  const y = fromTop ? spec.radius + 2 : height - spec.radius - 2
  const angle = (fromTop ? Math.PI / 2 : -Math.PI / 2) + (state.random() - 0.5) * 1.2
  const hazard: Hazard = {
    id: state.nextId++,
    kind: spec.kind,
    radius: spec.radius,
    x,
    y,
    vx: Math.cos(angle) * spec.speed,
    vy: Math.sin(angle) * spec.speed,
    nearMissReadyAt: 0,
  }
  state.hazards.push(hazard)
  return hazard
}

function placeCrack(state: RunState, at: Vec, cluster: number): void {
  const { width, height } = state.setup
  const shape: Vec[] = []
  const arms = 5 + Math.floor(state.random() * 3)
  for (let a = 0; a < arms; a++) {
    const angle = (a / arms) * Math.PI * 2 + state.random() * 0.5
    const length = 14 + state.random() * 18
    shape.push({ x: Math.cos(angle) * length, y: Math.sin(angle) * length })
  }
  const x = Math.max(30, Math.min(width - 30, at.x))
  const y = Math.max(30, Math.min(height - 30, at.y))
  state.cracks.push({ id: state.nextId++, x, y, radius: 16, shape, cluster, bornAt: state.time })
}

function placeZone(state: RunState, kind: Zone['kind'], radius: number): void {
  const spot = findFreeSpot(state, 80, 200)
  state.zones.push({ id: state.nextId++, kind, radius, x: spot.x, y: spot.y })
}

function spotIsClear(state: RunState, p: Vec): boolean {
  return (
    state.cracks.every((c) => Math.hypot(c.x - p.x, c.y - p.y) >= CRACK_CLEARANCE) &&
    state.zones.every((z) => Math.hypot(z.x - p.x, z.y - p.y) >= z.radius + 50)
  )
}

function findFreeSpot(state: RunState, margin: number, awayFromSkater: number): Vec {
  const { width, height } = state.setup
  let best: Vec = { x: width / 2, y: height / 2 }
  let bestScore = -Infinity
  for (let attempt = 0; attempt < 14; attempt++) {
    const candidate = { x: margin + state.random() * (width - margin * 2), y: margin + state.random() * (height - margin * 2) }
    const fromSkater = Math.hypot(candidate.x - state.skater.x, candidate.y - state.skater.y)
    let crowd = Infinity
    for (const other of [...state.items, ...state.cracks, ...state.zones]) {
      crowd = Math.min(crowd, Math.hypot(candidate.x - other.x, candidate.y - other.y))
    }
    // A crack or a hole inside a cluster would make it uncatchable; near its edge it is a decision.
    const score = Math.min(crowd, 160) + (fromSkater > awayFromSkater ? 200 : 0) - (spotIsClear(state, candidate) ? 0 : 1000)
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  }
  return best
}

/**
 * Turns the whole lake a quarter turn counter-clockwise when the screen flips between portrait and
 * landscape mid-run. A rigid turn keeps every cluster, crack and trail shape intact.
 */
export function rotateWorld(state: RunState): void {
  const { width, height } = state.setup
  const turnPoint = (p: Vec) => {
    const x = p.y
    p.y = width - p.x
    p.x = x
  }
  const turnVelocity = (v: { vx: number; vy: number }) => {
    const vx = v.vy
    v.vy = -v.vx
    v.vx = vx
  }
  state.setup = { ...state.setup, width: height, height: width }
  turnPoint(state.skater)
  state.skater.heading -= Math.PI / 2
  if (state.gust) state.gust.angle -= Math.PI / 2
  for (const p of state.trail) turnPoint(p)
  for (const p of state.openings) turnPoint(p)
  if (state.closing) turnPoint(state.closing)
  if (!Number.isNaN(state.closingAim)) state.closingAim -= Math.PI / 2
  for (const zone of state.zones) turnPoint(zone)
  for (const item of state.items) {
    turnPoint(item)
    turnVelocity(item)
  }
  for (const hazard of state.hazards) {
    turnPoint(hazard)
    turnVelocity(hazard)
  }
  for (const crack of state.cracks) {
    turnPoint(crack)
    for (const p of crack.shape) {
      const x = p.y
      p.y = -p.x
      p.x = x
    }
  }
}
