import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lakeById } from './config.ts'
import { advance, createRun, step, type RunEvent, type RunSetup, type SteerInput } from './run.ts'

function setup(overrides: Partial<RunSetup> = {}): RunSetup {
  return { lake: lakeById('pond'), width: 600, height: 1000, duration: 30, trailLength: 900, speed: 170, seed: 7, ...overrides }
}

const hold: SteerInput = { left: true, right: false }
const straight: SteerInput = { left: false, right: false }

function runFor(seconds: number, input: (t: number) => SteerInput, s = setup()) {
  const state = createRun(s)
  const events: RunEvent[] = []
  while (state.time < seconds && !state.ended) step(state, input(state.time), events)
  return { state, events }
}

test('holding the button circles back and closes a loop around the opening coins', () => {
  // Skate up past the opening cluster, then hold to circle around it.
  const { state, events } = runFor(6, (t) => (t < 1.35 ? straight : hold))
  const loop = events.find((e) => e.type === 'loop')
  assert.ok(loop && loop.type === 'loop', 'a loop closes')
  assert.equal(loop.items.length, 4)
  assert.equal(loop.multiplier, 2)
  assert.equal(state.coins, 8)
  assert.equal(state.trail.length <= 40, true, 'trail restarts after the loop')
})

test('a loop around a crack collapses and pays nothing', () => {
  const state = createRun(setup())
  state.cracks.push({ id: 999, x: 248, y: 660, radius: 16, shape: [] })
  const events: RunEvent[] = []
  while (state.time < 6) step(state, state.time < 1.35 ? straight : hold, events)
  assert.ok(events.some((e) => e.type === 'collapse'))
  assert.equal(state.coins, 0)
  assert.equal(state.streak, 0)
})

test('a hazard crossing the open trail breaks it', () => {
  const state = createRun(setup())
  const events: RunEvent[] = []
  for (let i = 0; i < 60; i++) step(state, straight, events)
  const trailMid = state.trail[Math.floor(state.trail.length / 2)]
  state.hazards.push({ id: 500, kind: 'snowball', radius: 16, x: trailMid.x + 40, y: trailMid.y, vx: -120, vy: 0, nearMissReadyAt: 0 })
  for (let i = 0; i < 30; i++) step(state, straight, events)
  assert.ok(events.some((e) => e.type === 'trailBreak'))
  assert.equal(state.breaks, 1)
})

test('trail never grows past its length limit', () => {
  const { state } = runFor(10, () => straight, setup({ trailLength: 300 }))
  let span = 0
  for (let i = 1; i < state.trail.length; i++) {
    span += Math.hypot(state.trail[i].x - state.trail[i - 1].x, state.trail[i].y - state.trail[i - 1].y)
  }
  assert.ok(span <= 300 + 1, `span ${span}`)
})

test('the run ends after its duration', () => {
  const { state, events } = runFor(100, () => straight, setup({ duration: 5 }))
  assert.equal(state.ended, true)
  assert.equal(events.filter((e) => e.type === 'end').length, 1)
})

test('same result at 60 Hz and 144 Hz frame rates', () => {
  const input = (t: number): SteerInput => ({ left: Math.floor(t * 1.3) % 3 !== 0, right: false })
  const results = [1 / 60, 1 / 144].map((frame) => {
    const state = createRun(setup())
    for (let i = 0; i < 20 / frame; i++) advance(state, frame, input)
    return { coins: state.coins, loops: state.loops, x: state.skater.x.toFixed(3), y: state.skater.y.toFixed(3) }
  })
  assert.deepEqual(results[0], results[1])
})
