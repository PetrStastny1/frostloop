export type ItemKind = 'coin' | 'gem' | 'fish'
export type LakeId = 'pond' | 'mountain' | 'fjord'
export type UpgradeId = 'blade' | 'speed' | 'stamina'
export type MissionId = 'pond-loop5' | 'pond-earn40' | 'mountain-loop8' | 'mountain-streak4' | 'fjord-fish3' | 'fjord-loop10'

export const ITEM_VALUE: Record<ItemKind, number> = { coin: 1, gem: 3, fish: 8 }
export const ITEM_RADIUS: Record<ItemKind, number> = { coin: 11, gem: 12, fish: 16 }

/** World short side in units; the long side follows the screen aspect. */
export const WORLD_SHORT = 500
export const WORLD_LONG_MAX = 960
export const SKATER_RADIUS = 12
export const TURN_RADIUS = 52
export const TRAIL_SPACING = 7
/** Extra reach beyond an item's own radius when deciding whether a loop caught it. */
export const CATCH_MARGIN = 8
export const FALL_SECONDS = 1.5
export const FIRST_RUN_SECONDS = 30

export function multiplierFor(itemCount: number): number {
  if (itemCount >= 10) return 5
  if (itemCount >= 6) return 3
  if (itemCount >= 3) return 2
  return 1
}

export interface HazardSpec {
  kind: 'snowball' | 'stone'
  radius: number
  speed: number
  /** Seconds into the run when it appears. */
  appearsAt: number
}

export interface LakeConfig {
  id: LakeId
  itemTarget: number
  clusterSize: readonly [number, number]
  gemChance: number
  fish: number
  cracks: number
  hazards: readonly HazardSpec[]
  missions: readonly [MissionId, MissionId]
  /** Lake whose both missions unlock this one. */
  unlockedBy: LakeId | null
}

export const LAKES: readonly LakeConfig[] = [
  {
    id: 'pond',
    itemTarget: 16,
    clusterSize: [4, 7],
    gemChance: 0.12,
    fish: 0,
    cracks: 0,
    hazards: [
      { kind: 'snowball', radius: 16, speed: 55, appearsAt: 8 },
      { kind: 'snowball', radius: 16, speed: 60, appearsAt: 22 },
    ],
    missions: ['pond-loop5', 'pond-earn40'],
    unlockedBy: null,
  },
  {
    id: 'mountain',
    itemTarget: 18,
    clusterSize: [5, 9],
    gemChance: 0.2,
    fish: 0,
    cracks: 5,
    hazards: [
      { kind: 'snowball', radius: 16, speed: 65, appearsAt: 3 },
      { kind: 'snowball', radius: 18, speed: 70, appearsAt: 15 },
    ],
    missions: ['mountain-loop8', 'mountain-streak4'],
    unlockedBy: 'pond',
  },
  {
    id: 'fjord',
    itemTarget: 18,
    clusterSize: [6, 11],
    gemChance: 0.25,
    fish: 4,
    cracks: 4,
    hazards: [
      { kind: 'snowball', radius: 16, speed: 70, appearsAt: 3 },
      { kind: 'stone', radius: 14, speed: 125, appearsAt: 12 },
    ],
    missions: ['fjord-fish3', 'fjord-loop10'],
    unlockedBy: 'mountain',
  },
]

export function lakeById(id: LakeId): LakeConfig {
  const lake = LAKES.find((l) => l.id === id)
  if (!lake) throw new Error(`Unknown lake ${id}`)
  return lake
}

export interface UpgradeConfig {
  id: UpgradeId
  /** Value per level; index 0 is the starting value. */
  values: readonly number[]
  costs: readonly number[]
}

export const UPGRADES: readonly UpgradeConfig[] = [
  { id: 'blade', values: [520, 620, 720, 830, 940, 1060], costs: [15, 40, 80, 140, 220] },
  { id: 'speed', values: [170, 184, 198, 212, 226, 240], costs: [20, 45, 85, 145, 230] },
  { id: 'stamina', values: [35, 40, 45, 50, 55, 60], costs: [15, 40, 80, 140, 220] },
]

export function upgradeById(id: UpgradeId): UpgradeConfig {
  const upgrade = UPGRADES.find((u) => u.id === id)
  if (!upgrade) throw new Error(`Unknown upgrade ${id}`)
  return upgrade
}

export interface MissionConfig {
  id: MissionId
  kind: 'bestLoop' | 'runCoins' | 'streak' | 'fish'
  target: number
}

export const MISSIONS: readonly MissionConfig[] = [
  { id: 'pond-loop5', kind: 'bestLoop', target: 5 },
  { id: 'pond-earn40', kind: 'runCoins', target: 40 },
  { id: 'mountain-loop8', kind: 'bestLoop', target: 8 },
  { id: 'mountain-streak4', kind: 'streak', target: 4 },
  { id: 'fjord-fish3', kind: 'fish', target: 3 },
  { id: 'fjord-loop10', kind: 'bestLoop', target: 10 },
]
