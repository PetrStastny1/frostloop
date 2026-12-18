import {
  FIRST_RUN_SECONDS,
  LAKES,
  MISSIONS,
  lakeById,
  upgradeById,
  type LakeId,
  type MissionId,
  type UpgradeId,
} from './config.ts'
import type { RunSetup, RunState } from './run.ts'

export type ControlScheme = 'one-button' | 'two-halves'

export interface Settings {
  control: ControlScheme
  /** Screen shake strength 0..1. */
  shake: number
  sound: boolean
  music: boolean
  reduceFlash: boolean
}

export interface Progress {
  version: 1
  coins: number
  upgrades: Record<UpgradeId, number>
  missions: MissionId[]
  lake: LakeId
  runsPlayed: number
  bestRun: number
  settings: Settings
}

export interface RunSummary {
  lake: LakeId
  coins: number
  loops: number
  breaks: number
  bestLoop: number
  bestStreak: number
  fishCaught: number
}

export function defaultProgress(): Progress {
  return {
    version: 1,
    coins: 0,
    upgrades: { blade: 0, speed: 0, stamina: 0 },
    missions: [],
    lake: 'pond',
    runsPlayed: 0,
    bestRun: 0,
    settings: { control: 'two-halves', shake: 1, sound: true, music: true, reduceFlash: false },
  }
}

export function isLakeUnlocked(progress: Progress, id: LakeId): boolean {
  const unlockedBy = lakeById(id).unlockedBy
  if (unlockedBy === null) return true
  return lakeById(unlockedBy).missions.every((mission) => progress.missions.includes(mission))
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

export function runSetupFor(progress: Progress, width: number, height: number, seed: number): RunSetup {
  return {
    lake: lakeById(progress.lake),
    width,
    height,
    duration: progress.runsPlayed === 0 ? FIRST_RUN_SECONDS : upgradeValue(progress, 'stamina'),
    trailLength: upgradeValue(progress, 'blade'),
    speed: upgradeValue(progress, 'speed'),
    seed,
  }
}

export function summarize(run: RunState): RunSummary {
  return {
    lake: run.setup.lake.id,
    coins: run.coins,
    loops: run.loops,
    breaks: run.breaks,
    bestLoop: run.bestLoop,
    bestStreak: run.bestStreak,
    fishCaught: run.fishCaught,
  }
}

export function missionValue(id: MissionId, summary: RunSummary): number {
  const mission = MISSIONS.find((m) => m.id === id)
  if (!mission) throw new Error(`Unknown mission ${id}`)
  switch (mission.kind) {
    case 'bestLoop':
      return summary.bestLoop
    case 'runCoins':
      return summary.coins
    case 'streak':
      return summary.bestStreak
    case 'fish':
      return summary.fishCaught
  }
}

export function missionTarget(id: MissionId): number {
  const mission = MISSIONS.find((m) => m.id === id)
  if (!mission) throw new Error(`Unknown mission ${id}`)
  return mission.target
}

export interface RunOutcome {
  progress: Progress
  completed: MissionId[]
  unlocked: LakeId[]
}

export function applyRun(progress: Progress, summary: RunSummary): RunOutcome {
  const lake = lakeById(summary.lake)
  const completed = lake.missions.filter(
    (id) => !progress.missions.includes(id) && missionValue(id, summary) >= missionTarget(id),
  )
  const next: Progress = {
    ...progress,
    coins: progress.coins + summary.coins,
    missions: [...progress.missions, ...completed],
    runsPlayed: progress.runsPlayed + 1,
    bestRun: Math.max(progress.bestRun, summary.coins),
  }
  const unlocked = LAKES.filter((l) => !isLakeUnlocked(progress, l.id) && isLakeUnlocked(next, l.id)).map((l) => l.id)
  // A new lake becomes the next destination, so "skate" leads there without visiting the lake menu.
  const destination = unlocked[unlocked.length - 1] ?? next.lake
  return { progress: { ...next, lake: destination }, completed, unlocked }
}
