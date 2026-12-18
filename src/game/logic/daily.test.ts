import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyRun, dailySettled, defaultProgress, runSetupFor, type RunSummary } from './progress.ts'
import { DAILY_REWARD, dailyChallenge, dailyReward, dayKey, previousDay } from './daily.ts'

test('the daily seed is the same for the same day and differs between days', () => {
  const a = dailyChallenge('2026-12-18', ['pond', 'mountain', 'forest'])
  const b = dailyChallenge('2026-12-18', ['pond', 'mountain', 'forest'])
  assert.deepEqual(a, b)
  const seeds = new Set(Array.from({ length: 30 }, (_, i) => dailyChallenge(dayKey(Date.UTC(2026, 0, 1 + i)), ['pond']).seed))
  assert.equal(seeds.size, 30)
})

test('the daily lake comes only from unlocked lakes and twists vary', () => {
  const lakes = new Set<string>()
  const twists = new Set<string>()
  for (let i = 0; i < 60; i++) {
    const c = dailyChallenge(dayKey(Date.UTC(2027, 0, 1 + i)), ['pond', 'mountain'])
    lakes.add(c.lake)
    twists.add(c.twist)
  }
  assert.deepEqual([...lakes].sort(), ['mountain', 'pond'])
  assert.ok(twists.size >= 4)
})

test('day keys are UTC and previous day crosses months', () => {
  assert.equal(dayKey(Date.UTC(2026, 11, 31, 23, 59)), '2026-12-31')
  assert.equal(previousDay('2027-03-01'), '2027-02-28')
})

test('the daily setup uses the challenge seed and no relic', () => {
  const challenge = dailyChallenge('2026-12-18', ['pond'])
  const setup = runSetupFor({ ...defaultProgress(), runsPlayed: 5 }, 500, 900, 123, challenge)
  assert.equal(setup.seed, challenge.seed)
  assert.equal(setup.relic, null)
})

function dailyRun(day: string, coins: number): RunSummary {
  const challenge = dailyChallenge(day, ['pond'])
  const none = { coin: 0, gem: 0, amber: 0, orb: 0, fish: 0, relic: 0 }
  return { lake: challenge.lake, coins, loops: 5, breaks: 0, collapses: 0, bestLoop: 20, bestStreak: 9, cleanLoops: 5, caught: none, relics: [], daily: challenge }
}

test('reaching the target pays once per day and builds a streak', () => {
  let progress = defaultProgress()
  const day1 = applyRun(progress, dailyRun('2026-12-18', 500))
  assert.equal(day1.dailyDone, true)
  assert.deepEqual(day1.completed, [], 'missions do not count in the daily')
  assert.equal(day1.progress.coins, 500 + DAILY_REWARD)
  progress = day1.progress
  const again = applyRun(progress, dailyRun('2026-12-18', 600))
  assert.equal(again.dailyDone, false)
  assert.equal(again.progress.daily.best, 600)
  const day2 = applyRun(again.progress, dailyRun('2026-12-19', 500))
  assert.equal(day2.progress.daily.streak, 2)
  assert.equal(day2.bonus, dailyReward(2))
  const gap = applyRun(day2.progress, dailyRun('2026-12-22', 500))
  assert.equal(gap.progress.daily.streak, 1, 'a missed day restarts the streak')
})

test('a claim dated before the last claimed day pays nothing (clock set back, then restored)', () => {
  const today = applyRun(defaultProgress(), dailyRun('2026-12-18', 500)).progress
  const rolledBack = applyRun(today, dailyRun('2026-12-17', 500))
  assert.equal(rolledBack.dailyDone, false)
  assert.equal(rolledBack.bonus, 0)
  assert.deepEqual(rolledBack.progress.daily, today.daily, 'the record and the streak stay on the later day')
  const restored = applyRun(rolledBack.progress, dailyRun('2026-12-18', 700))
  assert.equal(restored.dailyDone, false, 'the restored day was already paid')
  assert.equal(restored.progress.daily.best, 700)
  assert.equal(dailySettled(today.daily, '2026-12-17'), true)
  assert.equal(dailySettled(today.daily, '2026-12-19'), false)
})

test('a daily run below target records the best but pays no bonus', () => {
  const outcome = applyRun(defaultProgress(), dailyRun('2026-12-18', 5))
  assert.equal(outcome.dailyDone, false)
  assert.equal(outcome.bonus, 0)
  assert.equal(outcome.progress.daily.best, 5)
})
