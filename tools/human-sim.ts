// Playtest stand-in: the autopilot with a human reaction delay (as in the independent critique).
// 1. First-loop timing window.  2. Per-lake earnings and mission rates at plausible upgrade levels.
// 3. Whole careers from a fresh save: runs to the first upgrade, minutes to each lake and to the end.
// Usage: node tools/human-sim.ts [runsPerLake] [careers]
import { botFollowInput, botInput, botStickInput, createBotMemory } from '../src/game/logic/bot.ts'
import { LAKES, MISSIONS_TO_UNLOCK, lakeById, lakeMissions, type LakeId, type UpgradeId } from '../src/game/logic/config.ts'
import {
  applyRun,
  buyUpgrade,
  defaultProgress,
  missionValue,
  runSetupFor,
  summarize,
  upgradeCost,
  type Progress,
} from '../src/game/logic/progress.ts'
import { createRng } from '../src/game/logic/rng.ts'
import { createRun, step, type Item, type RunEvent, type RunState, type SteerInput } from '../src/game/logic/run.ts'

type Scheme = 'one-button' | 'two-halves' | 'follow' | 'joystick'
/** A finger that lands within this many units of where it already rests is not a new decision. */
const SAME_SPOT = 16
/** A thumb turned less than this (radians) is not a new decision; also the spread of where it ends up. */
const STICK_STEP = 0.15
/** Spread of where a finger lands around the spot the player meant, in world units. */
const FINGER_SPREAD = 10
/** Seconds between runs: results, a look at the shop, the tap to start. */
const OVERHEAD = 15

/** The bot decides every step, but each change of mind reaches the ice only after a reaction delay. */
function humanInput(mean: number, jitter: number, seed: number, scheme: Scheme) {
  const memory = createBotMemory()
  const random = createRng(seed)
  const gauss = () => (random() + random() + random() - 1.5) * 2
  const pending: { at: number; input: SteerInput }[] = []
  let decided: SteerInput = { left: false, right: false }
  let applied: SteerInput = decided
  const changed = (a: SteerInput, b: SteerInput): boolean => {
    if (a.left !== b.left || a.right !== b.right || !a.target !== !b.target || (a.aim === undefined) !== (b.aim === undefined)) return true
    if (a.aim !== undefined && b.aim !== undefined) return Math.abs(a.aim - b.aim) > STICK_STEP
    return a.target !== undefined && b.target !== undefined && Math.hypot(a.target.x - b.target.x, a.target.y - b.target.y) > SAME_SPOT
  }
  return (state: RunState): SteerInput => {
    const wanted = scheme === 'follow' ? botFollowInput(state, memory) : scheme === 'joystick' ? botStickInput(state, memory) : botInput(state, memory, scheme)
    if (!state.started) return wanted
    if (changed(wanted, decided)) {
      decided = wanted
      const landed = wanted.target
        ? { ...wanted, target: { x: wanted.target.x + gauss() * FINGER_SPREAD, y: wanted.target.y + gauss() * FINGER_SPREAD } }
        : wanted.aim !== undefined
          ? { ...wanted, aim: wanted.aim + gauss() * STICK_STEP }
          : wanted
      pending.push({ at: state.time + Math.max(0.03, mean + jitter * gauss()), input: landed })
    }
    while (pending.length > 0 && pending[0].at <= state.time) applied = pending.shift()!.input
    return applied
  }
}

function playRun(state: RunState, input: (s: RunState) => SteerInput): RunState {
  const events: RunEvent[] = []
  while (!state.ended) {
    step(state, input(state), events)
    events.length = 0
  }
  return state
}

/** Range of hold start times that catch all four coins of a cluster 230 units ahead. */
function firstLoopWindow(): { from: number; to: number } {
  const hits: number[] = []
  for (let t = 0.5; t <= 2.5; t += 0.01) {
    const pond = lakeById('pond')
    const state = createRun({ lake: { ...pond, hazards: [], itemTarget: 0 }, width: 500, height: 960, duration: 30, trailLength: 650, speed: 170, seed: 3, relic: null })
    const centre = { x: state.skater.x - 52, y: state.skater.y - 230 }
    state.items = [0, 1, 2, 3].map(
      (i): Item => ({ id: 900 + i, kind: 'coin', x: centre.x + Math.cos(i * 2.399963) * 26 * 0.62 * Math.sqrt(i + 0.4), y: centre.y + Math.sin(i * 2.399963) * 26 * 0.62 * Math.sqrt(i + 0.4), vx: 0, vy: 0, bornAt: 0, nudgedAt: -Infinity, cluster: 1 }),
    )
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

/** Follow steering on the same cluster: share of finger spots within 40 units of its centre that catch all four coins. */
function followSpotTolerance(): number {
  let tried = 0
  let caught = 0
  for (let ox = -40; ox <= 40; ox += 8) {
    for (let oy = -40; oy <= 40; oy += 8) {
      if (Math.hypot(ox, oy) > 40) continue
      const pond = lakeById('pond')
      const state = createRun({ lake: { ...pond, hazards: [], itemTarget: 0 }, width: 500, height: 960, duration: 30, trailLength: 650, speed: 170, seed: 3, relic: null })
      const centre = { x: state.skater.x - 52, y: state.skater.y - 230 }
      state.items = [0, 1, 2, 3].map(
        (i): Item => ({ id: 900 + i, kind: 'coin', x: centre.x + Math.cos(i * 2.399963) * 26 * 0.62 * Math.sqrt(i + 0.4), y: centre.y + Math.sin(i * 2.399963) * 26 * 0.62 * Math.sqrt(i + 0.4), vx: 0, vy: 0, bornAt: 0, nudgedAt: -Infinity, cluster: 1 }),
      )
      const target = { x: centre.x + ox, y: centre.y + oy }
      const events: RunEvent[] = []
      while (state.time < 6 && state.loops === 0 && !events.some((e) => e.type === 'emptyLoop')) step(state, { left: false, right: false, target }, events)
      const loop = events.find((e) => e.type === 'loop')
      tried++
      if (loop && loop.type === 'loop' && loop.items.length === 4) caught++
    }
  }
  return caught / tried
}

/** Seconds from the first input to the first paying loop on a first run (fresh save, Frozen Pond). */
function firstLoopSeconds(mean: number, jitter: number, seed: number, scheme: Scheme): number {
  const state = createRun(runSetupFor(defaultProgress(), 500, 900, seed))
  const input = humanInput(mean, jitter, seed * 7919, scheme)
  const events: RunEvent[] = []
  while (!state.ended) {
    step(state, input(state), events)
    if (events.some((e) => e.type === 'loop')) return state.time
    events.length = 0
  }
  return Infinity
}

/** Buys the cheapest affordable upgrade until nothing is affordable (what most players do). */
function shop(progress: Progress): Progress {
  for (;;) {
    let pick: UpgradeId | null = null
    let cheapest = Infinity
    for (const id of ['blade', 'stamina', 'speed'] as const) {
      const cost = upgradeCost(progress, id)
      if (cost !== null && cost <= progress.coins && cost < cheapest) {
        cheapest = cost
        pick = id
      }
    }
    if (!pick) return progress
    progress = buyUpgrade(progress, pick)!
  }
}

interface Career {
  firstUpgradeRun: number
  lakeAt: Partial<Record<LakeId, number>>
  finishedAt: number
  coinsByLake: Partial<Record<LakeId, number[]>>
  runs: number
}

function career(mean: number, jitter: number, seed: number, scheme: Scheme, maxMinutes = 120): Career {
  let progress = defaultProgress()
  let seconds = 0
  const result: Career = { firstUpgradeRun: 0, lakeAt: { pond: 0 }, finishedAt: Infinity, coinsByLake: {}, runs: 0 }
  const last = LAKES[LAKES.length - 1].id
  while (seconds < maxMinutes * 60) {
    const state = createRun(runSetupFor(progress, 500, 900, seed * 1000 + result.runs))
    playRun(state, humanInput(mean, jitter, seed * 7919 + result.runs, scheme))
    seconds += state.time + OVERHEAD
    result.runs++
    const summary = summarize(state)
    ;(result.coinsByLake[summary.lake] ??= []).push(summary.coins)
    const outcome = applyRun(progress, summary)
    for (const id of outcome.unlocked) result.lakeAt[id] = seconds / 60
    const before = progress.upgrades
    progress = shop(outcome.progress)
    if (!result.firstUpgradeRun && progress.upgrades !== before && Object.values(progress.upgrades).some((l) => l > 0)) result.firstUpgradeRun = result.runs
    const doneOnLast = lakeMissions(last).filter((m) => progress.missions.includes(m.id)).length
    if (doneOnLast >= MISSIONS_TO_UNLOCK) {
      result.finishedAt = seconds / 60
      break
    }
  }
  return result
}

const runsPerLake = Number(process.argv[2] ?? 60)
const careers = Number(process.argv[3] ?? 8)
const section = process.env.SIM ?? 'all'

if (section === 'all' || section === 'window') {
  const window = firstLoopWindow()
  process.stdout.write(`first-loop window (cluster ahead, hold start): ${window.from.toFixed(2)}–${window.to.toFixed(2)} s = ${(window.to - window.from + 0.01).toFixed(2)} s\n`)
  process.stdout.write(`follow: finger spots within 40 units of the cluster that catch all four: ${Math.round(followSpotTolerance() * 100)}%\n`)
}

const PLAYERS = [
  ['decent 0.15±0.08 s', 0.15, 0.08],
  ['slow 0.25±0.10 s', 0.25, 0.1],
] as const
const SCHEMES = (process.env.SCHEMES?.split(',') ?? ['two-halves', 'follow', 'joystick']) as Scheme[]

if (section === 'all' || section === 'first') {
  for (const [label, mean, jitter] of PLAYERS) {
    for (const scheme of SCHEMES) {
      const times = Array.from({ length: runsPerLake }, (_, i) => firstLoopSeconds(mean, jitter, i + 1, scheme)).sort((a, b) => a - b)
      const within = (s: number) => Math.round((times.filter((t) => t <= s).length / times.length) * 100)
      process.stdout.write(`${label}, ${scheme}: first paying loop median ${times[Math.floor(times.length / 2)].toFixed(1)} s, within 5 s ${within(5)}%, within 20 s ${within(20)}%\n`)
    }
  }
}

if (section === 'all' || section === 'lakes') {
  // Upgrade levels a player plausibly owns when arriving at each lake (from the career runs).
  const arrival = (index: number): Record<UpgradeId, number> => {
    const l = Math.min(8, Math.round(index * 1.1))
    return { blade: l, speed: Math.max(0, l - 1), stamina: l }
  }
  for (const [label, mean, jitter] of PLAYERS) for (const scheme of SCHEMES) {
    process.stdout.write(`\n${label}, ${scheme}, per lake (${runsPerLake} runs)\n`)
    for (const [index, lake] of LAKES.entries()) {
      const progress: Progress = { ...defaultProgress(), runsPlayed: 5, lake: lake.id, upgrades: arrival(index) }
      const done = new Map(lakeMissions(lake.id).map((m) => [m.id, 0]))
      let coins = 0
      let breaks = 0
      let collapses = 0
      for (let seed = 1; seed <= runsPerLake; seed++) {
        const state = playRun(createRun(runSetupFor(progress, 500, 900, seed)), humanInput(mean, jitter, seed * 7919, scheme))
        coins += state.coins
        breaks += state.breaks
        collapses += state.collapses
        const summary = summarize(state)
        for (const m of lakeMissions(lake.id)) if (missionValue(m.id, summary) >= m.target) done.set(m.id, done.get(m.id)! + 1)
      }
      const missions = [...done].map(([id, n]) => `${id.replace(`${lake.id}-`, '')} ${Math.round((n / runsPerLake) * 100)}%`).join('  ')
      process.stdout.write(
        `  ${lake.id.padEnd(9)} lvl ${arrival(index).blade} coins ${(coins / runsPerLake).toFixed(0).padStart(4)}  breaks ${(breaks / runsPerLake).toFixed(1)}  sunk ${(collapses / runsPerLake).toFixed(1)}  ${missions}\n`,
      )
    }
  }
}

if (section === 'all' || section === 'career') {
  for (const [label, mean, jitter] of PLAYERS) for (const scheme of SCHEMES) {
    const results = Array.from({ length: careers }, (_, i) => career(mean, jitter, i + 1, scheme))
    const median = (values: number[]) => {
      const sorted = [...values].sort((a, b) => a - b)
      return sorted[Math.floor(sorted.length / 2)]
    }
    process.stdout.write(`\n${label}, ${scheme}, ${careers} careers from a fresh save (median)\n`)
    process.stdout.write(`  first upgrade after run ${median(results.map((r) => r.firstUpgradeRun))}\n`)
    for (const lake of LAKES) {
      const at = results.map((r) => r.lakeAt[lake.id] ?? Infinity)
      const coins = results.flatMap((r) => r.coinsByLake[lake.id] ?? [])
      const avg = coins.length ? (coins.reduce((a, b) => a + b, 0) / coins.length).toFixed(0) : '–'
      process.stdout.write(`  ${lake.id.padEnd(9)} reached ${median(at).toFixed(1).padStart(5)} min   coins/run ${String(avg).padStart(4)}   runs ${(coins.length / careers).toFixed(1)}\n`)
    }
    process.stdout.write(`  all lakes done ${median(results.map((r) => r.finishedAt)).toFixed(1)} min, runs ${median(results.map((r) => r.runs))}\n`)
  }
}
