import { ITEM_VALUE, TURN_RADIUS } from './config.ts'
import type { Vec } from './geometry.ts'
import type { RunState, SteerInput } from './run.ts'

/**
 * Simple autopilot used for the title-screen attract loop and for the control-scheme check.
 * It picks the densest group of treasures away from cracks and tries to circle it.
 */
export interface BotMemory {
  circling: number
  lastHeading: number
  target: Vec | null
  retargetAt: number
}

export function createBotMemory(): BotMemory {
  return { circling: 0, lastHeading: 0, target: null, retargetAt: 0 }
}

/** Aims at the middle of the richest group, so the tightest circle takes the whole cluster. */
function pickTarget(state: RunState): Vec | null {
  let best: Vec | null = null
  let bestScore = -Infinity
  for (const item of state.items) {
    let worth = 0
    let neighbours = 0
    let sumX = 0
    let sumY = 0
    for (const other of state.items) {
      if (Math.hypot(other.x - item.x, other.y - item.y) >= TURN_RADIUS * 0.9) continue
      neighbours++
      worth += ITEM_VALUE[other.kind]
      sumX += other.x
      sumY += other.y
    }
    const centre = { x: sumX / neighbours, y: sumY / neighbours }
    const crackNear = state.cracks.some((c) => Math.hypot(c.x - centre.x, c.y - centre.y) < TURN_RADIUS * 1.2)
    // Holes near the circle trip the skater; a human would pick another cluster.
    const holeNear = state.zones.some((z) => z.kind === 'hole' && Math.hypot(z.x - centre.x, z.y - centre.y) < TURN_RADIUS * 2 + z.radius)
    const distance = Math.hypot(centre.x - state.skater.x, centre.y - state.skater.y)
    const score = (neighbours + worth) * 20 - distance * 0.25 - (crackNear ? 400 : 0) - (holeNear ? 250 : 0)
    if (score > bestScore) {
      bestScore = score
      best = centre
    }
  }
  return best
}

/**
 * Follow steering, the way a player uses it: the finger rests on the richest group and the skater
 * settles into the tightest circle around it. An open hole ahead moves the finger off to the side.
 */
export function botFollowInput(state: RunState, memory: BotMemory): SteerInput {
  const s = state.skater
  // A player whose skater is already rounding a group keeps the finger there until the loop closes.
  const rounding = memory.target !== null && state.trail.length > 2 && Math.hypot(memory.target.x - s.x, memory.target.y - s.y) < (TURN_RADIUS + 6) * 1.6
  if (!rounding && (state.time >= memory.retargetAt || !memory.target)) {
    memory.target = pickTarget(state)
    memory.retargetAt = state.time + 0.6
  }
  for (const z of state.zones) {
    if (z.kind !== 'hole') continue
    const hx = z.x - s.x
    const hy = z.y - s.y
    const along = hx * Math.cos(s.heading) + hy * Math.sin(s.heading)
    const side = hx * Math.sin(s.heading) - hy * Math.cos(s.heading)
    if (along > 0 && along < 120 && Math.abs(side) < z.radius + 14) {
      // Positive side = hole on the skater's left: point ahead and to the right.
      const away = s.heading + (side > 0 ? 1 : -1) * 1.1
      return { left: false, right: false, target: { x: s.x + Math.cos(away) * 90, y: s.y + Math.sin(away) * 90 }, coast: true }
    }
  }
  if (!memory.target) return { left: false, right: false, coast: true }
  return { left: false, right: false, target: memory.target, coast: true }
}

/** How far round the circle ahead of the skater a tracing finger runs, in radians. */
const TRACE_LEAD = 1.1

/**
 * Follow steering without the orbit help, the way a player who has learned it plays: the finger runs
 * round the chosen group a little ahead of the skater, so the skater carves the circle the finger draws.
 * The finger's spot is tied to the group, not to the skater, so a late finger is still on the circle.
 */
export function botTraceInput(state: RunState, memory: BotMemory, radius = TURN_RADIUS + 8): SteerInput {
  const follow = botFollowInput(state, memory)
  const centre = follow.target
  if (!centre || centre !== memory.target) return follow
  const s = state.skater
  const dx = s.x - centre.x
  const dy = s.y - centre.y
  const distance = Math.max(1, Math.hypot(dx, dy))
  // Which way round: the way the skater is already heading past the group.
  const cross = dx * Math.sin(s.heading) - dy * Math.cos(s.heading)
  const way = cross >= 0 ? 1 : -1
  const around = Math.atan2(dy, dx)
  // Far away: the point where the skater's line touches the circle. Close: a point running ahead on it.
  const reach = distance > radius * 1.4 ? Math.acos(Math.min(1, radius / distance)) : TRACE_LEAD
  const angle = around + way * reach
  return { left: false, right: false, target: { x: centre.x + Math.cos(angle) * radius, y: centre.y + Math.sin(angle) * radius }, coast: true }
}

/**
 * Joystick steering as a player uses it: the thumb points where the skater should go. Far from the
 * chosen group it points at it; close by it points along the circle around it until the loop closes.
 */
export function botStickInput(state: RunState, memory: BotMemory): SteerInput {
  const follow = botFollowInput(state, memory)
  if (!follow.target) return follow
  const s = state.skater
  const dx = follow.target.x - s.x
  const dy = follow.target.y - s.y
  const distance = Math.hypot(dx, dy)
  const bearing = Math.atan2(dy, dx)
  // Keep the group on the left: a thumb swung round as the skater passes it. A swerve points straight away.
  const offset = follow.target === memory.target ? Math.asin(Math.min(1, (TURN_RADIUS + 6) / Math.max(distance, 1))) : 0
  return { left: false, right: false, aim: bearing + offset, coast: true }
}

export function botInput(state: RunState, memory: BotMemory, scheme: 'one-button' | 'two-halves'): SteerInput {
  if (!state.started) return { left: true, right: false }
  const s = state.skater
  let delta = s.heading - memory.lastHeading
  memory.lastHeading = s.heading
  if (Math.abs(delta) > 1) delta = 0
  if (state.time >= memory.retargetAt || !memory.target) {
    memory.target = pickTarget(state)
    memory.retargetAt = state.time + 0.6
  }
  const target = memory.target
  if (!target) return { left: false, right: false }

  // Swerve around an open hole straight ahead.
  for (const z of state.zones) {
    if (z.kind !== 'hole') continue
    const hx = z.x - s.x
    const hy = z.y - s.y
    const along = hx * Math.cos(s.heading) + hy * Math.sin(s.heading)
    const side = hx * Math.sin(s.heading) - hy * Math.cos(s.heading)
    if (along > 0 && along < 120 && Math.abs(side) < z.radius + 14) {
      memory.circling = 0
      return side < 0 || scheme === 'one-button' ? { left: true, right: false } : { left: false, right: true }
    }
  }

  // Keep holding once a full circle has started, until the loop closes and the trail resets.
  if (memory.circling > 0) {
    memory.circling += Math.abs(delta)
    if (memory.circling > Math.PI * 2.4 || state.trail.length <= 2) memory.circling = 0
    else return { left: true, right: false }
  }

  const fx = Math.cos(s.heading)
  const fy = Math.sin(s.heading)
  const dx = target.x - s.x
  const dy = target.y - s.y
  const ahead = dx * fx + dy * fy
  // Positive = target lies to the skater's left.
  const left = dx * fy - dy * fx
  const centreX = s.x + TURN_RADIUS * Math.cos(s.heading - Math.PI / 2)
  const centreY = s.y + TURN_RADIUS * Math.sin(s.heading - Math.PI / 2)
  if (Math.hypot(centreX - target.x, centreY - target.y) < TURN_RADIUS * 0.45) {
    memory.circling = 0.0001
    return { left: true, right: false }
  }
  if (scheme === 'two-halves') {
    // Aim at the point one turn radius to the right of the target, then circle left around it.
    const wantLeft = left - TURN_RADIUS
    if (Math.abs(wantLeft) < 8 && ahead > 0) return { left: false, right: false }
    return wantLeft > 0 ? { left: true, right: false } : { left: false, right: true }
  }
  if (ahead < 0 || left > TURN_RADIUS * 1.05) return { left: true, right: false }
  return { left: false, right: false }
}
