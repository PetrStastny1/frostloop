// Playtest stand-in: the autopilot with human reaction delay, as in the independent critique.
// Measures the first-loop timing window and how often a decent player completes each mission.
// Usage: node tools/human-sim.ts [runsPerLake]
import { botInput, createBotMemory } from '../src/game/logic/bot.ts'
import { LAKES, UPGRADES, lakeById, type LakeId, type UpgradeId } from '../src/game/logic/config.ts'
import { missionTarget, missionValue, summarize } from '../src/game/logic/progress.ts'
import { createRng } from '../src/game/logic/rng.ts'
import { createRun, step, type RunEvent, type RunState, type SteerInput } from '../src/game/logic/run.ts'

type Scheme = 'one-button' | 'two-halves'

/** The bot decides every step, but each change of mind reaches the ice only after a reaction delay. */
function humanInput(mean: number, jitter: number, seed: number, scheme: Scheme) {
  const memory = createBotMemory()
  const random = createRng(seed)
  const pending: { at: number; input: SteerInput }[] = []
  let decided: SteerInput = { left: false, right: false }
  let applied: SteerInput = decided
  return (state: RunState): SteerInput => {
    const wanted = botInput(state, memory, scheme)
    if (!state.started) return wanted
    if (wanted.left !== decided.left || wanted.right !== decided.right) {
      decided = wanted
      const gauss = (random() + random() + random() - 1.5) * 2
      pending.push({ at: state.time + Math.max(0.03, mean + jitter * gauss), input: wanted })
    }
    while (pending.length > 0 && pending[0].at <= state.time) applied = pending.shift()!.input
    return applied
  }
}

/** Range of hold start times that catch all four coins of a cluster 230 units ahead (the old first-run layout). */
function firstLoopWindow(): { from: number; to: number } {
  const hits: number[] = []
  for (let t = 0.5; t <= 2.5; t += 0.01) {
    const state = createRun({ lake: lakeById('pond'), width: 500, height: 960, duration: 30, trailLength: 520, speed: 170, seed: 3 })
    state.items = []
    state.hazards = []
    state.setup = { ...state.setup, lake: { ...state.setup.lake, hazards: [], itemTarget: 0 } }
    const centre = { x: state.skater.x - 52, y: state.skater.y - 230 }
    const offsets = [0, 1, 2, 3].map((i) => ({ a: i * 2.399963, d: 26 * 0.62 * Math.sqrt(i + 0.4) }))
    state.items = offsets.map((o, i) => ({ id: 900 + i, kind: 'coin', x: centre.x + Math.cos(o.a) * o.d, y: centre.y + Math.sin(o.a) * o.d, vx: 0, vy: 0, bornAt: 0, nudgedAt: -Infinity }))
    state.started = true
    const events: RunEvent[] = []
    while (state.time < t + 4 && state.loops === 0 && !events.some((e) => e.type === 'emptyLoop')) {
      step(state, state.time < t ? { left: false, right: false } : { left: true, right: false }, events)
    }
    const loop = events.find((e) => e.type === 'loop')
    if (loop && loop.type === 'loop' && loop.items.length === 4) hits.push(t)
  }
  return { from: hits[0] ?? 0, to: hits[hits.length - 1] ?? 0 }
}

/** Upgrade levels a player plausibly owns when they arrive at each lake. */
const LEVELS: Record<LakeId, Record<UpgradeId, number>> = {
  pond: { blade: 0, speed: 0, stamina: 0 },
  mountain: { blade: 1, speed: 1, stamina: 1 },
  fjord: { blade: 2, speed: 2, stamina: 2 },
}

function value(id: UpgradeId, level: number): number {
  return UPGRADES.find((u) => u.id === id)!.values[level]
}

const runs = Number(process.argv[2] ?? 120)
const window = firstLoopWindow()
process.stdout.write(`first-loop window (cluster ahead, hold start): ${window.from.toFixed(2)}–${window.to.toFixed(2)} s = ${(window.to - window.from + 0.01).toFixed(2)} s\n`)

for (const [label, mean, jitter] of [
  ['decent 0.15±0.08 s', 0.15, 0.08],
  ['slow 0.25±0.10 s', 0.25, 0.1],
] as const) {
  for (const scheme of ['two-halves', 'one-button'] as const) {
    process.stdout.write(`\n${label}, ${scheme}\n`)
    for (const lake of LAKES) {
      const levels = LEVELS[lake.id]
      const done = new Map<string, number>(lake.missions.map((id) => [id, 0]))
      let coins = 0
      let firstLoop = 0
      let noOpeningLoop = 0
      for (let seed = 1; seed <= runs; seed++) {
        const duration = lake.id === 'pond' && seed % 4 === 1 ? 30 : value('stamina', levels.stamina)
        const state = createRun({ lake, width: 500, height: 960, duration, trailLength: value('blade', levels.blade), speed: value('speed', levels.speed), seed })
        const input = humanInput(mean, jitter, seed * 7919, scheme)
        const events: RunEvent[] = []
        let first = -1
        while (!state.ended) {
          step(state, input(state), events)
          if (first < 0 && state.loops > 0) first = state.time
        }
        if (first < 0 || first > 6) noOpeningLoop++
        firstLoop += first < 0 ? duration : first
        coins += state.coins
        const summary = summarize(state)
        for (const id of lake.missions) if (missionValue(id, summary) >= missionTarget(id)) done.set(id, done.get(id)! + 1)
      }
      const missions = [...done].map(([id, n]) => `${id} ${Math.round((n / runs) * 100)}%`).join('  ')
      process.stdout.write(
        `  ${lake.id.padEnd(9)} coins ${(coins / runs).toFixed(0).padStart(4)}  firstLoop ${(firstLoop / runs).toFixed(1)}s  noLoopIn6s ${noOpeningLoop}/${runs}  ${missions}\n`,
      )
    }
  }
}
