import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { defaultProgress, migrate } from './progress.ts'

/** Saves written by the game logic of earlier commits (see the commit in each file name). */
const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`./saves/${name}.json`, import.meta.url), 'utf8'))

test('historical saves keep their economy: coins and upgrade levels', () => {
  for (const name of ['v1-938793f', 'v2-2e36599', 'v3-e3fd391', 'v4-de56980']) {
    const progress = migrate(fixture(name))
    const saved = fixture(name) as { coins: number; runsPlayed: number; bestRun: number }
    assert.equal(progress.coins, saved.coins, name)
    assert.deepEqual(progress.upgrades, { blade: 2, speed: 1, stamina: 1 }, name)
    assert.equal(progress.runsPlayed, saved.runsPlayed, name)
    assert.equal(progress.bestRun, saved.bestRun, name)
  }
})

test('historical saves keep what the player owns: outfits, relics and the lake score', () => {
  for (const name of ['v2-2e36599', 'v3-e3fd391']) {
    const progress = migrate(fixture(name))
    assert.deepEqual(progress.outfits, ['classic', 'pine'], name)
    assert.equal(progress.outfit, 'pine', name)
    assert.deepEqual(progress.relics, ['feather'], name)
    assert.deepEqual(progress.topRuns, { pond: [1000], mountain: [1000], forest: [300] }, name)
    assert.deepEqual(progress.trails, ['frost'], name)
  }
  const v4 = migrate(fixture('v4-de56980'))
  assert.deepEqual(v4.outfits, ['classic', 'arctic', 'pine'])
  assert.equal(v4.outfit, 'pine')
  assert.deepEqual(v4.topRuns, { pond: [1000], mountain: [1000], forest: [300] })
  assert.equal(v4.settings.control, 'joystick')
  const v1 = migrate(fixture('v1-938793f'))
  assert.deepEqual(v1.outfits, ['classic'])
  assert.equal(v1.settings.control, 'follow', 'the old two-halves default')
})

test('historical saves keep the daily streak', () => {
  for (const name of ['v2-2e36599', 'v3-e3fd391', 'v4-de56980']) {
    assert.deepEqual(migrate(fixture(name)).daily, { day: '2026-12-17', best: 60, lastDone: '2026-12-17', streak: 2 }, name)
  }
  assert.deepEqual(migrate(fixture('v1-938793f')).daily, defaultProgress().daily)
})

test('a malformed save never throws and every field recovers on its own', () => {
  const v4 = fixture('v4-de56980') as Record<string, unknown>
  const hostile: unknown[] = [
    { toString: null },
    { valueOf: null, toString: null },
    'many',
    [3],
    null,
    Number.NaN,
    -5,
  ]
  for (const bad of hostile) {
    for (const field of ['coins', 'runsPlayed', 'bestRun', 'upgrades', 'missions', 'lake', 'bestByLake', 'topRuns', 'relics', 'outfit', 'outfits', 'trail', 'trails', 'daily', 'settings']) {
      assert.doesNotThrow(() => migrate({ ...v4, [field]: bad }), `${field}: ${JSON.stringify(bad)}`)
    }
  }
  const progress = migrate({ ...v4, coins: { toString: null }, upgrades: { blade: { toString: null }, speed: '3', stamina: 1e300 } })
  assert.equal(progress.coins, 0)
  assert.deepEqual(progress.upgrades, { blade: 0, speed: 0, stamina: 8 })
  assert.deepEqual(progress.outfits, ['classic', 'arctic', 'pine'], 'the other fields survive')
  assert.equal(progress.daily.streak, 2)
})

test('a malformed save gets primitive types and finite ranges', () => {
  const progress = migrate({
    version: 4,
    coins: JSON.parse('1e400'),
    runsPlayed: -3,
    bestRun: 12.7,
    bestByLake: { pond: 'x', mountain: 40, nowhere: 9 },
    topRuns: { pond: [{ toString: null }, 50, Infinity], forest: 'x' },
    missions: ['pond-bestLoop6', 7, null, 'pond-bestLoop6'],
    daily: { day: 20261217, best: '9', lastDone: '2026-12-17T00:00', streak: -1 },
    settings: { control: { toString: null }, shake: 5, sound: 'no', music: 0, reduceFlash: true },
    outfits: 'pine',
    trails: [['mint']],
  })
  assert.equal(progress.coins, 0, 'Infinity is not a coin count')
  assert.equal(progress.runsPlayed, 0)
  assert.equal(progress.bestRun, 12)
  assert.deepEqual(progress.bestByLake, { mountain: 40 })
  assert.deepEqual(progress.topRuns, { pond: [50], mountain: [40] })
  assert.deepEqual(progress.missions, ['pond-bestLoop6'])
  assert.deepEqual(progress.daily, { day: null, best: 0, lastDone: null, streak: 0 })
  assert.deepEqual(progress.settings, { ...defaultProgress().settings, shake: 1, reduceFlash: true })
  assert.deepEqual(progress.outfits, ['classic'])
  assert.deepEqual(progress.trails, ['frost'])
})

test('a save that is not an object or has an unknown version starts fresh', () => {
  for (const raw of [null, 'save', 42, [], { version: '4' }, { version: 99, coins: 5 }]) assert.deepEqual(migrate(raw), defaultProgress())
})
