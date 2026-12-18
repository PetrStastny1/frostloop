export type ItemKind = 'coin' | 'gem' | 'amber' | 'orb' | 'fish' | 'relic'
export type LakeId = 'pond' | 'mountain' | 'forest' | 'fjord' | 'glacier' | 'canal' | 'aurora' | 'crater'
export type UpgradeId = 'blade' | 'speed' | 'stamina'
export type HazardKind = 'snowball' | 'stone' | 'puck'

export const ITEM_VALUE: Record<ItemKind, number> = { coin: 1, gem: 3, amber: 4, orb: 5, fish: 8, relic: 10 }
export const ITEM_RADIUS: Record<ItemKind, number> = { coin: 11, gem: 12, amber: 12, orb: 13, fish: 16, relic: 15 }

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
/**
 * Follow steering orbit help by runs already played: full in the first two runs, fading over the next
 * two, then none. Without it the finger only shows the way and the player draws the loop.
 */
export const FOLLOW_ASSIST_BY_RUN: readonly number[] = [1, 1, 0.6, 0.3]
/** Runs in which the first loop is led round an opening cluster wherever the finger rests. */
export const TUTORIAL_RUNS = 2

/** Speed factor while skating through a snowdrift. */
export const DRIFT_SLOW = 0.55

export function multiplierFor(itemCount: number): number {
  if (itemCount >= 10) return 5
  if (itemCount >= 6) return 3
  if (itemCount >= 3) return 2
  return 1
}

export interface HazardSpec {
  kind: HazardKind
  radius: number
  speed: number
  /** Seconds into the run when it appears. */
  appearsAt: number
}

export interface WindSpec {
  /** Seconds between gust starts. */
  every: number
  /** Seconds a gust blows. */
  duration: number
  /** Units per second the gust pushes the skater and rolling hazards. */
  strength: number
}

export interface LakeConfig {
  id: LakeId
  itemTarget: number
  clusterSize: readonly [number, number]
  /** Chance per cluster item to be something other than a coin. */
  mix: Partial<Record<'gem' | 'amber', number>>
  /** Free-moving treasures: golden fish under the ice, aurora orbs drifting above it. */
  fish: number
  orbs: number
  /** Static thin ice at the start of the run. */
  cracks: number
  /** Chance that a new cluster comes with a crack just outside its tightest circle. */
  edgeCrackChance: number
  drifts: number
  holes: number
  wind: WindSpec | null
  hazards: readonly HazardSpec[]
  unlockedBy: LakeId | null
  /** Lake score (the coins of the player's three best runs on the lake, added up) for one, two and three stars. */
  stars: readonly [number, number, number]
}

const snowball = (appearsAt: number, speed: number, radius = 16): HazardSpec => ({ kind: 'snowball', radius, speed, appearsAt })

export const LAKES: readonly LakeConfig[] = [
  {
    id: 'pond',
    itemTarget: 16,
    clusterSize: [4, 7],
    mix: { gem: 0.12 },
    fish: 0,
    orbs: 0,
    cracks: 0,
    edgeCrackChance: 0,
    drifts: 0,
    holes: 0,
    wind: null,
    hazards: [snowball(8, 55), snowball(22, 60)],
    unlockedBy: null,
    stars: [100, 200, 330],
  },
  {
    id: 'mountain',
    itemTarget: 17,
    clusterSize: [5, 8],
    mix: { gem: 0.2 },
    fish: 0,
    orbs: 0,
    cracks: 2,
    edgeCrackChance: 0.45,
    drifts: 0,
    holes: 0,
    wind: null,
    hazards: [snowball(4, 62), snowball(16, 68, 18)],
    unlockedBy: 'pond',
    stars: [170, 360, 540],
  },
  {
    id: 'forest',
    itemTarget: 17,
    clusterSize: [5, 8],
    mix: { gem: 0.1, amber: 0.16 },
    fish: 0,
    orbs: 0,
    cracks: 0,
    edgeCrackChance: 0.2,
    drifts: 4,
    holes: 0,
    wind: null,
    hazards: [snowball(4, 64), snowball(14, 66), snowball(26, 70)],
    unlockedBy: 'mountain',
    stars: [250, 520, 800],
  },
  {
    id: 'fjord',
    itemTarget: 16,
    clusterSize: [6, 10],
    mix: { gem: 0.2 },
    fish: 3,
    orbs: 0,
    cracks: 2,
    edgeCrackChance: 0.3,
    drifts: 0,
    holes: 0,
    wind: null,
    hazards: [snowball(3, 70), { kind: 'stone', radius: 14, speed: 125, appearsAt: 12 }],
    unlockedBy: 'forest',
    stars: [300, 620, 950],
  },
  {
    id: 'glacier',
    itemTarget: 17,
    clusterSize: [6, 9],
    mix: { gem: 0.38 },
    fish: 0,
    orbs: 0,
    cracks: 1,
    edgeCrackChance: 0.3,
    drifts: 0,
    holes: 0,
    wind: { every: 9, duration: 3, strength: 70 },
    hazards: [snowball(3, 70, 18), snowball(15, 74)],
    unlockedBy: 'fjord',
    stars: [340, 700, 1080],
  },
  {
    id: 'canal',
    itemTarget: 17,
    clusterSize: [6, 10],
    mix: { gem: 0.16, amber: 0.12 },
    fish: 0,
    orbs: 0,
    cracks: 0,
    edgeCrackChance: 0.25,
    drifts: 0,
    holes: 2,
    wind: null,
    hazards: [
      { kind: 'puck', radius: 9, speed: 135, appearsAt: 5 },
      { kind: 'puck', radius: 9, speed: 140, appearsAt: 18 },
      snowball(24, 70),
    ],
    unlockedBy: 'glacier',
    stars: [420, 860, 1300],
  },
  {
    id: 'aurora',
    itemTarget: 15,
    clusterSize: [6, 10],
    mix: { gem: 0.22 },
    fish: 0,
    orbs: 4,
    cracks: 1,
    edgeCrackChance: 0.3,
    drifts: 2,
    holes: 2,
    wind: null,
    hazards: [snowball(3, 72), { kind: 'stone', radius: 14, speed: 130, appearsAt: 14 }],
    unlockedBy: 'canal',
    stars: [440, 900, 1350],
  },
  {
    id: 'crater',
    itemTarget: 16,
    clusterSize: [7, 11],
    mix: { gem: 0.22, amber: 0.1 },
    fish: 2,
    orbs: 2,
    cracks: 2,
    edgeCrackChance: 0.35,
    drifts: 0,
    holes: 2,
    wind: { every: 11, duration: 2.5, strength: 60 },
    hazards: [snowball(3, 74), { kind: 'stone', radius: 14, speed: 130, appearsAt: 10 }],
    unlockedBy: 'aurora',
    stars: [520, 1050, 1600],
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
  // From level 5 on the prices climb steeply: the late levels are a long-term goal, not a first-session sweep.
  { id: 'blade', values: [650, 720, 790, 860, 930, 1000, 1080, 1160, 1240], costs: [12, 30, 60, 110, 400, 650, 950, 1300] },
  { id: 'speed', values: [170, 178, 186, 194, 202, 210, 220, 230, 240], costs: [20, 45, 85, 140, 480, 720, 1000, 1400] },
  { id: 'stamina', values: [35, 38, 41, 44, 47, 50, 54, 58, 62], costs: [15, 35, 70, 120, 420, 680, 980, 1350] },
]

export function upgradeById(id: UpgradeId): UpgradeConfig {
  const upgrade = UPGRADES.find((u) => u.id === id)
  if (!upgrade) throw new Error(`Unknown upgrade ${id}`)
  return upgrade
}

export type MissionKind = 'bestLoop' | 'runCoins' | 'streak' | 'loops' | 'cleanLoops' | 'catch'

export interface MissionConfig {
  id: string
  lake: LakeId
  kind: MissionKind
  target: number
  /** For 'catch' missions: which treasure counts. */
  item?: ItemKind
  reward: number
}

const mission = (lake: LakeId, kind: MissionKind, target: number, reward: number, item?: ItemKind): MissionConfig => ({
  id: `${lake}-${kind === 'catch' ? item : kind}${target}`,
  lake,
  kind,
  target,
  reward,
  ...(item ? { item } : {}),
})

/** Three per lake, all about how the player skates (the coins are the lake's stars). Two of them and two stars open the next lake; all three earn the lake's outfit. */
export const MISSIONS: readonly MissionConfig[] = [
  mission('pond', 'bestLoop', 6, 10),
  mission('pond', 'streak', 3, 15),
  mission('pond', 'loops', 6, 15),
  mission('mountain', 'bestLoop', 8, 20),
  mission('mountain', 'streak', 4, 20),
  mission('mountain', 'cleanLoops', 4, 25),
  mission('forest', 'catch', 5, 25, 'amber'),
  mission('forest', 'loops', 7, 25),
  mission('forest', 'bestLoop', 9, 30),
  mission('fjord', 'catch', 2, 30, 'fish'),
  mission('fjord', 'bestLoop', 10, 35),
  mission('fjord', 'streak', 4, 35),
  mission('glacier', 'catch', 12, 35, 'gem'),
  mission('glacier', 'cleanLoops', 5, 40),
  mission('glacier', 'bestLoop', 10, 40),
  mission('canal', 'loops', 9, 45),
  mission('canal', 'streak', 4, 45),
  mission('canal', 'catch', 4, 50, 'amber'),
  mission('aurora', 'catch', 3, 50, 'orb'),
  mission('aurora', 'bestLoop', 10, 55),
  mission('aurora', 'cleanLoops', 4, 55),
  mission('crater', 'cleanLoops', 4, 60),
  mission('crater', 'catch', 2, 60, 'fish'),
  mission('crater', 'bestLoop', 12, 80),
]

export type MissionId = (typeof MISSIONS)[number]['id']

export function missionById(id: string): MissionConfig {
  const found = MISSIONS.find((m) => m.id === id)
  if (!found) throw new Error(`Unknown mission ${id}`)
  return found
}

export function lakeMissions(lake: LakeId): MissionConfig[] {
  return MISSIONS.filter((m) => m.lake === lake)
}

/** Missions and stars needed on the previous lake to open the next one. */
export const MISSIONS_TO_UNLOCK = 2
export const STARS_TO_UNLOCK = 2

/** How many of the best runs on a lake add up to its score. */
export const SCORED_RUNS = 3

/** Stars (0–3) a lake score earns. */
export function starsFor(lake: LakeConfig, score: number): number {
  return lake.stars.filter((needed) => score >= needed).length
}

/** Frozen relics for the album: three hidden on each lake. The id doubles as the Lucide glyph name. */
export const RELICS: Record<LakeId, readonly [string, string, string]> = {
  pond: ['key-round', 'bell', 'coffee'],
  mountain: ['compass', 'tent', 'mountain-snow'],
  forest: ['feather', 'leaf', 'trees'],
  fjord: ['anchor', 'ship-wheel', 'fish'],
  glacier: ['telescope', 'snowflake', 'gem'],
  canal: ['lamp', 'watch', 'bike'],
  aurora: ['moon-star', 'sparkles', 'orbit'],
  crater: ['crown', 'medal', 'hourglass'],
}

export const ALL_RELICS: readonly string[] = Object.values(RELICS).flat()

/** Seconds into a run when the lake's next relic surfaces, if the player still lacks one. */
export const RELIC_APPEARS_AT = 7

export type OutfitId = 'classic' | 'pine' | 'arctic' | 'ember' | 'plum' | 'midnight' | 'aurora' | 'gilded'

export interface OutfitConfig {
  id: OutfitId
  coat: readonly [string, string]
  hat: string
  scarf: string
  /** How it is earned: bought for coins, all three missions of a lake, or the full album. */
  unlock: { coins: number } | { lake: LakeId } | { album: true }
}

export const OUTFITS: readonly OutfitConfig[] = [
  { id: 'classic', coat: ['#4d6b8c', '#14233a'], hat: '#f2ede6', scarf: '#ff6b4a', unlock: { coins: 0 } },
  { id: 'pine', coat: ['#4f7a62', '#16302a'], hat: '#efe6d2', scarf: '#e8b04a', unlock: { coins: 120 } },
  { id: 'arctic', coat: ['#eef4fa', '#9fb4c8'], hat: '#7ee8ff', scarf: '#3f7fd6', unlock: { lake: 'mountain' } },
  { id: 'ember', coat: ['#3a3a42', '#121216'], hat: '#ff9b3d', scarf: '#ff9b3d', unlock: { coins: 260 } },
  { id: 'plum', coat: ['#6d4f8c', '#2a1840'], hat: '#ffd86b', scarf: '#ffd86b', unlock: { lake: 'fjord' } },
  { id: 'midnight', coat: ['#1f2a36', '#05080c'], hat: '#7ee8ff', scarf: '#2fd3c2', unlock: { coins: 480 } },
  { id: 'aurora', coat: ['#2a5a6c', '#1a1440'], hat: '#b9a3ff', scarf: '#6effc8', unlock: { lake: 'aurora' } },
  { id: 'gilded', coat: ['#f3d27a', '#9c6a14'], hat: '#fff6d8', scarf: '#fff6d8', unlock: { album: true } },
]

export type TrailId = 'frost' | 'mint' | 'ember' | 'rose' | 'aurora' | 'sun' | 'violet' | 'prism'

export interface TrailConfig {
  id: TrailId
  /** Blade trail colour at no streak, at a streak of 2 and at a streak of 4 or more. */
  colors: readonly [string, string, string]
  cost: number
}

/** Blade trails: the long-term coin sink once the upgrades run out. */
export const TRAILS: readonly TrailConfig[] = [
  { id: 'frost', colors: ['#7ee8ff', '#b9a3ff', '#ffd86b'], cost: 0 },
  { id: 'mint', colors: ['#6effc8', '#7ee8ff', '#fff2a8'], cost: 350 },
  { id: 'ember', colors: ['#ff9b3d', '#ff6b4a', '#ffd86b'], cost: 600 },
  { id: 'rose', colors: ['#ff8fc8', '#d79bff', '#ffe0f0'], cost: 900 },
  { id: 'aurora', colors: ['#6effc8', '#b9a3ff', '#ff8fc8'], cost: 1300 },
  { id: 'sun', colors: ['#ffd86b', '#ffb347', '#fff6d8'], cost: 1800 },
  { id: 'violet', colors: ['#9d8bff', '#c77dff', '#7ee8ff'], cost: 2400 },
  { id: 'prism', colors: ['#ff6b6b', '#ffd86b', '#6effc8'], cost: 3200 },
]

export function trailById(id: TrailId): TrailConfig {
  const found = TRAILS.find((x) => x.id === id)
  if (!found) throw new Error(`Unknown trail ${id}`)
  return found
}

export function outfitById(id: OutfitId): OutfitConfig {
  const found = OUTFITS.find((o) => o.id === id)
  if (!found) throw new Error(`Unknown outfit ${id}`)
  return found
}
