import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyRun, buyUpgrade, defaultProgress, isLakeUnlocked, runSetupFor, type RunSummary } from './progress.ts'

const summary: RunSummary = { lake: 'pond', coins: 45, loops: 6, breaks: 1, bestLoop: 5, bestStreak: 3, fishCaught: 0 }

test('first run is short, later runs use stamina', () => {
  const progress = defaultProgress()
  assert.equal(runSetupFor(progress, 600, 900, 1).duration, 30)
  assert.equal(runSetupFor({ ...progress, runsPlayed: 1 }, 600, 900, 1).duration, 35)
})

test('completing both pond missions unlocks the mountain lake', () => {
  const outcome = applyRun(defaultProgress(), summary)
  assert.deepEqual(outcome.completed, ['pond-loop5', 'pond-earn40'])
  assert.deepEqual(outcome.unlocked, ['mountain'])
  assert.equal(outcome.progress.lake, 'mountain', 'the new lake becomes the next destination')
  assert.equal(outcome.progress.coins, 45)
  assert.equal(isLakeUnlocked(outcome.progress, 'fjord'), false)
})

test('a run without an unlock keeps the chosen lake', () => {
  const outcome = applyRun(defaultProgress(), { ...summary, coins: 5, bestLoop: 2 })
  assert.deepEqual(outcome.unlocked, [])
  assert.equal(outcome.progress.lake, 'pond')
})

test('steering defaults to two screen halves, one button stays available', () => {
  assert.equal(defaultProgress().settings.control, 'two-halves')
  assert.equal(defaultProgress().settings.music, true)
})

test('missions complete once only', () => {
  const first = applyRun(defaultProgress(), summary).progress
  assert.deepEqual(applyRun(first, summary).completed, [])
})

test('upgrades cost coins and stop at max level', () => {
  let progress = { ...defaultProgress(), coins: 10_000 }
  for (let i = 0; i < 5; i++) {
    const next = buyUpgrade(progress, 'blade')
    assert.ok(next)
    progress = next
  }
  assert.equal(progress.upgrades.blade, 5)
  assert.equal(buyUpgrade(progress, 'blade'), null)
  assert.equal(buyUpgrade(defaultProgress(), 'speed'), null)
})
