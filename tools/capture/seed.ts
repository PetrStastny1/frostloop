/** Saves with every lake open, so each lake can be shown on the title and in a run. */
export function seededProgress(lake: string, extra: Record<string, unknown> = {}): string {
  const lakes = ['pond', 'mountain', 'forest', 'fjord', 'glacier', 'canal', 'aurora', 'crater']
  const kinds: Record<string, string[]> = {
    pond: ['bestLoop6', 'runCoins70'], mountain: ['bestLoop8', 'streak4'], forest: ['amber5', 'loops9'], fjord: ['fish2', 'bestLoop10'],
    glacier: ['gem12', 'cleanLoops5'], canal: ['loops11', 'streak4'], aurora: ['orb3', 'bestLoop10'], crater: ['cleanLoops5', 'fish2'],
  }
  const missions = lakes.flatMap((l) => kinds[l].map((k) => `${l}-${k}`))
  return JSON.stringify({ version: 2, coins: 1284, upgrades: { blade: 4, speed: 3, stamina: 4 }, missions, lake, runsPlayed: 30, bestRun: 300, bestByLake: {}, relics: ['key-round', 'bell', 'compass', 'feather', 'anchor', 'ship-wheel', 'telescope'], outfit: 'classic', outfits: ['classic'], daily: { day: null, best: 0, lastDone: null, streak: 3 }, settings: { control: 'two-halves', shake: 1, sound: false, music: false, reduceFlash: false }, ...extra })
}
