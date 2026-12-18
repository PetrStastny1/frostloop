import { LAKES, lakeById, type LakeConfig, type LakeId } from './config.ts'
import { createRng } from './rng.ts'

/** Twists that make the daily lake feel different from a normal run on the same lake. */
export type DailyTwist = 'goldRush' | 'longBlade' | 'swift' | 'crowded' | 'calm'
export const DAILY_TWISTS: readonly DailyTwist[] = ['goldRush', 'longBlade', 'swift', 'crowded', 'calm']

export interface DailyChallenge {
  /** UTC calendar day, YYYY-MM-DD. */
  day: string
  lake: LakeId
  twist: DailyTwist
  /** Coins in one run that complete the challenge. */
  target: number
  seed: number
}

/** Coins a decent player earns in one run on each lake, measured with tools/human-sim.ts. */
const DAILY_TARGET: Record<LakeId, number> = {
  pond: 80,
  mountain: 110,
  forest: 150,
  fjord: 170,
  glacier: 180,
  canal: 200,
  aurora: 190,
  crater: 260,
}

export const DAILY_REWARD = 40
/** Extra coins per day of the streak, capped so the streak stays a bonus, not the economy. */
export const DAILY_STREAK_BONUS = 10
export const DAILY_STREAK_BONUS_CAP = 7

export function dayKey(utcMs: number): string {
  return new Date(utcMs).toISOString().slice(0, 10)
}

function hashDay(day: string): number {
  let h = 2166136261
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

/** Same day, same challenge on every device; the lake comes from the ones the player has opened. */
export function dailyChallenge(day: string, unlocked: readonly LakeId[]): DailyChallenge {
  const seed = hashDay(day)
  const random = createRng(seed)
  const pool = unlocked.length > 0 ? unlocked : ['pond' as const]
  const lake = pool[Math.floor(random() * pool.length)]
  const twist = DAILY_TWISTS[Math.floor(random() * DAILY_TWISTS.length)]
  return { day, lake, twist, target: DAILY_TARGET[lake], seed }
}

/** The lake as the twist changes it. Trail and speed twists are applied to the run setup. */
export function twistedLake(challenge: DailyChallenge): LakeConfig {
  const lake = lakeById(challenge.lake)
  switch (challenge.twist) {
    case 'goldRush':
      return { ...lake, mix: { ...lake.mix, gem: (lake.mix.gem ?? 0) + 0.3 } }
    case 'crowded':
      return { ...lake, itemTarget: lake.itemTarget + 6 }
    case 'calm':
      return { ...lake, hazards: lake.hazards.slice(0, 1), wind: null }
    case 'longBlade':
    case 'swift':
      return lake
  }
}

export function previousDay(day: string): string {
  return dayKey(Date.parse(`${day}T00:00:00Z`) - 86_400_000)
}

export function dailyReward(streak: number): number {
  return DAILY_REWARD + DAILY_STREAK_BONUS * Math.min(Math.max(streak - 1, 0), DAILY_STREAK_BONUS_CAP)
}

export const ALL_LAKE_IDS: readonly LakeId[] = LAKES.map((l) => l.id)
