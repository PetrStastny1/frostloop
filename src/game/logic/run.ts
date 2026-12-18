import {
  CATCH_MARGIN,
  FALL_SECONDS,
  ITEM_RADIUS,
  ITEM_VALUE,
  SKATER_RADIUS,
  TRAIL_SPACING,
  TURN_RADIUS,
  multiplierFor,
  type ItemKind,
  type LakeConfig,
} from './config.ts'
import { circleTouchesPolygon, distanceToSegment, pointInPolygon, polygonCentroid, segmentIntersection, type Vec } from './geometry.ts'
import { createRng } from './rng.ts'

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

export interface SteerInput {
  left: boolean
  right: boolean
}

export interface Item extends Vec {
  id: number
  kind: ItemKind
  bornAt: number
  /** Sim time when the skater last skated over it without catching it. */
  nudgedAt: number
  vx: number
  vy: number
}

export interface Hazard extends Vec {
  id: number
  kind: 'snowball' | 'stone'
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
}

export interface Skater extends Vec {
  heading: number
  speed: number
  fallenUntil: number
  turning: -1 | 0 | 1
}

export interface RunSetup {
  lake: LakeConfig
  width: number
  height: number
  duration: number
  trailLength: number
  speed: number
  seed: number
}

export type RunEvent =
  | { type: 'loop'; polygon: Vec[]; items: Item[]; multiplier: number; gained: number; centre: Vec; streak: number }
  | { type: 'emptyLoop'; polygon: Vec[] }
  | { type: 'collapse'; polygon: Vec[]; items: Item[]; centre: Vec }
  | { type: 'trailBreak'; trail: Vec[]; at: Vec }
  | { type: 'fall'; at: Vec }
  | { type: 'nearMiss'; at: Vec }
  | { type: 'wall'; at: Vec }
  | { type: 'spawn'; items: Item[] }
  | { type: 'hazardIn'; hazard: Hazard }
  | { type: 'passOver'; item: Item }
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
  coins: number
  loops: number
  breaks: number
  streak: number
  bestStreak: number
  bestLoop: number
  fishCaught: number
  nextId: number
  spawnCooldown: number
  /** Centres of the tightest left and right circles from the start, each holding an opening cluster. */
  openings: Vec[]
  random: () => number
}

export function createRun(setup: RunSetup): RunState {
  const random = createRng(setup.seed)
  const { width, height } = setup
  const state: RunState = {
    setup,
    started: false,
    time: 0,
    accumulator: 0,
    ended: false,
    skater: { x: width / 2, y: height - 110, heading: -Math.PI / 2, speed: setup.speed, fallenUntil: 0, turning: 0 },
    trail: [],
    trailSpan: 0,
    items: [],
    hazards: [],
    pendingHazards: 0,
    cracks: [],
    coins: 0,
    loops: 0,
    breaks: 0,
    streak: 0,
    bestStreak: 0,
    bestLoop: 0,
    fishCaught: 0,
    nextId: 1,
    spawnCooldown: 0.8,
    openings: [
      { x: width / 2 - TURN_RADIUS, y: height - 110 },
      { x: width / 2 + TURN_RADIUS, y: height - 110 },
    ],
    random,
  }
  state.trail.push({ x: state.skater.x, y: state.skater.y })
  placeCracks(state)
  // Whichever way the first hold turns, the tightest circle closes around a cluster: the first loop always pays.
  for (const [i, circle] of state.openings.entries()) {
    const side = i === 0 ? -1 : 1
    const centre = { x: state.skater.x + side * OPENING_OFFSET, y: circle.y }
    for (const item of spawnCluster(state, centre, 4, 'coin', OPENING_SPACING)) item.bornAt = -1
  }
  for (let i = 0; i < setup.lake.fish; i++) spawnFish(state)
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
    if (!input.left && !input.right) return
    state.started = true
  }
  state.time += STEP
  if (state.time >= state.setup.duration) {
    state.ended = true
    events.push({ type: 'end' })
    return
  }
  moveSkater(state, input, events)
  moveHazards(state, events)
  moveFish(state)
  spawnItems(state, events)
}

function moveSkater(state: RunState, input: SteerInput, events: RunEvent[]): void {
  const s = state.skater
  const { width, height } = state.setup
  const fallen = state.time < s.fallenUntil
  const speed = fallen ? s.speed * 0.25 : s.speed
  s.turning = fallen ? 0 : input.left === input.right ? 0 : input.left ? -1 : 1
  s.heading += (s.turning * s.speed * STEP) / TURN_RADIUS
  s.x += Math.cos(s.heading) * speed * STEP
  s.y += Math.sin(s.heading) * speed * STEP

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
    state.trailSpan = 0
    return true
  }
  return false
}

function resolveLoop(state: RunState, polygon: Vec[], events: RunEvent[]): void {
  const centre = polygonCentroid(polygon)
  // An item counts when any part of it is inside, with a small margin for the player's aim.
  const inside = state.items.filter((item) => circleTouchesPolygon(item, ITEM_RADIUS[item.kind] + CATCH_MARGIN, polygon))
  const crackInside = state.cracks.some((crack) => pointInPolygon(crack, polygon))
  if (crackInside) {
    state.items = state.items.filter((item) => !inside.includes(item))
    state.streak = 0
    events.push({ type: 'collapse', polygon, items: inside, centre })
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
  state.streak += 1
  state.bestStreak = Math.max(state.bestStreak, state.streak)
  state.bestLoop = Math.max(state.bestLoop, inside.length)
  events.push({ type: 'loop', polygon, items: inside, multiplier, gained, centre, streak: state.streak })
  const fishInside = inside.filter((item) => item.kind === 'fish').length
  state.fishCaught += fishInside
  for (let i = 0; i < fishInside; i++) spawnFish(state)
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
  state.trailSpan = 0
  state.streak = 0
  state.breaks += 1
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
  for (const h of state.hazards) {
    h.x += h.vx * STEP
    h.y += h.vy * STEP
    if (h.x < h.radius || h.x > width - h.radius) h.vx = -h.vx
    if (h.y < h.radius || h.y > height - h.radius) h.vy = -h.vy
    h.x = Math.max(h.radius, Math.min(width - h.radius, h.x))
    h.y = Math.max(h.radius, Math.min(height - h.radius, h.y))

    if (state.time >= s.fallenUntil && Math.hypot(h.x - s.x, h.y - s.y) < h.radius + SKATER_RADIUS) {
      s.fallenUntil = state.time + FALL_SECONDS
      h.vx = -h.vx
      h.vy = -h.vy
      events.push({ type: 'fall', at: { x: s.x, y: s.y } })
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

function moveFish(state: RunState): void {
  const { width, height } = state.setup
  for (const fish of state.items) {
    if (fish.kind !== 'fish') continue
    const turn = Math.sin(state.time * 0.7 + fish.id) * 0.6 * STEP
    const vx = fish.vx * Math.cos(turn) - fish.vy * Math.sin(turn)
    const vy = fish.vx * Math.sin(turn) + fish.vy * Math.cos(turn)
    fish.vx = vx
    fish.vy = vy
    fish.x += fish.vx * STEP
    fish.y += fish.vy * STEP
    const margin = 40
    if (fish.x < margin || fish.x > width - margin) fish.vx = -fish.vx
    if (fish.y < margin || fish.y > height - margin) fish.vy = -fish.vy
  }
}

function spawnItems(state: RunState, events: RunEvent[]): void {
  state.spawnCooldown -= STEP
  const lake = state.setup.lake
  const loose = state.items.filter((item) => item.kind !== 'fish').length
  if (state.spawnCooldown > 0 || loose >= lake.itemTarget) return
  state.spawnCooldown = 0.9
  const [min, max] = lake.clusterSize
  const size = min + Math.floor(state.random() * (max - min + 1))
  const centre = findFreeSpot(state, 70, 150)
  const spawned = spawnCluster(state, centre, size, null)
  // Twin clusters: one bigger loop around both pays a higher multiplier, if the trail is long enough.
  if (state.random() < TWIN_CHANCE) {
    const angle = state.random() * Math.PI * 2
    const twin = { x: centre.x + Math.cos(angle) * TWIN_GAP, y: centre.y + Math.sin(angle) * TWIN_GAP }
    const { width, height } = state.setup
    const inside = twin.x > 60 && twin.x < width - 60 && twin.y > 60 && twin.y < height - 60
    const clearOfCracks = state.cracks.every((c) => Math.hypot(c.x - twin.x, c.y - twin.y) >= 85)
    if (inside && clearOfCracks) spawned.push(...spawnCluster(state, twin, 3 + Math.floor(state.random() * 3), null))
  }
  if (spawned.length > 0) events.push({ type: 'spawn', items: spawned })
}

function spawnCluster(state: RunState, centre: Vec, size: number, only: ItemKind | null, spacing = 26): Item[] {
  const spawned: Item[] = []
  for (let i = 0; i < size; i++) {
    // Sunflower layout keeps clusters round, so one loop can take all of them.
    const angle = i * 2.399963
    const distance = spacing * 0.62 * Math.sqrt(i + 0.4)
    const kind: ItemKind = only ?? (state.random() < state.setup.lake.gemChance ? 'gem' : 'coin')
    const item: Item = {
      id: state.nextId++,
      kind,
      x: centre.x + Math.cos(angle) * distance,
      y: centre.y + Math.sin(angle) * distance,
      vx: 0,
      vy: 0,
      bornAt: state.time,
      nudgedAt: -Infinity,
    }
    state.items.push(item)
    spawned.push(item)
  }
  return spawned
}

function spawnFish(state: RunState): void {
  const spot = findFreeSpot(state, 60, 120)
  const angle = state.random() * Math.PI * 2
  state.items.push({
    id: state.nextId++,
    kind: 'fish',
    x: spot.x,
    y: spot.y,
    vx: Math.cos(angle) * 38,
    vy: Math.sin(angle) * 38,
    bornAt: state.time,
    nudgedAt: -Infinity,
  })
}

function spawnHazard(state: RunState, spec: LakeConfig['hazards'][number]): Hazard {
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

function placeCracks(state: RunState): void {
  const { width, height } = state.setup
  for (let i = 0; i < state.setup.lake.cracks; i++) {
    const spot = findFreeSpot(state, 70, 170)
    const shape: Vec[] = []
    const arms = 5 + Math.floor(state.random() * 3)
    for (let a = 0; a < arms; a++) {
      const angle = (a / arms) * Math.PI * 2 + state.random() * 0.5
      const length = 14 + state.random() * 18
      shape.push({ x: Math.cos(angle) * length, y: Math.sin(angle) * length })
    }
    state.cracks.push({ id: state.nextId++, x: Math.min(width - 50, spot.x), y: Math.min(height - 50, spot.y), radius: 16, shape })
  }
}

function findFreeSpot(state: RunState, margin: number, awayFromSkater: number): Vec {
  const { width, height } = state.setup
  let best: Vec = { x: width / 2, y: height / 2 }
  let bestScore = -Infinity
  for (let attempt = 0; attempt < 14; attempt++) {
    const candidate = { x: margin + state.random() * (width - margin * 2), y: margin + state.random() * (height - margin * 2) }
    const fromSkater = Math.hypot(candidate.x - state.skater.x, candidate.y - state.skater.y)
    let crowd = Infinity
    for (const other of [...state.items, ...state.cracks]) {
      crowd = Math.min(crowd, Math.hypot(candidate.x - other.x, candidate.y - other.y))
    }
    // A crack inside a cluster would make it uncatchable; near its edge it is a decision.
    const crackTooClose = state.cracks.some((c) => Math.hypot(candidate.x - c.x, candidate.y - c.y) < 85)
    const score = Math.min(crowd, 160) + (fromSkater > awayFromSkater ? 200 : 0) - (crackTooClose ? 1000 : 0)
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  }
  return best
}

export function itemRadius(item: Item): number {
  return ITEM_RADIUS[item.kind]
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
  for (const p of state.trail) turnPoint(p)
  for (const p of state.openings) turnPoint(p)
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
