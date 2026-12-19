import {
  ALL_RELICS,
  FIRST_RUN_SECONDS,
  FOLLOW_ASSIST_BY_RUN,
  TUTORIAL_RUNS,
  LAKES,
  MISSIONS,
  MISSIONS_TO_UNLOCK,
  OUTFITS,
  RELICS,
  SCORED_RUNS,
  STARS_TO_UNLOCK,
  TRAILS,
  starsFor,
  lakeById,
  lakeMissions,
  missionById,
  outfitById,
  upgradeById,
  type ItemKind,
  type LakeId,
  type OutfitId,
  type TrailId,
  type UpgradeId,
} from './config.ts'
import { dailyReward, previousDay, twistedLake, type DailyChallenge } from './daily.ts'
import { coached } from './coach.ts'
import type { RunSetup, RunState } from './run.ts'

/**
 * 'follow' (default): hold anywhere and the skater heads toward the finger or cursor; the camera keeps him ahead
 * of it. 'drag': the thumb drags a floating stick. 'joystick' ("Finger"): the skater chases the fingertip itself.
 */
export type ControlScheme = 'follow' | 'drag' | 'joystick' | 'two-halves' | 'one-button'

export interface Settings {
  control: ControlScheme
  /** Screen shake strength 0..1. */
  shake: number
  sound: boolean
  music: boolean
  reduceFlash: boolean
}

export interface DailyRecord {
  /** Day of the last daily attempt and the best score that day. */
  day: string | null
  best: number
  /** Last day the target was reached, and how many days in a row up to it. */
  lastDone: string | null
  streak: number
}

export interface Progress {
  version: 5
  coins: number
  upgrades: Record<UpgradeId, number>
  missions: string[]
  lake: LakeId
  runsPlayed: number
  bestRun: number
  bestByLake: Partial<Record<LakeId, number>>
  /** The best runs on each lake, highest first, at most SCORED_RUNS: their sum is the lake score. */
  topRuns: Partial<Record<LakeId, number[]>>
  relics: string[]
  outfit: OutfitId
  outfits: OutfitId[]
  trail: TrailId
  trails: TrailId[]
  daily: DailyRecord
  settings: Settings
  /** Lakes the player has opened, kept so a later change of the unlock rule never closes one again. */
  unlocked: LakeId[]
}

export interface RunSummary {
  lake: LakeId
  coins: number
  loops: number
  breaks: number
  collapses: number
  bestLoop: number
  bestStreak: number
  cleanLoops: number
  caught: Record<ItemKind, number>
  relics: string[]
  /** Set when the run was the daily challenge. */
  daily: DailyChallenge | null
}

export function defaultProgress(): Progress {
  return {
    version: 5,
    coins: 0,
    upgrades: { blade: 0, speed: 0, stamina: 0 },
    missions: [],
    lake: 'pond',
    runsPlayed: 0,
    bestRun: 0,
    bestByLake: {},
    topRuns: {},
    relics: [],
    outfit: 'classic',
    outfits: ['classic'],
    trail: 'frost',
    trails: ['frost'],
    daily: { day: null, best: 0, lastDone: null, streak: 0 },
    settings: { control: 'follow', shake: 1, sound: true, music: true, reduceFlash: false },
    unlocked: ['pond'],
  }
}

export function completedOn(progress: Progress, lake: LakeId): number {
  return lakeMissions(lake).filter((m) => progress.missions.includes(m.id)).length
}

/** Lake score: the coins of the best runs on the lake added up. One great run is not enough, nor are many poor ones. */
export function lakeScore(progress: Progress, lake: LakeId): number {
  return (progress.topRuns[lake] ?? []).reduce((sum, coins) => sum + coins, 0)
}

/** Stars (0–3) earned on a lake by its score. */
export function lakeStars(progress: Progress, lake: LakeId): number {
  return starsFor(lakeById(lake), lakeScore(progress, lake))
}

/** The best runs on a lake after one more run of `coins`. */
export function withTopRun(runs: readonly number[], coins: number): number[] {
  return [...runs, coins].sort((a, b) => b - a).slice(0, SCORED_RUNS)
}

/** The current rule: a lake opens with two missions and two stars on the lake before it. */
function earnsUnlock(progress: Progress, id: LakeId): boolean {
  const unlockedBy = lakeById(id).unlockedBy
  return unlockedBy === null || (completedOn(progress, unlockedBy) >= MISSIONS_TO_UNLOCK && lakeStars(progress, unlockedBy) >= STARS_TO_UNLOCK)
}

/** Once opened, a lake stays open. */
export function isLakeUnlocked(progress: Progress, id: LakeId): boolean {
  return progress.unlocked.includes(id) || earnsUnlock(progress, id)
}

export function unlockedLakes(progress: Progress): LakeId[] {
  return LAKES.filter((l) => isLakeUnlocked(progress, l.id)).map((l) => l.id)
}

export function upgradeValue(progress: Progress, id: UpgradeId): number {
  return upgradeById(id).values[progress.upgrades[id]]
}

/** Price of the next level, or null at max level. */
export function upgradeCost(progress: Progress, id: UpgradeId): number | null {
  return upgradeById(id).costs[progress.upgrades[id]] ?? null
}

export function buyUpgrade(progress: Progress, id: UpgradeId): Progress | null {
  const cost = upgradeCost(progress, id)
  if (cost === null || progress.coins < cost) return null
  return { ...progress, coins: progress.coins - cost, upgrades: { ...progress.upgrades, [id]: progress.upgrades[id] + 1 } }
}

/** The cheapest upgrade still to buy, so the results screen can say how far away it is. */
export function nextUpgrade(progress: Progress): { id: UpgradeId; cost: number } | null {
  let best: { id: UpgradeId; cost: number } | null = null
  for (const id of ['blade', 'speed', 'stamina'] as const) {
    const cost = upgradeCost(progress, id)
    if (cost !== null && (best === null || cost < best.cost)) best = { id, cost }
  }
  return best
}

export function outfitAvailable(progress: Progress, id: OutfitId): boolean {
  const unlock = outfitById(id).unlock
  if ('coins' in unlock) return true
  if ('lake' in unlock) return completedOn(progress, unlock.lake) === lakeMissions(unlock.lake).length
  return ALL_RELICS.every((r) => progress.relics.includes(r))
}

export function buyOutfit(progress: Progress, id: OutfitId): Progress | null {
  if (progress.outfits.includes(id)) return { ...progress, outfit: id }
  const unlock = outfitById(id).unlock
  if (!outfitAvailable(progress, id)) return null
  const cost = 'coins' in unlock ? unlock.coins : 0
  if (progress.coins < cost) return null
  return { ...progress, coins: progress.coins - cost, outfits: [...progress.outfits, id], outfit: id }
}

export function buyTrail(progress: Progress, id: TrailId): Progress | null {
  if (progress.trails.includes(id)) return { ...progress, trail: id }
  const trail = TRAILS.find((x) => x.id === id)
  if (!trail || progress.coins < trail.cost) return null
  return { ...progress, coins: progress.coins - trail.cost, trails: [...progress.trails, id], trail: id }
}

/** Outfits earned by missions or the album are granted as soon as they are earned. */
function grantEarnedOutfits(progress: Progress): { progress: Progress; granted: OutfitId[] } {
  const granted = OUTFITS.filter((o) => !('coins' in o.unlock) && !progress.outfits.includes(o.id) && outfitAvailable(progress, o.id)).map((o) => o.id)
  return { progress: granted.length ? { ...progress, outfits: [...progress.outfits, ...granted] } : progress, granted }
}

export function nextRelic(progress: Progress, lake: LakeId): string | null {
  return RELICS[lake].find((r) => !progress.relics.includes(r)) ?? null
}

/** Orbit help for follow steering after `runsPlayed` runs (1 = the skater circles a still finger, 0 = none). */
export function followAssist(runsPlayed: number): number {
  return FOLLOW_ASSIST_BY_RUN[runsPlayed] ?? 0
}

export function runSetupFor(progress: Progress, width: number, height: number, seed: number, daily: DailyChallenge | null = null): RunSetup {
  const trail = upgradeValue(progress, 'blade')
  const speed = upgradeValue(progress, 'speed')
  if (daily) {
    return {
      lake: twistedLake(daily),
      width,
      height,
      duration: upgradeValue(progress, 'stamina'),
      trailLength: daily.twist === 'longBlade' ? trail + 250 : trail,
      speed: daily.twist === 'swift' ? speed + 25 : speed,
      // The daily seed fixes the start; the run itself still varies with the player's line.
      seed: daily.seed,
      relic: null,
    }
  }
  return {
    lake: lakeById(progress.lake),
    width,
    height,
    duration: progress.runsPlayed === 0 ? FIRST_RUN_SECONDS : upgradeValue(progress, 'stamina'),
    trailLength: trail,
    speed,
    seed,
    relic: progress.runsPlayed < 2 ? null : nextRelic(progress, progress.lake),
    assist: followAssist(progress.runsPlayed),
    tutorial: progress.runsPlayed < TUTORIAL_RUNS,
    coach: coached(progress.runsPlayed, false),
  }
}

export function summarize(run: RunState, daily: DailyChallenge | null = null): RunSummary {
  return {
    lake: daily ? daily.lake : run.setup.lake.id,
    coins: run.coins,
    loops: run.loops,
    breaks: run.breaks,
    collapses: run.collapses,
    bestLoop: run.bestLoop,
    bestStreak: run.bestStreak,
    cleanLoops: run.cleanLoops,
    caught: { ...run.caught },
    relics: [...run.relics],
    daily,
  }
}

export function missionValue(id: string, summary: RunSummary): number {
  const mission = missionById(id)
  switch (mission.kind) {
    case 'bestLoop':
      return summary.bestLoop
    case 'runCoins':
      return summary.coins
    case 'streak':
      return summary.bestStreak
    case 'loops':
      return summary.loops
    case 'cleanLoops':
      return summary.cleanLoops
    case 'catch':
      return mission.item ? summary.caught[mission.item] : 0
  }
}

/**
 * The daily of `day` is settled when it was claimed that day or the claim is already on a later day. Day keys
 * compare as text; a clock set back and forward again cannot reopen a day that is behind the last claim.
 */
export function dailySettled(record: DailyRecord, day: string): boolean {
  return record.lastDone !== null && day <= record.lastDone
}

export interface RunOutcome {
  progress: Progress
  completed: string[]
  unlocked: LakeId[]
  newRelics: string[]
  outfits: OutfitId[]
  /** Coins from missions and the daily challenge, on top of the run's own coins. */
  bonus: number
  personalBest: boolean
  dailyDone: boolean
  /** Stars on the lake before and after the run (both 0 for the daily). */
  starsBefore: number
  starsAfter: number
}

export function applyRun(progress: Progress, summary: RunSummary): RunOutcome {
  // Missions only count on the lake itself, not in the daily challenge.
  const completed = summary.daily
    ? []
    : lakeMissions(summary.lake)
        .filter((m) => !progress.missions.includes(m.id) && missionValue(m.id, summary) >= m.target)
        .map((m) => m.id)
  const missionBonus = completed.reduce((sum, id) => sum + missionById(id).reward, 0)
  const newRelics = summary.relics.filter((r) => !progress.relics.includes(r))
  const previousBest = progress.bestByLake[summary.lake] ?? 0
  // Only a beaten earlier score counts; the first run on a lake is not a "record".
  const personalBest = !summary.daily && previousBest > 0 && summary.coins > previousBest

  let daily = progress.daily
  let dailyBonus = 0
  let dailyDone = false
  if (summary.daily) {
    const day = summary.daily.day
    // An older day than the one on record (a clock set back) leaves the record and the streak alone.
    if (daily.day === null || day >= daily.day) daily = { ...daily, day, best: daily.day === day ? Math.max(daily.best, summary.coins) : summary.coins }
    if (summary.coins >= summary.daily.target && !dailySettled(daily, day)) {
      const streak = daily.lastDone === previousDay(day) ? daily.streak + 1 : 1
      daily = { ...daily, lastDone: day, streak }
      dailyBonus = dailyReward(streak)
      dailyDone = true
    }
  }

  const next: Progress = {
    ...progress,
    coins: progress.coins + summary.coins + missionBonus + dailyBonus,
    missions: [...progress.missions, ...completed],
    runsPlayed: progress.runsPlayed + 1,
    bestRun: Math.max(progress.bestRun, summary.coins),
    bestByLake: summary.daily ? progress.bestByLake : { ...progress.bestByLake, [summary.lake]: Math.max(previousBest, summary.coins) },
    topRuns: summary.daily ? progress.topRuns : { ...progress.topRuns, [summary.lake]: withTopRun(progress.topRuns[summary.lake] ?? [], summary.coins) },
    relics: [...progress.relics, ...newRelics],
    daily,
  }
  const unlocked = LAKES.filter((l) => !isLakeUnlocked(progress, l.id) && isLakeUnlocked(next, l.id)).map((l) => l.id)
  next.unlocked = unlockedLakes(next)
  const { progress: withOutfits, granted } = grantEarnedOutfits(next)
  // A new lake becomes the next destination, so "skate" leads there without visiting the lake menu.
  const destination = unlocked[unlocked.length - 1] ?? withOutfits.lake
  return {
    progress: { ...withOutfits, lake: destination },
    completed,
    unlocked,
    newRelics,
    outfits: granted,
    bonus: missionBonus + dailyBonus,
    personalBest,
    dailyDone,
    starsBefore: summary.daily ? 0 : lakeStars(progress, summary.lake),
    starsAfter: summary.daily ? 0 : lakeStars(withOutfits, summary.lake),
  }
}

/** The rewarded "double coins" offer adds the run's coins once more. */
export function doubleRunCoins(progress: Progress, summary: RunSummary): Progress {
  return { ...progress, coins: progress.coins + summary.coins }
}

const LEGACY_MISSIONS: Record<string, string> = {
  'pond-loop5': 'pond-bestLoop5',
  'pond-earn40': 'pond-runCoins40',
  'mountain-loop8': 'mountain-bestLoop8',
  'fjord-loop10': 'fjord-bestLoop10',
  // Version 2 coin targets, raised in version 3 for follow steering: a mission already done stays done.
  // Coin missions ended in version 4 (coins now earn the lake's stars); the best run per lake carries them over.
  // Forest's and the canal's loop missions got easier: done stays done.
  'forest-loops9': 'forest-loops7',
  'canal-loops11': 'canal-loops9',
}

// A save is untrusted input (edited, truncated, written by an older build): every field is checked on its own,
// so one bad field falls back to its default instead of taking the rest of the progress with it.
type SavedFields = Record<string, unknown>

const isRecord = (value: unknown): value is SavedFields => typeof value === 'object' && value !== null && !Array.isArray(value)

/** A whole, non-negative, finite number; anything else is 0. */
function count(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0
}

const strings = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string'))] : [])

const isLakeId = (value: unknown): value is LakeId => LAKES.some((l) => l.id === value)

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const dayOrNull = (value: unknown): string | null => (typeof value === 'string' && DAY_KEY.test(value) ? value : null)

function migrateUpgrades(saved: unknown): Progress['upgrades'] {
  const levels = isRecord(saved) ? saved : {}
  const result = { blade: 0, speed: 0, stamina: 0 }
  for (const id of ['blade', 'speed', 'stamina'] as const) result[id] = count(levels[id], upgradeById(id).costs.length)
  return result
}

function migrateBestByLake(saved: unknown): Progress['bestByLake'] {
  const result: Progress['bestByLake'] = {}
  if (!isRecord(saved)) return result
  for (const lake of LAKES) {
    const best = count(saved[lake.id])
    if (best > 0) result[lake.id] = best
  }
  return result
}

/** Saved best runs, checked; saves before version 4 start the lake score from the best run on each lake. */
function migrateTopRuns(saved: SavedFields): Progress['topRuns'] {
  const result: Progress['topRuns'] = {}
  const topRuns = isRecord(saved.topRuns) ? saved.topRuns : {}
  const bestByLake = isRecord(saved.bestByLake) ? saved.bestByLake : {}
  for (const lake of LAKES) {
    const runs = topRuns[lake.id]
    const list: unknown[] = Array.isArray(runs) ? runs : lake.id in bestByLake ? [bestByLake[lake.id]] : []
    const clean = list.map((n) => count(n)).filter((n) => n > 0)
    if (clean.length) result[lake.id] = clean.sort((a, b) => b - a).slice(0, SCORED_RUNS)
  }
  return result
}

function migrateDaily(saved: unknown): DailyRecord {
  if (!isRecord(saved)) return defaultProgress().daily
  return { day: dayOrNull(saved.day), best: count(saved.best), lastDone: dayOrNull(saved.lastDone), streak: count(saved.streak) }
}

const CONTROL_SCHEMES: readonly ControlScheme[] = ['follow', 'drag', 'joystick', 'two-halves', 'one-button']

/**
 * Before version 3 two halves was the default and saves cannot tell it from a deliberate pick, so it becomes
 * follow steering; one button was always a choice.
 */
function migrateSettings(saved: unknown, version: number): Settings {
  const base = defaultProgress().settings
  if (!isRecord(saved)) return base
  let control = CONTROL_SCHEMES.find((c) => c === saved.control) ?? base.control
  if (version < 3 && control === 'two-halves') control = 'follow'
  // Before version 4 'joystick' was the floating stick, picked on purpose: that is 'drag' now ('joystick' is the finger).
  // Later in version 4 the default 'follow' became hold-to-steer (toward the finger) and drag moved to 'drag'.
  // A stored 'follow' is the old default (an explicit pick of it cannot be told apart), so it keeps the id and
  // gets the new default; the other schemes were always explicit picks and stay.
  if (version < 4 && control === 'joystick') control = 'drag'
  const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)
  return {
    control,
    shake: typeof saved.shake === 'number' && Number.isFinite(saved.shake) ? Math.min(1, Math.max(0, saved.shake)) : base.shake,
    sound: flag(saved.sound, base.sound),
    music: flag(saved.music, base.music),
    reduceFlash: flag(saved.reduceFlash, base.reduceFlash),
  }
}

/** Version 1 had three lakes, each opened by both missions of the one before, under their old ids. */
const V1_UNLOCKS: Partial<Record<LakeId, readonly string[]>> = {
  mountain: ['pond-loop5', 'pond-earn40'],
  fjord: ['mountain-loop8', 'mountain-streak4'],
}

/** Versions 2–4 asked for two missions on the lake before (version 4 also for two stars). */
const LEGACY_MISSIONS_TO_UNLOCK = 2
const LEGACY_STARS_TO_UNLOCK = 2

/**
 * Lakes a save had open under the rules of the build that wrote it. Missions done on a lake prove it was open;
 * the missions are counted under their saved ids, because version 4 dropped the coin missions that opened lakes.
 */
function historicalUnlocks(saved: SavedFields, version: number, progress: Progress): LakeId[] {
  const missions = strings(saved.missions)
  const doneOn = (lake: LakeId) => missions.filter((m) => m.startsWith(`${lake}-`)).length
  if (version === 5) return strings(saved.unlocked).filter(isLakeId)
  return LAKES.filter((lake) => {
    if (doneOn(lake.id) > 0) return true
    if (version === 1) return V1_UNLOCKS[lake.id]?.every((m) => missions.includes(m)) === true
    const before = lake.unlockedBy
    if (before === null || doneOn(before) < LEGACY_MISSIONS_TO_UNLOCK) return false
    return version < 4 || lakeStars(progress, before) >= LEGACY_STARS_TO_UNLOCK
  }).map((lake) => lake.id)
}

/**
 * Old saves keep coins, upgrade levels, missions, best runs, outfits and settings. Every lake a save had open
 * stays open; from version 5 the open lakes are stored, before that they come from the rules of the time.
 */
/** Save versions this build can read; anything else (a newer build's save, a foreign value) starts fresh. */
export const SAVE_VERSIONS: readonly number[] = [1, 2, 3, 4, 5]

/** True when `raw` is a save object whose version `migrate` understands. */
export function isKnownSave(raw: unknown): raw is Record<string, unknown> & { version: 1 | 2 | 3 | 4 | 5 } {
  return isRecord(raw) && typeof raw.version === 'number' && SAVE_VERSIONS.includes(raw.version)
}

export function migrate(raw: unknown): Progress {
  const base = defaultProgress()
  if (!isKnownSave(raw)) return base
  const version = raw.version
  const outfits = strings(raw.outfits).filter((o): o is OutfitId => o !== 'classic' && OUTFITS.some((x) => x.id === o))
  const trails = strings(raw.trails).filter((t): t is TrailId => t !== 'frost' && TRAILS.some((x) => x.id === t))
  const progress: Progress = {
    version: 5,
    coins: count(raw.coins),
    upgrades: migrateUpgrades(raw.upgrades),
    missions: [...new Set(strings(raw.missions).map((m) => LEGACY_MISSIONS[m] ?? m))].filter((m) => MISSIONS.some((x) => x.id === m)),
    lake: isLakeId(raw.lake) ? raw.lake : 'pond',
    runsPlayed: count(raw.runsPlayed),
    bestRun: count(raw.bestRun),
    bestByLake: migrateBestByLake(raw.bestByLake),
    topRuns: migrateTopRuns(raw),
    relics: strings(raw.relics).filter((r) => ALL_RELICS.includes(r)),
    outfits: ['classic', ...outfits],
    outfit: outfits.find((o) => o === raw.outfit) ?? 'classic',
    trails: ['frost', ...trails],
    trail: trails.find((t) => t === raw.trail) ?? 'frost',
    daily: migrateDaily(raw.daily),
    settings: migrateSettings(raw.settings, version),
    unlocked: [],
  }
  const opened = historicalUnlocks(raw, version, progress)
  progress.unlocked = LAKES.filter((l) => opened.includes(l.id) || earnsUnlock(progress, l.id)).map((l) => l.id)
  if (!isLakeUnlocked(progress, progress.lake)) progress.lake = 'pond'
  return progress
}
