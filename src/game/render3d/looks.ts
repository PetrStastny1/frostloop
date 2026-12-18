import type { LakeId } from '../logic/config.ts'

/**
 * Bright twilight lakes for the 2.5D view (Petr: the night ice was too dark). Polar Night keeps its identity in
 * the gold loop, the coloured lights frozen under the ice and the aurora over the far shore. Plain data, no
 * three.js, so the menus can use the same colours for lake thumbnails.
 */
export type Decor = 'pines' | 'rocks' | 'iceblocks' | 'lamps' | 'reeds'

export interface LakeLook {
  /** Ice: centre, edge, and the deep patches between. */
  iceCentre: string
  iceEdge: string
  iceDeep: string
  /** Under-ice lights as "r, g, b". */
  lights: readonly string[]
  /** Sky from the zenith to the horizon, and the aurora bands as "r, g, b". */
  skyTop: string
  skyMid: string
  skyHorizon: string
  aurora: readonly string[]
  auroraStrength: number
  /** Far mountains, back then front. */
  hills: readonly [string, string]
  snow: string
  /** Light colours: hemisphere sky and ground, and the low sun. */
  ambientSky: string
  ambientGround: string
  sun: string
  decor: readonly Decor[]
  /** Pine needles; rocks use `rock`. */
  pine: string
  rock: string
  /** Page colour behind the canvas while it loads, and the lake's accent in menus. */
  outside: string
  accent: string
}

export const LAKE_LOOKS: Record<LakeId, LakeLook> = {
  pond: {
    iceCentre: '#d4f6ff',
    iceEdge: '#6cc3ec',
    iceDeep: '58, 150, 210',
    lights: ['255, 196, 100', '255, 176, 90', '110, 225, 255'],
    skyTop: '#4f6fd0',
    skyMid: '#9a8ad8',
    skyHorizon: '#ffd8c2',
    aurora: ['120, 230, 255'],
    auroraStrength: 0.45,
    hills: ['#9a9ad6', '#c4c4ee'],
    snow: '#eef0fb',
    ambientSky: '#e6efff',
    ambientGround: '#b9b0dc',
    sun: '#ffe6cc',
    decor: ['pines', 'reeds'],
    pine: '#2c6f6a',
    rock: '#8d8fb8',
    outside: '#9fbde6',
    accent: '#ffcf5a',
  },
  mountain: {
    iceCentre: '#e3defe',
    iceEdge: '#8a8fe6',
    iceDeep: '96, 100, 210',
    lights: ['255, 160, 210', '180, 160, 255', '110, 225, 255'],
    skyTop: '#3c3b98',
    skyMid: '#8a6cc6',
    skyHorizon: '#ffbccc',
    aurora: ['255, 170, 220', '170, 150, 255'],
    auroraStrength: 0.7,
    hills: ['#7c74c4', '#b3a8e6'],
    snow: '#efe8fc',
    ambientSky: '#ece6ff',
    ambientGround: '#b6a4dc',
    sun: '#ffd8e4',
    decor: ['rocks', 'pines'],
    pine: '#3c5a78',
    rock: '#8a83b6',
    outside: '#a79bd8',
    accent: '#ff9fd0',
  },
  forest: {
    iceCentre: '#d2fbef',
    iceEdge: '#5dbdbb',
    iceDeep: '50, 150, 150',
    lights: ['130, 255, 196', '255, 186, 100', '110, 225, 255'],
    skyTop: '#2f6f96',
    skyMid: '#7fb0c0',
    skyHorizon: '#ffe4b0',
    aurora: ['120, 255, 196'],
    auroraStrength: 0.55,
    hills: ['#5f9a9a', '#9cc8c2'],
    snow: '#eef6f4',
    ambientSky: '#e8fff8',
    ambientGround: '#a8c8c0',
    sun: '#fff0cc',
    decor: ['pines'],
    pine: '#1f6450',
    rock: '#7f9a98',
    outside: '#9cd0c8',
    accent: '#ffb347',
  },
  fjord: {
    iceCentre: '#cfeaff',
    iceEdge: '#5a92dc',
    iceDeep: '50, 100, 200',
    lights: ['255, 196, 100', '110, 225, 255', '150, 130, 255'],
    skyTop: '#23306e',
    skyMid: '#3f5aa6',
    skyHorizon: '#8fe8d8',
    aurora: ['90, 255, 200', '150, 110, 255', '90, 255, 200'],
    auroraStrength: 1.1,
    hills: ['#46558f', '#7d8cc4'],
    snow: '#e8eefb',
    ambientSky: '#e0ecff',
    ambientGround: '#9eaad8',
    sun: '#d8f4ff',
    decor: ['rocks', 'pines'],
    pine: '#28566e',
    rock: '#6a76a6',
    outside: '#7f9ad0',
    accent: '#7ee8ff',
  },
  glacier: {
    iceCentre: '#ebfdff',
    iceEdge: '#82d2ee',
    iceDeep: '80, 180, 225',
    lights: ['150, 240, 255', '100, 205, 255', '225, 250, 255'],
    skyTop: '#5f90dc',
    skyMid: '#9cc0ee',
    skyHorizon: '#f4f9ff',
    aurora: ['150, 240, 255'],
    auroraStrength: 0.5,
    hills: ['#9cc0e6', '#d4e8f8'],
    snow: '#f4f8ff',
    ambientSky: '#f0f8ff',
    ambientGround: '#bcd4ec',
    sun: '#ffffff',
    decor: ['iceblocks', 'rocks'],
    pine: '#3a6e80',
    rock: '#9ab4d0',
    outside: '#b8daf2',
    accent: '#8ff3ff',
  },
  canal: {
    iceCentre: '#e8ebfa',
    iceEdge: '#93a2d0',
    iceDeep: '110, 120, 190',
    lights: ['255, 206, 130', '255, 176, 100', '255, 226, 170'],
    skyTop: '#46508e',
    skyMid: '#9a88b8',
    skyHorizon: '#ffcc98',
    aurora: ['255, 196, 130'],
    auroraStrength: 0.3,
    hills: ['#8c84b0', '#b8aed0'],
    snow: '#f2eef6',
    ambientSky: '#f4eeff',
    ambientGround: '#c0b0c8',
    sun: '#ffdcb0',
    decor: ['lamps', 'pines'],
    pine: '#3c5e5a',
    rock: '#9a8ea8',
    outside: '#b4a8cc',
    accent: '#ffc978',
  },
  aurora: {
    iceCentre: '#e2d8ff',
    iceEdge: '#7468d6',
    iceDeep: '96, 80, 200',
    lights: ['180, 140, 255', '120, 255, 214', '255, 150, 226'],
    skyTop: '#1f1d5c',
    skyMid: '#3e3a9a',
    skyHorizon: '#7af0cc',
    aurora: ['110, 255, 210', '180, 120, 255', '255, 130, 220', '110, 255, 210'],
    auroraStrength: 1.5,
    hills: ['#4a4596', '#7a74c4'],
    snow: '#ece8fc',
    ambientSky: '#e6e0ff',
    ambientGround: '#a49ad8',
    sun: '#dcfff2',
    decor: ['pines', 'rocks'],
    pine: '#2c4e6e',
    rock: '#7a74ae',
    outside: '#8c84d0',
    accent: '#b9a3ff',
  },
  crater: {
    iceCentre: '#f1e6fa',
    iceEdge: '#9a86c4',
    iceDeep: '130, 100, 180',
    lights: ['255, 206, 100', '255, 166, 70', '150, 130, 255'],
    skyTop: '#3a2f6a',
    skyMid: '#8a5c9a',
    skyHorizon: '#ffb070',
    aurora: ['255, 206, 120', '150, 130, 255'],
    auroraStrength: 0.7,
    hills: ['#7a6090', '#a888b0'],
    snow: '#f0e8f2',
    ambientSky: '#f6ecff',
    ambientGround: '#c0a4c4',
    sun: '#ffd4a8',
    decor: ['rocks'],
    pine: '#4a4a64',
    rock: '#8a7896',
    outside: '#b49cc4',
    accent: '#ffd86b',
  },
}
