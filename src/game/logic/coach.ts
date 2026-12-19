import { ITEM_RADIUS, SKATER_RADIUS } from './config.ts'
import type { Vec } from './geometry.ts'
import type { RunEvent, RunState } from './run.ts'
import { FOLLOW_ORBIT, angleBetween } from './steer.ts'

/**
 * Wordless coaching for the first runs (critic: a newcomer who keeps the thumb down grinds along the shore and
 * never learns to close a loop). Pure and deterministic: the app draws it, the simulation plays against it.
 *
 * - A target: the nearest cluster worth a multiplier, kept until it is gone.
 * - A ghost path: a dashed circle round the target with the way round, and a lead-in from the skater.
 * - A ghost thumb (touch): where to hold the thumb now so the skater follows that path. Following it circles
 *   the target, and the thumb visibly moves round the skater, which is the gesture that draws a loop.
 * - A nudge when no loop has closed for a while: a chime, a buzz and a stronger pulse.
 */

/** Coaching runs: the first three (runs 1–2 also have the led first loop). */
export const COACH_RUNS = 3
/** Seconds without a paying loop before the nudge, and between nudges. */
export const NUDGE_AFTER = 8
/** After a loop the ghost waits this long before showing the next target. */
const GHOST_DELAY = 1.2
/** Loops in a run after which the ghost only comes back with a nudge. */
const GHOST_LOOPS = 3
/** Smallest cluster worth showing: it pays the ×2 multiplier. */
const MIN_ITEMS = 3
/** Ghost circle radius bounds (world units): never tighter than the skater can turn, never longer than the base blade. */
const MIN_RADIUS = FOLLOW_ORBIT
const MAX_RADIUS = 92
/** Seconds the ghost thumb runs ahead of the ideal heading on the circle, and the most it leads (radians). */
const GHOST_LEAD = 0.4
const GHOST_LEAD_MAX = 1
/** Clusters farther than this are not chosen while a nearer one exists (about what a phone shows round the skater). */
const NEAR = 300

export interface CoachTarget {
  cluster: number
  centre: Vec
  radius: number
  /** Way round: 1 clockwise on screen (turning right), -1 anticlockwise. */
  side: 1 | -1
}

export interface Coach {
  target: CoachTarget | null
  /** Run time of the last paying loop (0 at the start). */
  lastLoopAt: number
  /** Run time of the last nudge; -Infinity before the first. */
  nudgedAt: number
  nudges: number
  /** The ghost path and thumb are shown this frame. */
  show: boolean
}

export function createCoach(): Coach {
  return { target: null, lastLoopAt: 0, nudgedAt: -Infinity, nudges: 0, show: false }
}

/** Whether this run is coached: the first runs, not the daily lake. */
export function coached(runsPlayed: number, daily: boolean): boolean {
  return !daily && runsPlayed < COACH_RUNS
}

interface ClusterSum {
  x: number
  y: number
  n: number
  reach: number
}

function clusters(run: RunState): Map<number, ClusterSum> {
  const sums = new Map<number, ClusterSum>()
  for (const item of run.items) {
    if (item.cluster < 0 || run.time < item.bornAt) continue
    const sum = sums.get(item.cluster) ?? { x: 0, y: 0, n: 0, reach: 0 }
    sum.x += item.x
    sum.y += item.y
    sum.n++
    sums.set(item.cluster, sum)
  }
  for (const item of run.items) {
    const sum = sums.get(item.cluster)
    if (!sum) continue
    const reach = Math.hypot(item.x - sum.x / sum.n, item.y - sum.y / sum.n) + ITEM_RADIUS[item.kind]
    if (reach > sum.reach) sum.reach = reach
  }
  return sums
}

/** Way round a circle at `centre` that needs the least turning from the current heading. */
function sideFor(run: RunState, centre: Vec): 1 | -1 {
  const s = run.skater
  return angleBetween(s.heading, Math.atan2(centre.y - s.y, centre.x - s.x)) >= 0 ? 1 : -1
}

/** The nearest cluster that pays a multiplier (bigger ones win when nearly as close); the current one while it lasts. */
export function pickTarget(run: RunState, previous: CoachTarget | null): CoachTarget | null {
  const sums = clusters(run)
  const make = (cluster: number, sum: ClusterSum, side: 1 | -1 | null): CoachTarget => {
    const centre = { x: sum.x / sum.n, y: sum.y / sum.n }
    const radius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, sum.reach + 16))
    return { cluster, centre, radius, side: side ?? sideFor(run, centre) }
  }
  if (previous) {
    const sum = sums.get(previous.cluster)
    if (sum && sum.n >= Math.min(MIN_ITEMS, 2)) {
      // The way round stays open while the skater is still far off, and is kept once he is close.
      const far = Math.hypot(sum.x / sum.n - run.skater.x, sum.y / sum.n - run.skater.y) > 2 * previous.radius
      return make(previous.cluster, sum, far ? null : previous.side)
    }
  }
  const s = run.skater
  let best: [number, ClusterSum] | null = null
  let bestScore = Infinity
  const { width, height } = run.setup
  for (const [cluster, sum] of sums) {
    if (sum.n < MIN_ITEMS) continue
    // The ghost circle has to fit on the ice, or following it grinds the skater along the shore.
    const cx = sum.x / sum.n
    const cy = sum.y / sum.n
    const room = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, sum.reach + 16)) + SKATER_RADIUS
    if (cx < room || cy < room || cx > width - room || cy > height - room) continue
    const d = Math.hypot(sum.x / sum.n - s.x, sum.y / sum.n - s.y)
    // Distance, softened by size, with a penalty for being off screen.
    const score = (d + (d > NEAR ? 400 : 0)) / (1 + 0.08 * Math.min(10, sum.n))
    if (score < bestScore) {
      bestScore = score
      best = [cluster, sum]
    }
  }
  return best ? make(best[0], best[1], null) : null
}

/**
 * Heading (radians) the skater should take now to follow the ghost path: toward the tangent of the target circle,
 * then round it. Where the ghost thumb sits.
 */
export function ghostHeading(run: RunState, target: CoachTarget): number {
  const s = run.skater
  const dx = target.centre.x - s.x
  const dy = target.centre.y - s.y
  const d = Math.hypot(dx, dy)
  const bearing = Math.atan2(dy, dx)
  // Outside: aim at the tangent point. Inside: head out along the circle until back on it.
  const offset = d > target.radius ? Math.asin(target.radius / d) : Math.PI / 2 + ((target.radius - d) / target.radius) * 0.6
  // Near the circle the thumb leads the turn by about a human reaction, so a player who follows it a beat late
  // still ends up on the circle instead of spiralling out of it.
  const near = Math.max(0, 1 - Math.abs(d - target.radius) / (0.5 * target.radius))
  const lead = near * Math.min(GHOST_LEAD_MAX, (s.speed / target.radius) * GHOST_LEAD)
  return bearing - target.side * offset + target.side * lead
}

/** Signed angle the trail (and the skater) sweeps round a point, over the most recent `span` units of trail. */
export function sweepAround(run: RunState, p: Vec, span = Infinity): number {
  const trail = run.trail
  let total = 0
  let length = 0
  let prev = Math.atan2(run.skater.y - p.y, run.skater.x - p.x)
  let last: Vec = run.skater
  for (let i = trail.length - 1; i >= 0 && length < span; i--) {
    const q = trail[i]
    const a = Math.atan2(q.y - p.y, q.x - p.x)
    let d = prev - a
    if (d > Math.PI) d -= Math.PI * 2
    else if (d < -Math.PI) d += Math.PI * 2
    total += d
    prev = a
    length += Math.hypot(q.x - last.x, q.y - last.y)
    last = q
  }
  return total
}

/**
 * Advances the coach after a frame's run events. Returns true when a nudge fires this frame (the app plays a chime and
 * a short buzz).
 */
export function updateCoach(coach: Coach, run: RunState, events: readonly RunEvent[]): boolean {
  for (const e of events) {
    if (e.type !== 'loop') continue
    coach.lastLoopAt = run.time
    coach.nudgedAt = -Infinity
    coach.target = null
  }
  if (!run.started || run.ended) {
    coach.show = false
    return false
  }
  coach.target = pickTarget(run, coach.target)
  const since = run.time - coach.lastLoopAt
  let nudge = false
  if (since >= NUDGE_AFTER && run.time - coach.nudgedAt >= NUDGE_AFTER && coach.target) {
    coach.nudgedAt = run.time
    coach.nudges++
    nudge = true
  }
  const fallen = run.time < run.skater.fallenUntil
  const nudged = run.time - coach.nudgedAt < NUDGE_AFTER
  // The led first loop of the first runs comes before any ghost.
  const tutorial = run.setup.tutorial === true && run.loops === 0
  coach.show = coach.target !== null && !fallen && !tutorial && !run.closing && since >= GHOST_DELAY && (run.loops < GHOST_LOOPS || nudged)
  return nudge
}

/** Steering input that follows the ghost thumb exactly: for tests and the simulated newcomer. */
export function ghostPoint(run: RunState, target: CoachTarget, reach: number): Vec {
  const heading = ghostHeading(run, target)
  return { x: run.skater.x + Math.cos(heading) * reach, y: run.skater.y + Math.sin(heading) * reach }
}
