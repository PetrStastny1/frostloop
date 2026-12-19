import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COACH_RUNS, NUDGE_AFTER, coached, createCoach, ghostPoint, pickTarget, updateCoach } from './coach.ts'
import { defaultProgress, runSetupFor } from './progress.ts'
import { createRun, step, type Item, type RunEvent, type RunState, type SteerInput } from './run.ts'

/** A phone thumb held `reach` units from the skater in a fixed direction (the camera carries the skater). */
const thumb = (state: RunState, dx: number, dy: number): SteerInput => ({ left: false, right: false, coast: true, direct: true, press: true, target: { x: state.skater.x + dx, y: state.skater.y + dy } })

function firstRuns(runsPlayed: number, seed: number, coach = true): RunState {
  return createRun({ ...runSetupFor({ ...defaultProgress(), runsPlayed }, 500, 960, seed), coach })
}

test('coaching covers the first runs and never the daily lake', () => {
  assert.equal(runSetupFor(defaultProgress(), 500, 960, 1).coach, true)
  assert.equal(runSetupFor({ ...defaultProgress(), runsPlayed: COACH_RUNS - 1 }, 500, 960, 1).coach, true)
  assert.equal(runSetupFor({ ...defaultProgress(), runsPlayed: COACH_RUNS }, 500, 960, 1).coach, false)
  assert.equal(coached(0, true), false)
})

test('the ghost waits for the led first loop, then shows; a still thumb is nudged every few seconds', () => {
  const state = firstRuns(0, 3)
  const coach = createCoach()
  const events: RunEvent[] = []
  const shownAt: number[] = []
  const nudgesAt: number[] = []
  let loopAt = Infinity
  while (state.time < 29) {
    step(state, thumb(state, 0, 250), events)
    if (events.some((e) => e.type === 'loop') && loopAt === Infinity) loopAt = state.time
    if (updateCoach(coach, state, events)) nudgesAt.push(state.time)
    if (coach.show) shownAt.push(state.time)
    events.length = 0
  }
  assert.ok(loopAt < 5, `led loop at ${loopAt}`)
  assert.ok(shownAt.length > 0 && shownAt[0] > loopAt, 'no ghost before the led loop')
  assert.ok(shownAt[0] - loopAt < 1.5, 'ghost soon after it')
  assert.equal(state.loops, 1, 'a thumb held still does not draw loops by itself')
  assert.ok(nudgesAt.length >= 2, `nudges ${nudgesAt}`)
  assert.ok(Math.abs(nudgesAt[0] - loopAt - NUDGE_AFTER) < 0.05)
  assert.ok(Math.abs(nudgesAt[1] - nudgesAt[0] - NUDGE_AFTER) < 0.05)
})

test('a thumb that follows the ghost closes its own loops, with and without the led start', () => {
  for (const runsPlayed of [0, 2]) {
    let landed = 0
    for (let seed = 1; seed <= 20; seed++) {
      const state = firstRuns(runsPlayed, seed)
      const coach = createCoach()
      const events: RunEvent[] = []
      let selfLoops = 0
      let offset = { x: 0, y: 250 }
      while (!state.ended && state.time < 20) {
        if (coach.show && coach.target) {
          const p = ghostPoint(state, coach.target, 170)
          offset = { x: p.x - state.skater.x, y: p.y - state.skater.y }
        }
        const led = state.setup.tutorial === true && state.loops === 0
        const before = state.loops
        step(state, thumb(state, offset.x, offset.y), events)
        if (state.loops > before && !led) selfLoops++
        updateCoach(coach, state, events)
        events.length = 0
      }
      if (selfLoops > 0) landed++
    }
    assert.ok(landed >= 19, `run ${runsPlayed + 1}: ${landed}/20 runs with a self-drawn loop`)
  }
})

test('coached runs finish a slowly drawn half loop round a cluster; later runs do not', () => {
  const play = (coach: boolean, seed: number): number => {
    const state = firstRuns(2, seed, coach)
    state.items = state.items.filter((i) => i.bornAt !== -1)
    const events: RunEvent[] = []
    let angle = Math.PI / 2
    let loops = 0
    while (!state.ended && state.time < 25) {
      // The critic's slow circle: the thumb goes round the skater at 0.9 rad/s, a circle longer than the blade.
      if (state.time > 1) angle += 0.9 / 60
      step(state, thumb(state, Math.cos(angle) * 170, Math.sin(angle) * 170), events)
      loops += events.filter((e) => e.type === 'loop').length
      events.length = 0
    }
    return loops
  }
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
  const coachedLoops = seeds.map((seed) => play(true, seed))
  assert.ok(coachedLoops.filter((n) => n > 0).length >= 3, `coached: ${coachedLoops}`)
  assert.equal(seeds.reduce((sum, seed) => sum + play(false, seed), 0), 0, 'without the help the circle is longer than the blade')
})

test('the target is a cluster worth a multiplier whose ghost circle fits on the ice', () => {
  const state = firstRuns(3, 1)
  state.started = true
  const item = (id: number, cluster: number, x: number, y: number): Item => ({ id, kind: 'coin', x, y, vx: 0, vy: 0, bornAt: 0, nudgedAt: -Infinity, cluster })
  state.skater.x = 250
  state.skater.y = 500
  // Near but against the shore, near but only two coins, and a little farther in open ice.
  state.items = [item(1, 10, 20, 480), item(2, 10, 24, 500), item(3, 10, 22, 520), item(4, 11, 250, 420), item(5, 11, 262, 420), item(6, 12, 380, 600), item(7, 12, 392, 600), item(8, 12, 386, 612)]
  const target = pickTarget(state, null)
  assert.equal(target?.cluster, 12)
})
