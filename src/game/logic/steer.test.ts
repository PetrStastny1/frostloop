import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TURN_RADIUS, lakeById } from './config.ts'
import { createRun, step, type RunEvent, type RunState, type SteerInput } from './run.ts'
import { FOLLOW_DEAD_ZONE, FOLLOW_ORBIT, FOLLOW_TURN_SLEW, aimTurn, angleBetween, followTurn } from './steer.ts'

const DT = 1 / 60
const up = { x: 0, y: 0, heading: -Math.PI / 2 }

function pondRun(): RunState {
  return createRun({ lake: { ...lakeById('pond'), hazards: [], itemTarget: 0 }, width: 600, height: 1000, duration: 30, trailLength: 900, speed: 170, seed: 7, relic: null })
}

function runFor(state: RunState, seconds: number, input: (s: RunState) => SteerInput): RunEvent[] {
  const events: RunEvent[] = []
  for (let i = 0; i < seconds * 60 && !state.ended; i++) step(state, input(state), events)
  return events
}

test('angles wrap to the shorter way round', () => {
  assert.ok(Math.abs(angleBetween(0, Math.PI / 2) - Math.PI / 2) < 1e-9)
  assert.ok(Math.abs(angleBetween(Math.PI - 0.1, -Math.PI + 0.1) - 0.2) < 1e-9)
  assert.ok(Math.abs(angleBetween(-Math.PI + 0.1, Math.PI - 0.1) + 0.2) < 1e-9)
})

test('a far finger straight ahead keeps the skater straight; left and right turn that way', () => {
  assert.ok(Math.abs(followTurn(up, { x: 0, y: -2000 }, 0, DT)) < 0.1)
  assert.ok(followTurn(up, { x: -400, y: -100 }, 0, DT) < 0, 'finger on the left turns left')
  assert.ok(followTurn(up, { x: 400, y: -100 }, 0, DT) > 0, 'finger on the right turns right')
})

test('the turn is capped at the tightest circle and changes smoothly', () => {
  let turn = 0
  const seen: number[] = []
  for (let i = 0; i < 60; i++) {
    const next = followTurn(up, { x: -300, y: 0 }, turn, DT)
    assert.ok(Math.abs(next - turn) <= FOLLOW_TURN_SLEW * DT + 1e-9, 'no snap between steps')
    turn = next
    seen.push(turn)
  }
  assert.equal(Math.min(...seen), -1)
  assert.ok(seen.every((v) => v >= -1 && v <= 1))
})

test('a finger on the skater (dead zone) keeps the current curve instead of flipping', () => {
  for (const previous of [-0.7, 0, 0.4]) {
    assert.equal(followTurn(up, { x: FOLLOW_DEAD_ZONE - 1, y: 0 }, previous, DT), previous)
    assert.equal(followTurn(up, { x: -(FOLLOW_DEAD_ZONE - 1), y: 5 }, previous, DT), previous)
  }
})

test('a finger right behind keeps turning the same way rather than dithering', () => {
  assert.ok(followTurn(up, { x: 1, y: 300 }, -0.5, DT) < -0.5)
  assert.ok(followTurn(up, { x: -1, y: 300 }, 0.5, DT) > 0.5)
})

test('joystick aim turns toward the stick and is proportional near it', () => {
  assert.ok(aimTurn(-Math.PI / 2, 0, 0, DT) > 0, 'stick to the right turns right')
  assert.ok(aimTurn(-Math.PI / 2, Math.PI, 0, DT) < 0, 'stick to the left turns left')
  let turn = 0
  for (let i = 0; i < 60; i++) turn = aimTurn(-Math.PI / 2 + 0.1, -Math.PI / 2, turn, DT)
  assert.ok(turn < 0 && turn > -0.5, 'a small error asks for a gentle turn')
})

for (const side of [-1, 1]) {
  test(`holding a finger on the ${side < 0 ? 'left' : 'right'} opening cluster circles it within three seconds`, () => {
    const state = pondRun()
    const cluster = state.items.filter((i) => Math.sign(i.x - state.skater.x) === side)
    const target = { x: cluster.reduce((s, i) => s + i.x, 0) / cluster.length, y: cluster.reduce((s, i) => s + i.y, 0) / cluster.length }
    const events = runFor(state, 3.2, () => ({ left: false, right: false, target, coast: true }))
    const loop = events.find((e) => e.type === 'loop')
    assert.ok(loop && loop.type === 'loop', 'a loop closes')
    assert.equal(loop.items.length, 4)
  })
}

test('a finger held still settles the skater into the circle around it', () => {
  const state = pondRun()
  state.items = []
  const target = { x: 300, y: 500 }
  runFor(state, 8, () => ({ left: false, right: false, target, coast: true }))
  const distances: number[] = []
  runFor(state, 2, (s) => {
    distances.push(Math.hypot(s.skater.x - target.x, s.skater.y - target.y))
    return { left: false, right: false, target, coast: true }
  })
  assert.ok(Math.min(...distances) > TURN_RADIUS - 6 && Math.max(...distances) < FOLLOW_ORBIT + 20, `orbit ${Math.min(...distances)}–${Math.max(...distances)}`)
})

test('follow steering starts the run; a lifted finger keeps the curve, the keys win over the finger', () => {
  const state = pondRun()
  runFor(state, 1, () => ({ left: false, right: false, coast: true }))
  assert.equal(state.started, false, 'coasting alone does not start the run')
  runFor(state, 0.2, () => ({ left: false, right: false, target: { x: 0, y: state.skater.y }, coast: true }))
  assert.equal(state.started, true)
  const curve = state.skater.turning
  assert.ok(curve < -0.5)
  runFor(state, 0.3, () => ({ left: false, right: false, coast: true }))
  assert.equal(state.skater.turning, curve, 'finger lifted: same curve')
  runFor(state, 0.1, () => ({ left: false, right: true, target: { x: 0, y: state.skater.y }, coast: true }))
  assert.equal(state.skater.turning, 1, 'right key wins over a finger on the left')
  runFor(state, 0.1, () => ({ left: false, right: false }))
  assert.equal(state.skater.turning, 0, 'two halves and keys: let go to go straight')
})

test('joystick steering starts the run and points the skater where the stick points', () => {
  const state = pondRun()
  runFor(state, 1, () => ({ left: false, right: false, aim: 0, coast: true }))
  assert.equal(state.started, true)
  assert.ok(Math.abs(angleBetween(state.skater.heading, 0)) < 0.05, 'heading settles on the stick')
})
