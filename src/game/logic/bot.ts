import { TURN_RADIUS } from './config.ts'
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

function pickTarget(state: RunState): Vec | null {
  let best: Vec | null = null
  let bestScore = -Infinity
  for (const item of state.items) {
    let neighbours = 0
    for (const other of state.items) if (Math.hypot(other.x - item.x, other.y - item.y) < TURN_RADIUS * 0.9) neighbours++
    const crackNear = state.cracks.some((c) => Math.hypot(c.x - item.x, c.y - item.y) < TURN_RADIUS * 1.2)
    const distance = Math.hypot(item.x - state.skater.x, item.y - state.skater.y)
    const score = neighbours * 40 - distance * 0.25 - (crackNear ? 400 : 0)
    if (score > bestScore) {
      bestScore = score
      best = { x: item.x, y: item.y }
    }
  }
  return best
}

export function botInput(state: RunState, memory: BotMemory, scheme: 'one-button' | 'two-halves'): SteerInput {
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
