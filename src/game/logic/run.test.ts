import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TURN_RADIUS, lakeById } from './config.ts'
import { advance, createRun, rotateWorld, step, type Item, type RunEvent, type RunSetup, type RunState, type SteerInput } from './run.ts'

function setup(overrides: Partial<RunSetup> = {}): RunSetup {
  return { lake: lakeById('pond'), width: 600, height: 1000, duration: 30, trailLength: 900, speed: 170, seed: 7, ...overrides }
}

const left: SteerInput = { left: true, right: false }
const right: SteerInput = { left: false, right: true }
const straight: SteerInput = { left: false, right: false }

function runFor(state: RunState, seconds: number, input: (t: number) => SteerInput): RunEvent[] {
  const events: RunEvent[] = []
  for (let i = 0; i < seconds * 60 && !state.ended; i++) step(state, input(state.time), events)
  return events
}

function started(s = setup()): RunState {
  const state = createRun(s)
  state.started = true
  return state
}

function coin(id: number, x: number, y: number): Item {
  return { id, kind: 'coin', x, y, vx: 0, vy: 0, bornAt: 0, nudgedAt: -Infinity }
}

test('the run waits for the first steering input', () => {
  const state = createRun(setup())
  const start = { x: state.skater.x, y: state.skater.y }
  runFor(state, 2, () => straight)
  assert.equal(state.started, false)
  assert.equal(state.time, 0)
  assert.deepEqual({ x: state.skater.x, y: state.skater.y }, start)
  runFor(state, 0.5, () => left)
  assert.equal(state.started, true)
  assert.ok(state.time > 0.4)
})

for (const [name, input] of [['left', left], ['right', right]] as const) {
  test(`holding ${name} straight away closes a loop around an opening cluster`, () => {
    const state = createRun(setup())
    const loop = runFor(state, 4, () => input).find((e) => e.type === 'loop')
    assert.ok(loop && loop.type === 'loop', 'a loop closes')
    assert.equal(loop.items.length, 4)
    assert.equal(loop.multiplier, 2)
    assert.equal(state.coins, 8)
    assert.ok(state.trail.length <= 40, 'trail restarts after the loop')
  })
}

test('an item counts when part of it is inside the loop, not only its centre', () => {
  const state = createRun(setup())
  const centre = { x: state.skater.x - TURN_RADIUS, y: state.skater.y }
  // Centre 10 units outside the tightest circle: its edge (radius 11) still reaches inside.
  const grazing = coin(801, centre.x - TURN_RADIUS - 10, centre.y)
  // Centre 28 units outside: beyond the item radius plus the catch margin.
  const outside = coin(802, centre.x, centre.y + TURN_RADIUS + 28)
  state.items.push(grazing, outside)
  const loop = runFor(state, 4, () => left).find((e) => e.type === 'loop')
  assert.ok(loop && loop.type === 'loop')
  assert.ok(loop.items.includes(grazing), 'grazing item is caught')
  assert.ok(!loop.items.includes(outside), 'item clearly outside is left')
  assert.equal(loop.items.length, 5)
})

test('a loop around a crack collapses and pays nothing', () => {
  const state = createRun(setup())
  state.cracks.push({ id: 999, x: state.skater.x - TURN_RADIUS, y: state.skater.y, radius: 16, shape: [] })
  const events = runFor(state, 4, () => left)
  assert.ok(events.some((e) => e.type === 'collapse'))
  assert.equal(state.coins, 0)
  assert.equal(state.streak, 0)
})

test('skating over a treasure without a loop leaves it and reports a pass-over once', () => {
  const state = started()
  const target = coin(700, state.skater.x, state.skater.y - 120)
  state.items.push(target)
  const events = runFor(state, 1.2, () => straight)
  const passes = events.filter((e) => e.type === 'passOver' && e.item === target)
  assert.equal(passes.length, 1)
  assert.ok(state.items.includes(target))
})

test('a hazard crossing the open trail breaks it', () => {
  const state = started()
  const events: RunEvent[] = []
  for (let i = 0; i < 60; i++) step(state, straight, events)
  const trailMid = state.trail[Math.floor(state.trail.length / 2)]
  state.hazards.push({ id: 500, kind: 'snowball', radius: 16, x: trailMid.x + 40, y: trailMid.y, vx: -120, vy: 0, nearMissReadyAt: 0 })
  for (let i = 0; i < 30; i++) step(state, straight, events)
  assert.ok(events.some((e) => e.type === 'trailBreak'))
  assert.equal(state.breaks, 1)
})

test('trail never grows past its length limit', () => {
  const state = started(setup({ trailLength: 300 }))
  runFor(state, 10, () => straight)
  let span = 0
  for (let i = 1; i < state.trail.length; i++) {
    span += Math.hypot(state.trail[i].x - state.trail[i - 1].x, state.trail[i].y - state.trail[i - 1].y)
  }
  assert.ok(span <= 300 + 1, `span ${span}`)
})

test('the run ends after its duration', () => {
  const state = started(setup({ duration: 5 }))
  const events = runFor(state, 100, () => straight)
  assert.equal(state.ended, true)
  assert.equal(events.filter((e) => e.type === 'end').length, 1)
})

test('turning the world for a rotated screen keeps shapes and swaps the lake sides', () => {
  const state = createRun(setup())
  runFor(state, 1, () => left)
  const [a, b] = state.items
  const before = Math.hypot(a.x - b.x, a.y - b.y)
  rotateWorld(state)
  assert.deepEqual([state.setup.width, state.setup.height], [1000, 600])
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - before) < 1e-9)
  for (const item of state.items) {
    assert.ok(item.x >= 0 && item.x <= 1000 && item.y >= 0 && item.y <= 600)
  }
  // The skater keeps carving the same circle after the turn.
  const loop = runFor(state, 3, () => left).find((e) => e.type === 'loop')
  assert.ok(loop && loop.type === 'loop' && loop.items.length === 4)
})

test('same result at 60 Hz and 144 Hz frame rates', () => {
  const input = (t: number): SteerInput => ({ left: Math.floor(t * 1.3) % 3 !== 0 || t === 0, right: false })
  const results = [1 / 60, 1 / 144].map((frame) => {
    const state = createRun(setup())
    for (let i = 0; i < 20 / frame; i++) advance(state, frame, input)
    return { coins: state.coins, loops: state.loops, x: state.skater.x.toFixed(3), y: state.skater.y.toFixed(3) }
  })
  assert.deepEqual(results[0], results[1])
})
