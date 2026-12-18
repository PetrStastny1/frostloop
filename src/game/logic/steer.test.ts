import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TURN_RADIUS, lakeById } from './config.ts'
import { defaultProgress, runSetupFor } from './progress.ts'
import { createRun, startY, step, type RunEvent, type RunState, type SteerInput } from './run.ts'
import { FOLLOW_DEAD_ZONE, FOLLOW_ORBIT, FOLLOW_TURN_SLEW, aimTurn, angleBetween, followTurn } from './steer.ts'

const DT = 1 / 60
const up = { x: 0, y: 0, heading: -Math.PI / 2 }

function pondRun(assist = 1): RunState {
  return createRun({ lake: { ...lakeById('pond'), hazards: [], itemTarget: 0 }, width: 600, height: 1000, duration: 30, trailLength: 900, speed: 170, seed: 7, relic: null, assist })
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

test('hold-to-steer on touch (direct): with the orbit help on, a thumb held ahead of the skater keeps him straight on it', () => {
  const state = pondRun(1)
  state.items = []
  // The camera keeps the thumb a fixed distance from the skater, up and to his right: he turns to it and holds the line.
  const thumb = (s: RunState) => ({ x: s.skater.x + 60, y: s.skater.y - 160 })
  runFor(state, 1.5, (s) => ({ left: false, right: false, target: thumb(s), coast: true, direct: true }))
  const want = Math.atan2(-160, 60)
  assert.ok(Math.abs(angleBetween(state.skater.heading, want)) < 0.05, `heading ${state.skater.heading.toFixed(2)}`)
  assert.ok(Math.abs(state.skater.turning) < 0.05, 'no endless curve from the orbit help')
  // Without direct the orbit help would aim him off the thumb and he would keep curving.
  const helped = pondRun(1)
  helped.items = []
  runFor(helped, 1.5, (s) => ({ left: false, right: false, target: thumb(s), coast: true }))
  assert.ok(Math.abs(angleBetween(helped.skater.heading, want)) > 0.2)
})

test('without the orbit help a still finger is not circled for the player: the skater runs over it', () => {
  const state = pondRun(0)
  state.items = []
  const target = { x: 300, y: 500 }
  runFor(state, 8, () => ({ left: false, right: false, target, coast: true }))
  const distances: number[] = []
  runFor(state, 3, (s) => {
    distances.push(Math.hypot(s.skater.x - target.x, s.skater.y - target.y))
    return { left: false, right: false, target, coast: true }
  })
  assert.ok(Math.min(...distances) < 25, `closest ${Math.min(...distances)}`)
})

test('first runs: a finger held anywhere, or taps, close the first paying loop within 10 s', () => {
  for (const [width, height] of [[500, 960], [500, 760], [900, 500]] as const) {
    for (let fx = 0.1; fx < 1; fx += 0.2) {
      for (let fy = 0.1; fy < 1; fy += 0.2) {
        const state = createRun(runSetupFor(defaultProgress(), width, height, Math.round(fx * 100 + fy * 10)))
        const finger = { x: width * fx, y: height * fy }
        const events = runFor(state, 10, (s) => (s.loops > 0 ? { left: false, right: false } : { left: false, right: false, target: finger, coast: true }))
        assert.ok(events.some((e) => e.type === 'loop'), `${width}×${height} finger at ${fx.toFixed(1)},${fy.toFixed(1)}`)
      }
    }
    // One short tap, then nothing: the skater still goes round an opening cluster.
    const tapped = createRun(runSetupFor({ ...defaultProgress(), runsPlayed: 1 }, width, height, 5))
    let n = 0
    const events = runFor(tapped, 10, () => (n++ < 6 ? { left: false, right: false, target: { x: width - 10, y: 10 }, coast: true } : { left: false, right: false, coast: true }))
    assert.ok(events.some((e) => e.type === 'loop'), `${width}×${height} tap`)
  }
})

test('the tutorial lead stops after the first loop and from the third run on', () => {
  const state = createRun(runSetupFor(defaultProgress(), 500, 960, 3))
  const far = { x: 450, y: 60 }
  runFor(state, 10, (s) => (s.loops > 0 ? { left: false, right: false, coast: true } : { left: false, right: false, target: far, coast: true }))
  assert.ok(state.loops > 0)
  const before = Math.hypot(state.skater.x - far.x, state.skater.y - far.y)
  runFor(state, 1.2, () => ({ left: false, right: false, target: far, coast: true }))
  assert.ok(Math.hypot(state.skater.x - far.x, state.skater.y - far.y) < before - 60, 'after the first loop the finger steers')
  const later = createRun(runSetupFor({ ...defaultProgress(), runsPlayed: 2 }, 500, 960, 3))
  assert.equal(later.setup.tutorial, false)
})

test('the skater waits well above the bottom of a tall phone lake, clear of a resting thumb', () => {
  assert.ok(startY(960) <= 960 * 0.65)
  assert.equal(startY(500), 500 - 180)
})

test('drag steering (the touch default): a resting thumb starts the run, random drags still loop within 10 s', () => {
  const resting = createRun(runSetupFor(defaultProgress(), 500, 960, 9))
  runFor(resting, 0.5, () => ({ left: false, right: false, coast: true, press: true }))
  assert.equal(resting.started, true, 'a thumb down without dragging starts the run')
  for (let seed = 1; seed <= 12; seed++) {
    const state = createRun(runSetupFor(defaultProgress(), 500, 960, seed))
    let aim = seed * 1.7
    let i = 0
    const events = runFor(state, 10, () => {
      if (++i % 50 === 0) aim += 2.3
      return { left: false, right: false, coast: true, press: true, aim }
    })
    assert.ok(events.some((e) => e.type === 'loop'), `seed ${seed}`)
  }
  // Out of the tutorial a drag steers where it points: no help.
  const later = createRun(runSetupFor({ ...defaultProgress(), runsPlayed: 5 }, 500, 960, 3))
  runFor(later, 1.5, () => ({ left: false, right: false, coast: true, press: true, aim: 0 }))
  assert.ok(Math.abs(angleBetween(later.skater.heading, 0)) < 0.2, 'heading follows the drag')
})
