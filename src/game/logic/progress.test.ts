import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FOLLOW_ASSIST_BY_RUN, LAKES, MISSIONS, OUTFITS, RELICS, SCORED_RUNS, TRAILS, UPGRADES, lakeMissions, type ItemKind } from './config.ts'
import {
  applyRun,
  buyOutfit,
  buyTrail,
  buyUpgrade,
  defaultProgress,
  doubleRunCoins,
  followAssist,
  isLakeUnlocked,
  lakeScore,
  lakeStars,
  migrate,
  nextUpgrade,
  runSetupFor,
  withTopRun,
  type Progress,
  type RunSummary,
} from './progress.ts'

const none: Record<ItemKind, number> = { coin: 0, gem: 0, amber: 0, orb: 0, fish: 0, relic: 0 }
const summary: RunSummary = {
  lake: 'pond',
  coins: 90,
  loops: 6,
  breaks: 1,
  collapses: 0,
  bestLoop: 6,
  bestStreak: 3,
  cleanLoops: 3,
  caught: { ...none, coin: 30 },
  relics: [],
  daily: null,
}

test('first run is short, later runs use stamina', () => {
  const progress = defaultProgress()
  assert.equal(runSetupFor(progress, 600, 900, 1).duration, 30)
  assert.equal(runSetupFor({ ...progress, runsPlayed: 1 }, 600, 900, 1).duration, 35)
})

test('two missions and two stars on a lake unlock the next one, which becomes the destination', () => {
  const [, two] = LAKES[0].stars
  // Two runs that complete all three missions but leave the lake score short of two stars.
  let progress: Progress = defaultProgress()
  let outcome = applyRun(progress, { ...summary, coins: Math.floor(two / 3) })
  assert.deepEqual(outcome.completed, ['pond-bestLoop6', 'pond-streak3', 'pond-loops6'])
  assert.deepEqual(outcome.unlocked, [], 'missions alone do not open the next lake')
  progress = outcome.progress
  outcome = applyRun(progress, { ...summary, coins: Math.floor(two / 3) })
  assert.equal(lakeStars(outcome.progress, 'pond'), 1)
  assert.deepEqual(outcome.unlocked, [])
  // The third run takes the score of the three best runs over two stars.
  const last = two - 2 * Math.floor(two / 3)
  outcome = applyRun(outcome.progress, { ...summary, coins: last })
  assert.ok(lakeScore(outcome.progress, 'pond') >= two)
  assert.equal(outcome.starsBefore, 1)
  assert.equal(outcome.starsAfter, 2)
  assert.deepEqual(outcome.unlocked, ['mountain'])
  assert.equal(outcome.progress.lake, 'mountain')
  assert.equal(isLakeUnlocked(outcome.progress, 'forest'), false)
  const rewards = lakeMissions('pond').reduce((sum, m) => sum + m.reward, 0)
  assert.equal(outcome.progress.coins, Math.floor(two / 3) * 2 + last + rewards)
})

test('two stars with one mission do not unlock the next lake', () => {
  const outcome = applyRun(defaultProgress(), { ...summary, coins: LAKES[0].stars[2], bestLoop: 6, bestStreak: 1, loops: 2 })
  assert.deepEqual(outcome.completed, ['pond-bestLoop6'])
  assert.equal(outcome.starsAfter, 3)
  assert.deepEqual(outcome.unlocked, [])
  assert.equal(outcome.progress.lake, 'pond')
})

test('the lake score adds up the best runs only, and the daily lake does not count', () => {
  assert.deepEqual(withTopRun([50, 30, 10], 40), [50, 40, 30])
  assert.deepEqual(withTopRun([], 20), [20])
  assert.equal(SCORED_RUNS, 3)
  let progress = defaultProgress()
  for (const coins of [10, 90, 40, 70, 5]) progress = applyRun(progress, { ...summary, coins }).progress
  assert.deepEqual(progress.topRuns.pond, [90, 70, 40])
  assert.equal(lakeScore(progress, 'pond'), 200)
  const daily = applyRun(progress, { ...summary, coins: 999, daily: { day: '2026-12-18', lake: 'pond', twist: 'calm', target: 10, seed: 1 } })
  assert.deepEqual(daily.progress.topRuns.pond, [90, 70, 40])
})

test('follow steering orbit help fades out after the first runs', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 10, 100].map(followAssist), [1, 1, 0.6, 0.3, 0, 0, 0])
  for (let i = 1; i < FOLLOW_ASSIST_BY_RUN.length; i++) assert.ok(FOLLOW_ASSIST_BY_RUN[i] <= FOLLOW_ASSIST_BY_RUN[i - 1])
  const setup = (runsPlayed: number) => runSetupFor({ ...defaultProgress(), runsPlayed }, 500, 900, 1)
  assert.equal(setup(0).assist, 1)
  assert.equal(setup(0).tutorial, true)
  assert.equal(setup(1).tutorial, true)
  assert.equal(setup(2).tutorial, false)
  assert.equal(setup(4).assist, 0)
  const daily = runSetupFor({ ...defaultProgress(), runsPlayed: 1 }, 500, 900, 1, { day: '2026-12-18', lake: 'pond', twist: 'calm', target: 10, seed: 1 })
  assert.equal(daily.assist ?? 0, 0, 'the daily lake has no help')
  assert.equal(daily.tutorial ?? false, false)
})

test('economy invariants: steep late upgrades, rising stars, a coin sink bigger than the upgrades', () => {
  for (const u of UPGRADES) {
    // The first four levels stay cheap; from the fifth on each costs at least 2.5 times the fourth.
    assert.ok(u.costs[4] >= u.costs[3] * 2.5, `${u.id} level 5 jumps`)
    assert.ok(u.costs.slice(0, 4).every((c) => c <= 150), `${u.id} early levels cheap`)
  }
  const upgradesTotal = UPGRADES.reduce((sum, u) => sum + u.costs.reduce((a, b) => a + b, 0), 0)
  assert.ok(upgradesTotal >= 10_000, `upgrades cost ${upgradesTotal} in all`)
  const trailsTotal = TRAILS.reduce((sum, x) => sum + x.cost, 0)
  assert.ok(trailsTotal >= upgradesTotal * 0.8, `trails cost ${trailsTotal}`)
  assert.equal(TRAILS[0].cost, 0)
  for (let i = 1; i < TRAILS.length; i++) assert.ok(TRAILS[i].cost > TRAILS[i - 1].cost)
  for (const [i, lake] of LAKES.entries()) {
    assert.ok(lake.stars[0] < lake.stars[1] && lake.stars[1] < lake.stars[2], `${lake.id} stars rise`)
    if (i > 0) assert.ok(lake.stars[1] >= LAKES[i - 1].stars[1], `${lake.id} asks at least as much as the lake before`)
    // Three runs are needed for two stars from the third lake on: one lucky run is not enough.
    if (i >= 2) assert.ok(lake.stars[1] > 600 * 0.8, `${lake.id} two stars need more than one great run`)
  }
  // Missions are about how the player skates; coins only make stars.
  for (const m of MISSIONS) assert.notEqual(m.kind, 'runCoins')
})

test('trails are bought once and worn', () => {
  const rich = { ...defaultProgress(), coins: 1000 }
  assert.equal(defaultProgress().trail, 'frost')
  const bought = buyTrail(rich, 'mint')!
  assert.equal(bought.coins, 1000 - TRAILS[1].cost)
  assert.equal(bought.trail, 'mint')
  assert.equal(buyTrail(bought, 'frost')!.coins, bought.coins, 'wearing an owned trail is free')
  assert.equal(buyTrail(defaultProgress(), 'prism'), null)
})

test('missions complete once only', () => {
  const first = applyRun(defaultProgress(), summary).progress
  assert.deepEqual(applyRun({ ...first, lake: 'pond' }, summary).completed, [])
})

test('economy invariants: every lake has three missions, rewards are positive, prices rise', () => {
  for (const lake of LAKES) {
    assert.equal(lakeMissions(lake.id).length, 3, lake.id)
    assert.equal(RELICS[lake.id].length, 3)
  }
  assert.equal(new Set(MISSIONS.map((m) => m.id)).size, MISSIONS.length, 'mission ids are unique')
  for (const m of MISSIONS) assert.ok(m.reward > 0 && m.target > 0)
  for (const u of UPGRADES) {
    assert.equal(u.values.length, u.costs.length + 1)
    for (let i = 1; i < u.costs.length; i++) assert.ok(u.costs[i] > u.costs[i - 1], `${u.id} cost rises`)
    for (let i = 1; i < u.values.length; i++) assert.ok(u.values[i] > u.values[i - 1], `${u.id} value rises`)
  }
  // The first upgrade is affordable after one modest first run.
  assert.ok(Math.min(...UPGRADES.map((u) => u.costs[0])) <= 20)
  // Each lake is opened by the one before it, in a single chain.
  LAKES.forEach((lake, i) => assert.equal(lake.unlockedBy, i === 0 ? null : LAKES[i - 1].id))
})

test('upgrades cost coins, never go negative and stop at max level', () => {
  let progress = { ...defaultProgress(), coins: 100_000 }
  const levels = UPGRADES[0].costs.length
  for (let i = 0; i < levels; i++) progress = buyUpgrade(progress, 'blade')!
  assert.equal(progress.upgrades.blade, levels)
  assert.equal(buyUpgrade(progress, 'blade'), null)
  assert.equal(buyUpgrade(defaultProgress(), 'speed'), null)
  assert.equal(nextUpgrade(defaultProgress())?.id, 'blade')
})

test('coin outfits are bought once, earned outfits are granted by missions', () => {
  const rich = { ...defaultProgress(), coins: 1000 }
  const bought = buyOutfit(rich, 'pine')!
  assert.equal(bought.coins, 880)
  assert.equal(bought.outfit, 'pine')
  assert.equal(buyOutfit(bought, 'pine')!.coins, 880, 'wearing an owned outfit is free')
  assert.equal(buyOutfit(rich, 'arctic'), null, 'mission outfit is not for sale')
  const all = OUTFITS.find((o) => o.id === 'arctic')!
  assert.ok('lake' in all.unlock)
  const done = { ...defaultProgress(), lake: 'mountain' as const, missions: lakeMissions('pond').map((m) => m.id) }
  const outcome = applyRun(done, { ...summary, lake: 'mountain', coins: 200, bestLoop: 9, bestStreak: 5, cleanLoops: 4 })
  assert.deepEqual(outcome.outfits, ['arctic'])
  assert.ok(outcome.progress.outfits.includes('arctic'))
})

test('relics go into the album once', () => {
  const outcome = applyRun(defaultProgress(), { ...summary, relics: ['bell'] })
  assert.deepEqual(outcome.newRelics, ['bell'])
  assert.deepEqual(applyRun(outcome.progress, { ...summary, relics: ['bell'] }).newRelics, [])
  assert.equal(runSetupFor({ ...outcome.progress, runsPlayed: 3, lake: 'pond' }, 500, 900, 1).relic, 'key-round')
})

test('rewarded double coins adds the run coins once more', () => {
  const after = applyRun(defaultProgress(), summary).progress
  assert.equal(doubleRunCoins(after, summary).coins, after.coins + 90)
})

test('a personal best is reported only when beaten', () => {
  assert.equal(applyRun(defaultProgress(), summary).personalBest, false, 'the first run on a lake sets the bar')
  const first = applyRun({ ...defaultProgress(), runsPlayed: 1, bestByLake: { pond: 10 } }, summary)
  assert.equal(first.personalBest, true)
  assert.equal(applyRun({ ...first.progress, lake: 'pond' }, { ...summary, coins: 10 }).personalBest, false)
})

test('version 1 saves migrate with coins, levels and renamed missions', () => {
  const v1 = { version: 1, coins: 140, upgrades: { blade: 3, speed: 9, stamina: -2 }, missions: ['pond-loop5', 'pond-earn40', 'gone'], lake: 'fjord', runsPlayed: 12, bestRun: 90, settings: { control: 'one-button' } }
  const progress = migrate(v1)
  assert.equal(progress.version, 4)
  assert.equal(progress.coins, 140)
  assert.deepEqual(progress.upgrades, { blade: 3, speed: UPGRADES[1].costs.length, stamina: 0 })
  assert.deepEqual(progress.missions, ['pond-bestLoop5', 'pond-runCoins40'].filter((id) => MISSIONS.some((m) => m.id === id)))
  assert.equal(progress.lake, 'pond', 'a lake that is no longer unlocked falls back to the pond')
  assert.equal(progress.settings.control, 'one-button')
  assert.equal(progress.settings.music, true)
  assert.deepEqual(migrate('garbage'), defaultProgress())
  assert.deepEqual(migrate({ version: 7 }), defaultProgress())
})

test('steering defaults to heading toward the finger', () => {
  assert.equal(defaultProgress().settings.control, 'follow')
})

test('a save on the old drag default gets hold-to-steer; drag and the other picks stay', () => {
  const v4 = (control: string) => migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control, music: false } })
  assert.equal(v4('follow').settings.control, 'follow')
  assert.equal(v4('follow').settings.music, false, 'other settings survive')
  for (const control of ['drag', 'joystick', 'two-halves', 'one-button'] as const) assert.equal(v4(control).settings.control, control)
})

test('older saves move from the old two-halves default to follow steering, deliberate picks stay', () => {
  const v2 = (control: string) => migrate({ ...defaultProgress(), version: 2, settings: { ...defaultProgress().settings, control, sound: false } })
  assert.equal(v2('two-halves').settings.control, 'follow')
  assert.equal(v2('two-halves').settings.sound, false, 'other settings survive')
  assert.equal(v2('one-button').settings.control, 'one-button')
  assert.equal(migrate({ version: 1, settings: {} }).settings.control, 'follow')
  // From version 3 on every stored scheme was picked by the player.
  for (const control of ['follow', 'drag', 'joystick', 'two-halves', 'one-button'] as const) {
    assert.equal(migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control } }).settings.control, control)
  }
  assert.equal(migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control: 'tilt' } }).settings.control, 'follow')
})

test('version 3 saves keep missions that still exist and start the lake score from the best run', () => {
  const v3 = migrate({ ...defaultProgress(), version: 3, missions: ['pond-bestLoop6', 'pond-runCoins85', 'forest-loops9'], bestByLake: { pond: 120 }, topRuns: undefined, trail: undefined, trails: undefined })
  assert.deepEqual(v3.missions, ['pond-bestLoop6', 'forest-loops7'])
  assert.deepEqual(v3.topRuns, { pond: [120] })
  assert.equal(v3.trail, 'frost')
  assert.deepEqual(v3.trails, ['frost'])
  const v4 = migrate({ ...defaultProgress(), topRuns: { pond: [5, 'x', 80, 30, 60] }, trails: ['mint', 'bogus'], trail: 'mint' })
  assert.deepEqual(v4.topRuns, { pond: [80, 60, 30] })
  assert.deepEqual(v4.trails, ['frost', 'mint'])
  assert.equal(v4.trail, 'mint')
  assert.equal(migrate({ ...defaultProgress(), trail: 'prism' }).trail, 'frost', 'a trail not owned is not worn')
  // Before version 4 'joystick' was the floating stick: a deliberate pick, now called 'drag'; in version 4 'joystick' is the finger option.
  assert.equal(migrate({ ...defaultProgress(), version: 3, settings: { ...defaultProgress().settings, control: 'joystick' } }).settings.control, 'drag')
  assert.equal(migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control: 'joystick' } }).settings.control, 'joystick')
})
