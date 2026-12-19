// Playtest stand-in: the autopilot with a human reaction delay (as in the independent critique).
// 1. First-loop timing window.  2. Per-lake earnings and mission rates at plausible upgrade levels.
// 3. Whole careers from a fresh save: runs to the first upgrade, minutes to each lake and to the end.
// Usage: node tools/human-sim.ts [runsPerLake] [careers]
import { botFollowInput, botInput, botStickInput, botTraceInput, createBotMemory } from '../src/game/logic/bot.ts'
import { LAKES, lakeById, lakeMissions, type LakeId, type UpgradeId } from '../src/game/logic/config.ts'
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
import { createCoach, ghostPoint, updateCoach } from '../src/game/logic/coach.ts'
import { createRun, step, type Item, type RunEvent, type RunState, type SteerInput } from '../src/game/logic/run.ts'

/**
 * 'touch': the default on phones, hold-to-steer. The camera holds the skater in place on screen, so a thumb is a
 * direction from him at thumb distance: the bot names a direction and the thumb sits THUMB_REACH units that way,
 * re-read every step as the skater moves (the point on the ice under a still thumb moves with him).
 * 'follow': the same scheme with a mouse on the whole lake (still camera): the bot names a point on the ice.
 * 'drag': the floating stick option; the bot names a direction.
 */
type Scheme = 'one-button' | 'two-halves' | 'touch' | 'follow' | 'drag'
/** Hold-to-steer on a phone: how far from the skater (world units) the thumb usually rests. */
const THUMB_REACH = 170
/** A finger that lands within this many units of where it already rests is not a new decision. */
const SAME_SPOT = 16
/** A thumb turned less than this (radians) is not a new decision; also the spread of where it ends up. */
const STICK_STEP = 0.15
/** Seconds between runs: results, a look at the shop, the tap to start. */
const OVERHEAD = 15

/**
 * A simulated player. `mean`/`jitter`: reaction delay in seconds. `every`: seconds between looks at the
 * lake (a new decision). `spread`: how far (units) the finger lands from where the player meant.
 * Follow steering: `trace` players lead the skater round a group with the finger once the orbit help has
 * faded; `hold` players keep the finger on the group (what the critic's mouse player did).
 */
interface Player {
  label: string
  mean: number
  jitter: number
  every: number
  spread: number
  style: 'trace' | 'hold'
}

/** The bot decides at the player's pace, and each change of mind reaches the ice only after a reaction delay. */
function humanInput(player: Player, seed: number, scheme: Scheme) {
  const { mean, jitter, every, spread } = player
  const memory = createBotMemory()
  const random = createRng(seed)
  const gauss = () => (random() + random() + random() - 1.5) * 2
  const pending: { at: number; input: SteerInput }[] = []
  let decided: SteerInput = { left: false, right: false }
  let applied: SteerInput = decided
  let nextLook = 0
  const changed = (a: SteerInput, b: SteerInput): boolean => {
    if (a.left !== b.left || a.right !== b.right || !a.target !== !b.target || (a.aim === undefined) !== (b.aim === undefined)) return true
    if (a.aim !== undefined && b.aim !== undefined) return Math.abs(a.aim - b.aim) > STICK_STEP
    return a.target !== undefined && b.target !== undefined && Math.hypot(a.target.x - b.target.x, a.target.y - b.target.y) > SAME_SPOT
  }
  // Hold-to-steer on a phone: the thumb rests THUMB_REACH units from the skater in the chosen direction.
  const thumb = (state: RunState, input: SteerInput): SteerInput => {
    if (scheme !== 'touch' || input.aim === undefined) return input
    const s = state.skater
    return { left: false, right: false, coast: true, direct: true, target: { x: s.x + Math.cos(input.aim) * THUMB_REACH, y: s.y + Math.sin(input.aim) * THUMB_REACH } }
  }
  return (state: RunState): SteerInput => {
    const helped = (state.setup.assist ?? 0) >= 0.5
    const wanted =
      scheme === 'follow'
        ? player.style === 'trace' && !helped
          ? botTraceInput(state, memory)
          : botFollowInput(state, memory)
        : scheme === 'drag' || scheme === 'touch'
          ? botStickInput(state, memory)
          : botInput(state, memory, scheme)
    if (!state.started) return thumb(state, wanted)
    if (state.time >= nextLook && changed(wanted, decided)) {
      nextLook = state.time + every * (0.7 + random() * 0.6)
      decided = wanted
      const landed = wanted.target
        ? { ...wanted, target: { x: wanted.target.x + gauss() * spread, y: wanted.target.y + gauss() * spread } }
        : wanted.aim !== undefined
          ? { ...wanted, aim: wanted.aim + gauss() * STICK_STEP }
          : wanted
      pending.push({ at: state.time + Math.max(0.03, mean + jitter * gauss()), input: landed })
    }
    while (pending.length > 0 && pending[0].at <= state.time) applied = pending.shift()!.input
    return thumb(state, applied)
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
function followSpotTolerance(assist: number): number {
  let tried = 0
  let caught = 0
  for (let ox = -40; ox <= 40; ox += 8) {
    for (let oy = -40; oy <= 40; oy += 8) {
      if (Math.hypot(ox, oy) > 40) continue
      const pond = lakeById('pond')
      const state = createRun({ lake: { ...pond, hazards: [], itemTarget: 0 }, width: 500, height: 960, duration: 30, trailLength: 650, speed: 170, seed: 3, relic: null, assist })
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
function firstLoopSeconds(player: Player, seed: number, scheme: Scheme): number {
  const state = createRun(runSetupFor(defaultProgress(), 500, 900, seed))
  const input = humanInput(player, seed * 7919, scheme)
  const events: RunEvent[] = []
  while (!state.ended) {
    step(state, input(state), events)
    if (events.some((e) => e.type === 'loop')) return state.time
    events.length = 0
  }
  return Infinity
}

/**
 * A brand-new player on a phone with the default hold-to-steer who has not understood it yet: `hold` puts a
 * thumb down low and keeps it still, `tap` taps random spots now and then, `wander` moves the thumb to a random
 * spot every second or so. The camera holds the skater in place on screen, so a still thumb is a fixed offset
 * from him on the ice. Seconds to the first paying loop of the first run.
 */
function newcomerFirstLoop(kind: 'hold' | 'tap' | 'wander', seed: number, width: number, height: number): number {
  const random = createRng(seed)
  const state = createRun(runSetupFor(defaultProgress(), width, height, seed))
  const spot = () => ({ x: (random() - 0.5) * 360, y: kind === 'hold' ? 200 + random() * 120 : (random() - 0.35) * 600 })
  let down = true
  let offset = spot()
  let next = kind === 'tap' ? 0.15 : kind === 'wander' ? 0.6 + random() : Infinity
  const events: RunEvent[] = []
  while (!state.ended && state.time < 30) {
    if (state.time >= next) {
      if (kind === 'tap') {
        down = !down
        if (down) offset = spot()
        next = state.time + (down ? 0.12 : 0.4 + random() * 1.2)
      } else {
        offset = spot()
        next = state.time + 0.6 + random()
      }
    }
    const s = state.skater
    step(state, { left: false, right: false, coast: true, ...(down ? { press: true, target: { x: s.x + offset.x, y: s.y + offset.y } } : {}) }, events)
    if (events.some((e) => e.type === 'loop')) return state.time
    events.length = 0
  }
  return Infinity
}

type Newcomer = 'still' | 'imitator' | 'late' | 'circler'

/**
 * The first runs of a newcomer on a phone (hold-to-steer, camera on the skater), against the coach.
 * `still`: the thumb goes down low and stays (the critic's player; ignores the ghost).
 * `imitator`: thumb down low and still until the ghost thumb shows, then puts the thumb where it is, re-reading it
 * every 0.25 s after a 0.35 ± 0.1 s reaction, landing ±20° off.
 * `late`: as `still` until the first nudge, then as `imitator`.
 * `circler`: after 2 s turns the thumb slowly round the skater (0.9 rad/s, the critic's slow circle).
 * `assist`: the closing help of the coached runs (off = only the ghost).
 */
function coachedRun(kind: Newcomer, runsPlayed: number, seed: number, assist: boolean): { selfLoops: number; firstSelf: number; coins: number } {
  const random = createRng(seed * 31 + runsPlayed)
  const setup = runSetupFor({ ...defaultProgress(), runsPlayed }, 500, 960, seed)
  const state = createRun({ ...setup, coach: assist })
  const coach = createCoach()
  const events: RunEvent[] = []
  let offset = { x: (random() - 0.5) * 360, y: 200 + random() * 120 }
  let following = false
  let nextLook = 0
  const pending: { at: number; offset: { x: number; y: number } }[] = []
  let ledLoops = 0
  let firstSelf = Infinity
  let circleAngle = Math.atan2(offset.y, offset.x)
  while (!state.ended) {
    const s = state.skater
    if (!following && ((kind === 'imitator' && coach.show) || (kind === 'late' && coach.nudges > 0))) following = true
    if (following && state.time >= nextLook && coach.target && (coach.show || kind === 'late')) {
      nextLook = state.time + 0.25
      const aim = ghostPoint(state, coach.target, THUMB_REACH)
      const angle = Math.atan2(aim.y - s.y, aim.x - s.x) + (random() - 0.5) * 2 * (Math.PI / 9)
      pending.push({ at: state.time + 0.35 + (random() - 0.5) * 0.2, offset: { x: Math.cos(angle) * THUMB_REACH, y: Math.sin(angle) * THUMB_REACH } })
    }
    while (pending.length && pending[0].at <= state.time) offset = pending.shift()!.offset
    if (kind === 'circler' && state.time > 2) {
      circleAngle += 0.9 * (1 / 60)
      offset = { x: Math.cos(circleAngle) * THUMB_REACH, y: Math.sin(circleAngle) * THUMB_REACH }
    }
    const before = state.loops
    const tutorialLoop = state.setup.tutorial === true && state.loops === 0
    step(state, { left: false, right: false, coast: true, direct: true, press: true, target: { x: s.x + offset.x, y: s.y + offset.y } }, events)
    if (state.loops > before) {
      if (tutorialLoop) ledLoops++
      else if (firstSelf === Infinity) firstSelf = state.time
    }
    updateCoach(coach, state, events)
    events.length = 0
  }
  return { selfLoops: state.loops - ledLoops, firstSelf, coins: state.coins }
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
  /** Minutes until the last lake opened, and until every upgrade was at its top level. */
  allLakesAt: number
  maxedAt: number
  coinsByLake: Partial<Record<LakeId, number[]>>
  runs: number
  /** Coins left over at the end, with no trail bought (what the trails have to soak up). */
  coinsAtEnd: number
}

const isMaxed = (p: Progress) => (['blade', 'speed', 'stamina'] as const).every((id) => upgradeCost(p, id) === null)

/** A whole career on the current lake (always the newest one) until all lakes are open and every upgrade is maxed. */
function career(player: Player, seed: number, scheme: Scheme, maxMinutes = 120): Career {
  let progress = defaultProgress()
  let seconds = 0
  const result: Career = { firstUpgradeRun: 0, lakeAt: { pond: 0 }, allLakesAt: Infinity, maxedAt: Infinity, coinsByLake: {}, runs: 0, coinsAtEnd: 0 }
  const last = LAKES[LAKES.length - 1].id
  while (seconds < maxMinutes * 60) {
    const state = createRun(runSetupFor(progress, 500, 900, seed * 1000 + result.runs))
    playRun(state, humanInput(player, seed * 7919 + result.runs, scheme))
    seconds += state.time + OVERHEAD
    result.runs++
    const summary = summarize(state)
    ;(result.coinsByLake[summary.lake] ??= []).push(summary.coins)
    const outcome = applyRun(progress, summary)
    for (const id of outcome.unlocked) result.lakeAt[id] = seconds / 60
    if (outcome.unlocked.includes(last)) result.allLakesAt = seconds / 60
    const before = progress.upgrades
    progress = shop(outcome.progress)
    if (!result.firstUpgradeRun && progress.upgrades !== before && Object.values(progress.upgrades).some((l) => l > 0)) result.firstUpgradeRun = result.runs
    if (result.maxedAt === Infinity && isMaxed(progress)) result.maxedAt = seconds / 60
    if (result.allLakesAt < Infinity && result.maxedAt < Infinity) break
  }
  result.coinsAtEnd = progress.coins
  return result
}

const runsPerLake = Number(process.argv[2] ?? 60)
const careers = Number(process.argv[3] ?? 8)
const section = process.env.SIM ?? 'all'
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

if (section === 'all' || section === 'window') {
  const window = firstLoopWindow()
  process.stdout.write(`first-loop window (cluster ahead, hold start): ${window.from.toFixed(2)}–${window.to.toFixed(2)} s = ${(window.to - window.from + 0.01).toFixed(2)} s\n`)
  process.stdout.write(`follow: finger spots within 40 units of the cluster that catch all four: with orbit help ${Math.round(followSpotTolerance(1) * 100)}%, without ${Math.round(followSpotTolerance(0) * 100)}%\n`)
}

const PLAYERS: Player[] = [
  { label: 'decent (reaction 0.15±0.05 s, looks every 0.1 s, ±10)', mean: 0.15, jitter: 0.05, every: 0.1, spread: 10, style: 'trace' },
  { label: 'slow (reaction 0.32±0.10 s, looks every 0.25 s, ±20)', mean: 0.32, jitter: 0.1, every: 0.25, spread: 20, style: 'trace' },
  { label: 'holder (critic: cursor on the richest group, 0.2 s, ±15)', mean: 0.2, jitter: 0.05, every: 0.2, spread: 15, style: 'hold' },
]
const ONLY = process.env.PLAYERS?.split(',').map(Number)
if (ONLY) PLAYERS.splice(0, PLAYERS.length, ...PLAYERS.filter((_, i) => ONLY.includes(i)))
const SCHEMES = (process.env.SCHEMES?.split(',') ?? ['touch', 'follow', 'drag', 'two-halves']) as Scheme[]

if (section === 'all' || section === 'first') {
  for (const [label, width, height] of [['phone 390×844', 500, 960], ['phone 360×740', 500, 940], ['desktop', 900, 500]] as const) {
    for (const kind of ['hold', 'tap', 'wander'] as const) {
      const times = Array.from({ length: runsPerLake }, (_, i) => newcomerFirstLoop(kind, i + 1, width, height)).sort((a, b) => a - b)
      const within = (sec: number) => Math.round((times.filter((x) => x <= sec).length / times.length) * 100)
      process.stdout.write(`newcomer ${kind.padEnd(6)} ${label}: first paying loop median ${times[Math.floor(times.length / 2)].toFixed(1)} s, within 10 s ${within(10)}%, slowest ${times[times.length - 1].toFixed(1)} s\n`)
    }
  }
  for (const player of PLAYERS) {
    for (const scheme of SCHEMES) {
      const times = Array.from({ length: runsPerLake }, (_, i) => firstLoopSeconds(player, i + 1, scheme)).sort((a, b) => a - b)
      const within = (sec: number) => Math.round((times.filter((x) => x <= sec).length / times.length) * 100)
      process.stdout.write(`${player.label}, ${scheme}: first paying loop median ${times[Math.floor(times.length / 2)].toFixed(1)} s, within 5 s ${within(5)}%, within 10 s ${within(10)}%\n`)
    }
  }
}

if (section === 'all' || section === 'coach') {
  process.stdout.write('\nfirst runs on a phone against the coach (pond, 500×960, ' + runsPerLake + ' runs each): self-drawn loops (not the led first loop)\n')
  for (const kind of ['still', 'imitator', 'late', 'circler'] as const) {
    for (const assist of [false, true]) {
      const cells: string[] = []
      for (const runsPlayed of [0, 1, 2]) {
        const results = Array.from({ length: runsPerLake }, (_, i) => coachedRun(kind, runsPlayed, i + 1, assist))
        const any = results.filter((r) => r.selfLoops > 0).length
        const loops = results.reduce((a, r) => a + r.selfLoops, 0) / results.length
        const firsts = results.filter((r) => r.firstSelf < Infinity).map((r) => r.firstSelf)
        const first = firsts.length ? median(firsts).toFixed(1) + ' s' : '–'
        const coins = results.reduce((a, r) => a + r.coins, 0) / results.length
        cells.push(`run ${runsPlayed + 1}: ≥1 own loop ${Math.round((any / results.length) * 100)}%, ${loops.toFixed(1)} own loops, ${coins.toFixed(0)} coins, first own loop at ${first}`)
      }
      process.stdout.write(`  ${kind.padEnd(8)} closing help ${assist ? 'on ' : 'off'}  ${cells.join(' | ')}\n`)
    }
  }
}

if (section === 'all' || section === 'lakes') {
  // Upgrade levels a player plausibly owns when arriving at each lake (from the career runs).
  const arrival = (index: number): Record<UpgradeId, number> => {
    const l = Math.min(8, Math.round(index * 0.75))
    return { blade: l, speed: Math.max(0, l - 1), stamina: l }
  }
  for (const player of PLAYERS) for (const scheme of SCHEMES) {
    process.stdout.write(`\n${player.label}, ${scheme}, per lake after the orbit help has faded (${runsPerLake} runs)\n`)
    for (const [index, lake] of LAKES.entries()) {
      const progress: Progress = { ...defaultProgress(), runsPlayed: 5, lake: lake.id, upgrades: arrival(index) }
      const done = new Map(lakeMissions(lake.id).map((m) => [m.id, 0]))
      let coins = 0
      let loops = 0
      let breaks = 0
      const stars = [0, 0, 0]
      for (let seed = 1; seed <= runsPerLake; seed++) {
        const state = playRun(createRun(runSetupFor(progress, 500, 900, seed)), humanInput(player, seed * 7919, scheme))
        coins += state.coins
        loops += state.loops
        breaks += state.breaks + state.collapses
        for (let k = 0; k < 3; k++) if (state.coins >= lake.stars[k]) stars[k]++
        const summary = summarize(state)
        for (const m of lakeMissions(lake.id)) if (missionValue(m.id, summary) >= m.target) done.set(m.id, done.get(m.id)! + 1)
      }
      const pct = (n: number) => `${Math.round((n / runsPerLake) * 100)}%`
      const missions = [...done].map(([id, n]) => `${id.replace(`${lake.id}-`, '')} ${pct(n)}`).join('  ')
      process.stdout.write(
        `  ${lake.id.padEnd(9)} lvl ${arrival(index).blade} coins ${(coins / runsPerLake).toFixed(0).padStart(4)}  loops ${(loops / runsPerLake).toFixed(1)}  breaks ${(breaks / runsPerLake).toFixed(1)}  one run ≥ star score ${lake.stars.join("/")}: ${stars.map(pct).join(" ")}  ${missions}\n`,
      )
    }
  }
}

if (section === 'all' || section === 'career') {
  for (const player of PLAYERS) for (const scheme of SCHEMES) {
    const results = Array.from({ length: careers }, (_, i) => career(player, i + 1, scheme))
    process.stdout.write(`\n${player.label}, ${scheme}, ${careers} careers from a fresh save (median)\n`)
    process.stdout.write(`  first upgrade after run ${median(results.map((r) => r.firstUpgradeRun))}\n`)
    for (const lake of LAKES) {
      const at = results.map((r) => r.lakeAt[lake.id] ?? Infinity)
      const coins = results.flatMap((r) => r.coinsByLake[lake.id] ?? [])
      const avg = coins.length ? (coins.reduce((a, b) => a + b, 0) / coins.length).toFixed(0) : '–'
      process.stdout.write(`  ${lake.id.padEnd(9)} reached ${median(at).toFixed(1).padStart(5)} min   coins/run ${String(avg).padStart(4)}   runs ${(coins.length / careers).toFixed(1)}\n`)
    }
    const all = results.flatMap((r) => Object.values(r.coinsByLake).flat())
    process.stdout.write(`  coins/run over the career ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(0)}\n`)
    process.stdout.write(`  all lakes open ${median(results.map((r) => r.allLakesAt)).toFixed(1)} min, all upgrades maxed ${median(results.map((r) => r.maxedAt)).toFixed(1)} min, runs ${median(results.map((r) => r.runs))}, coins left for trails ${median(results.map((r) => r.coinsAtEnd))}\n`)
  }
}
