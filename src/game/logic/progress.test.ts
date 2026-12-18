import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LAKES, MISSIONS, OUTFITS, RELICS, UPGRADES, lakeMissions, type ItemKind } from './config.ts'
import {
  applyRun,
  buyOutfit,
  buyUpgrade,
  defaultProgress,
  doubleRunCoins,
  isLakeUnlocked,
  migrate,
  nextUpgrade,
  runSetupFor,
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

test('two missions on a lake unlock the next one, which becomes the destination', () => {
  const outcome = applyRun(defaultProgress(), summary)
  assert.deepEqual(outcome.completed, ['pond-bestLoop6', 'pond-runCoins85', 'pond-streak3'])
  assert.deepEqual(outcome.unlocked, ['mountain'])
  assert.equal(outcome.progress.lake, 'mountain')
  const rewards = lakeMissions('pond').reduce((s, m) => s + m.reward, 0)
  assert.equal(outcome.bonus, rewards)
  assert.equal(outcome.progress.coins, 90 + rewards)
  assert.equal(isLakeUnlocked(outcome.progress, 'forest'), false)
})

test('one mission alone does not unlock the next lake', () => {
  const outcome = applyRun(defaultProgress(), { ...summary, coins: 20, bestLoop: 6, bestStreak: 1 })
  assert.deepEqual(outcome.completed, ['pond-bestLoop6'])
  assert.deepEqual(outcome.unlocked, [])
  assert.equal(outcome.progress.lake, 'pond')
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
  const outcome = applyRun(done, { ...summary, lake: 'mountain', coins: 200, bestLoop: 9, bestStreak: 5 })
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
  assert.equal(progress.version, 3)
  assert.equal(progress.coins, 140)
  assert.deepEqual(progress.upgrades, { blade: 3, speed: UPGRADES[1].costs.length, stamina: 0 })
  assert.deepEqual(progress.missions, ['pond-bestLoop5', 'pond-runCoins40'].filter((id) => MISSIONS.some((m) => m.id === id)))
  assert.equal(progress.lake, 'pond', 'a lake that is no longer unlocked falls back to the pond')
  assert.equal(progress.settings.control, 'one-button')
  assert.equal(progress.settings.music, true)
  assert.deepEqual(migrate('garbage'), defaultProgress())
  assert.deepEqual(migrate({ version: 7 }), defaultProgress())
})

test('steering defaults to following the finger', () => {
  assert.equal(defaultProgress().settings.control, 'follow')
})

test('older saves move from the old two-halves default to follow steering, deliberate picks stay', () => {
  const v2 = (control: string) => migrate({ ...defaultProgress(), version: 2, settings: { ...defaultProgress().settings, control, sound: false } })
  assert.equal(v2('two-halves').settings.control, 'follow')
  assert.equal(v2('two-halves').settings.sound, false, 'other settings survive')
  assert.equal(v2('one-button').settings.control, 'one-button')
  assert.equal(migrate({ version: 1, settings: {} }).settings.control, 'follow')
  // From version 3 on every stored scheme was picked by the player.
  for (const control of ['follow', 'joystick', 'two-halves', 'one-button'] as const) {
    assert.equal(migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control } }).settings.control, control)
  }
  assert.equal(migrate({ ...defaultProgress(), settings: { ...defaultProgress().settings, control: 'tilt' } }).settings.control, 'follow')
})

test('missions done under the old coin targets stay done', () => {
  const v2 = migrate({ ...defaultProgress(), version: 2, missions: ['pond-bestLoop6', 'pond-runCoins70', 'mountain-runCoins130'] })
  assert.deepEqual(v2.missions, ['pond-bestLoop6', 'pond-runCoins85', 'mountain-runCoins160'])
  assert.equal(isLakeUnlocked(v2, 'mountain'), true)
})
