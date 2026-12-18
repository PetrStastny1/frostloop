// Lucide (ISC) outlines for the album relics, bundled as raw SVG.
import keyRoundGlyph from 'lucide-static/icons/key-round.svg?raw'
import bellGlyph from 'lucide-static/icons/bell.svg?raw'
import coffeeGlyph from 'lucide-static/icons/coffee.svg?raw'
import compassGlyph from 'lucide-static/icons/compass.svg?raw'
import tentGlyph from 'lucide-static/icons/tent.svg?raw'
import mountainSnowGlyph from 'lucide-static/icons/mountain-snow.svg?raw'
import featherGlyph from 'lucide-static/icons/feather.svg?raw'
import leafGlyph from 'lucide-static/icons/leaf.svg?raw'
import treesGlyph from 'lucide-static/icons/trees.svg?raw'
import anchorGlyph from 'lucide-static/icons/anchor.svg?raw'
import shipWheelGlyph from 'lucide-static/icons/ship-wheel.svg?raw'
import fishGlyph from 'lucide-static/icons/fish.svg?raw'
import telescopeGlyph from 'lucide-static/icons/telescope.svg?raw'
import snowflakeGlyph from 'lucide-static/icons/snowflake.svg?raw'
import gemGlyph from 'lucide-static/icons/gem.svg?raw'
import lampGlyph from 'lucide-static/icons/lamp.svg?raw'
import watchGlyph from 'lucide-static/icons/watch.svg?raw'
import bikeGlyph from 'lucide-static/icons/bike.svg?raw'
import moonStarGlyph from 'lucide-static/icons/moon-star.svg?raw'
import sparklesGlyph from 'lucide-static/icons/sparkles.svg?raw'
import orbitGlyph from 'lucide-static/icons/orbit.svg?raw'
import crownGlyph from 'lucide-static/icons/crown.svg?raw'
import medalGlyph from 'lucide-static/icons/medal.svg?raw'
import hourglassGlyph from 'lucide-static/icons/hourglass.svg?raw'

export const RELIC_GLYPHS: Record<string, string> = {
  'key-round': keyRoundGlyph,
  'bell': bellGlyph,
  'coffee': coffeeGlyph,
  'compass': compassGlyph,
  'tent': tentGlyph,
  'mountain-snow': mountainSnowGlyph,
  'feather': featherGlyph,
  'leaf': leafGlyph,
  'trees': treesGlyph,
  'anchor': anchorGlyph,
  'ship-wheel': shipWheelGlyph,
  'fish': fishGlyph,
  'telescope': telescopeGlyph,
  'snowflake': snowflakeGlyph,
  'gem': gemGlyph,
  'lamp': lampGlyph,
  'watch': watchGlyph,
  'bike': bikeGlyph,
  'moon-star': moonStarGlyph,
  'sparkles': sparklesGlyph,
  'orbit': orbitGlyph,
  'crown': crownGlyph,
  'medal': medalGlyph,
  'hourglass': hourglassGlyph,
}

const images = new Map<string, HTMLImageElement>()

/** The glyph as a brass-coloured image for the canvas; null until it has decoded. */
export function relicGlyphImage(id: string): HTMLImageElement | null {
  let image = images.get(id)
  if (!image) {
    const svg = (RELIC_GLYPHS[id] ?? '').replace('stroke="currentColor"', 'stroke="#ffd58a"').replace('stroke-width="2"', 'stroke-width="2.2"')
    image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    images.set(id, image)
  }
  return image.complete && image.naturalWidth > 0 ? image : null
}

/** Resolves once the relic glyph can be drawn (used before rendering a still). */
export async function preloadRelicGlyph(id: string): Promise<void> {
  relicGlyphImage(id)
  await images.get(id)?.decode()
}
