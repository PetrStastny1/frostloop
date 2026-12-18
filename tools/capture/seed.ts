import { LAKES, lakeMissions } from '../../src/game/logic/config.ts'

/** Saves with every lake open (two missions and two stars on each), so each lake can be shown on the title and in a run. */
export function seededProgress(lake: string, extra: Record<string, unknown> = {}): string {
  const missions = LAKES.flatMap((l) => lakeMissions(l.id).slice(0, 2).map((m) => m.id))
  const topRuns = Object.fromEntries(LAKES.map((l) => [l.id, [Math.ceil(l.stars[1] / 3) + 2, Math.ceil(l.stars[1] / 3), Math.ceil(l.stars[1] / 3)]]))
  const bestByLake = Object.fromEntries(LAKES.map((l) => [l.id, Math.ceil(l.stars[1] / 3) + 2]))
  return JSON.stringify({ version: 4, coins: 1284, upgrades: { blade: 4, speed: 3, stamina: 4 }, missions, lake, runsPlayed: 30, bestRun: 300, bestByLake, topRuns, relics: ['key-round', 'bell', 'compass', 'feather', 'anchor', 'ship-wheel', 'telescope'], outfit: 'classic', outfits: ['classic'], trail: 'frost', trails: ['frost'], daily: { day: null, best: 0, lastDone: null, streak: 3 }, settings: { control: 'follow', shake: 1, sound: false, music: false, reduceFlash: false }, ...extra })
}
