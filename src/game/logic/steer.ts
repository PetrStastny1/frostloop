import { TURN_RADIUS } from './config.ts'
import type { Vec } from './geometry.ts'

/** Inside this distance (world units) the finger sits on the skater: straighten out and keep the heading instead of flipping. */
export const FOLLOW_DEAD_ZONE = 34
/** Heading error (radians) at which follow steering reaches its full turn; smaller errors turn proportionally less. */
export const FOLLOW_FULL_TURN_ERROR = 0.45
/** Turn changes by at most this much per second, so a flick of the finger bends the line instead of snapping it. */
export const FOLLOW_TURN_SLEW = 7
/** Radius of the circle the skater settles into around a finger held still: just wider than the tightest turn. */
export const FOLLOW_ORBIT = TURN_RADIUS + 6
/** Beyond this error the target is behind the skater; keep turning the same way rather than dithering between sides. */
const BEHIND = 2.6

/** Signed angle from `from` to `to`, wrapped to (-PI, PI]. */
export function angleBetween(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2)
  if (d <= -Math.PI) d += Math.PI * 2
  else if (d > Math.PI) d -= Math.PI * 2
  return d
}

/**
 * Turn amount in -1..1 (-1 = tightest left circle) that steers a skater toward the target point.
 * Pure: the caller keeps `previous` (the turn of the last step). The skater does not aim at the finger itself
 * but at the tangent of a circle of `orbit` radius around it, so a finger held on a cluster draws one clean
 * loop around the cluster instead of running the skater through it. Far away that tangent is the finger.
 */
export function followTurn(skater: Vec & { heading: number }, target: Vec, previous: number, dt: number, orbit = FOLLOW_ORBIT): number {
  const dx = target.x - skater.x
  const dy = target.y - skater.y
  const distance = Math.hypot(dx, dy)
  if (distance < FOLLOW_DEAD_ZONE) return aimTurn(skater.heading, skater.heading, previous, dt)
  const bearing = Math.atan2(dy, dx)
  const towards = angleBetween(skater.heading, bearing)
  // Which way round: the side the finger is on, but a finger nearly dead ahead keeps the current way.
  const side = Math.abs(towards) < 0.2 && previous !== 0 ? Math.sign(previous) : towards < 0 ? -1 : 1
  // Without the orbit help (orbit 0) the skater heads straight for the finger: the player draws the circle.
  const offset = orbit > 0 ? Math.asin(Math.min(1, orbit / distance)) + Math.max(0, (orbit - distance) / orbit) * 0.6 : 0
  return aimTurn(skater.heading, bearing - side * offset, previous, dt)
}

/** Turn amount that swings the heading toward the `aim` direction (joystick), proportional near it and slew-limited. */
export function aimTurn(heading: number, aim: number, previous: number, dt: number): number {
  const error = angleBetween(heading, aim)
  let wanted = Math.max(-1, Math.min(1, error / FOLLOW_FULL_TURN_ERROR))
  if (Math.abs(error) > BEHIND && previous !== 0) wanted = Math.sign(previous)
  const slew = FOLLOW_TURN_SLEW * dt
  return previous + Math.max(-slew, Math.min(slew, wanted - previous))
}
