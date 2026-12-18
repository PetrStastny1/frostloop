import type { HazardKind, ItemKind } from '../logic/config.ts'

/**
 * Treasures and hazards are painted once per on-screen size into small canvases and stamped each frame.
 * Gradients and halos per item per frame were the main cost on slow phones.
 */
type Painter = (ctx: CanvasRenderingContext2D, r: number) => void

const SHADOW = 'rgba(0, 4, 10, 0.45)'

/** Canvas roundRect() is missing before Safari 16 (and older Chromium); there the corners are drawn with arcTo. */
export function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius)
    return
  }
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + width, y, x + width, y + height, radius)
  ctx.arcTo(x + width, y + height, x, y + height, radius)
  ctx.arcTo(x, y + height, x, y, radius)
  ctx.arcTo(x, y, x + width, y, radius)
  ctx.closePath()
}

function halo(ctx: CanvasRenderingContext2D, r: number, colour: string, reach: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * reach)
  g.addColorStop(0, colour)
  g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g
  ctx.fillRect(-r * reach, -r * reach, r * reach * 2, r * reach * 2)
  ctx.restore()
}

const coin: Painter = (ctx, r) => {
  halo(ctx, r, 'rgba(255, 190, 70, 0.34)', 2)
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(2, 4, r, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r)
  g.addColorStop(0, '#fffbe0')
  g.addColorStop(0.32, '#ffd86b')
  g.addColorStop(0.78, '#d99222')
  g.addColorStop(1, '#7d4c0b')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.7)'
  ctx.lineWidth = r * 0.1
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2)
  ctx.stroke()
  // Snowflake relief.
  ctx.strokeStyle = 'rgba(140, 80, 10, 0.45)'
  ctx.lineWidth = r * 0.08
  ctx.lineCap = 'round'
  for (let a = 0; a < 3; a++) {
    const angle = (a / 3) * Math.PI
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle) * r * 0.38, Math.sin(angle) * r * 0.38)
    ctx.lineTo(-Math.cos(angle) * r * 0.38, -Math.sin(angle) * r * 0.38)
    ctx.stroke()
  }
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.clip()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.rotate(0.55)
  ctx.fillRect(-r * 0.45, -r * 2, r * 0.26, r * 4)
  ctx.restore()
}

const gem: Painter = (ctx, r) => {
  halo(ctx, r, 'rgba(110, 210, 255, 0.36)', 2)
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(2, 5, r * 0.9, r * 0.6, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createLinearGradient(-r, -r, r, r)
  g.addColorStop(0, '#e6fdff')
  g.addColorStop(0.45, '#58c9ff')
  g.addColorStop(1, '#5137d8')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-r * 0.55, -r)
  ctx.lineTo(r * 0.55, -r)
  ctx.lineTo(r, -r * 0.25)
  ctx.lineTo(0, r * 1.05)
  ctx.lineTo(-r, -r * 0.25)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.beginPath()
  ctx.moveTo(-r * 0.55, -r)
  ctx.lineTo(r * 0.55, -r)
  ctx.lineTo(r * 0.3, -r * 0.25)
  ctx.lineTo(-r * 0.3, -r * 0.25)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(235, 252, 255, 0.75)'
  ctx.lineWidth = Math.max(1, r * 0.08)
  ctx.beginPath()
  ctx.moveTo(-r, -r * 0.25)
  ctx.lineTo(r, -r * 0.25)
  ctx.moveTo(-r * 0.3, -r * 0.25)
  ctx.lineTo(0, r * 1.05)
  ctx.lineTo(r * 0.3, -r * 0.25)
  ctx.stroke()
}

const amber: Painter = (ctx, r) => {
  halo(ctx, r, 'rgba(255, 150, 40, 0.38)', 2)
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(2, 4, r, r * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1)
  g.addColorStop(0, '#fff1c8')
  g.addColorStop(0.35, '#ffb347')
  g.addColorStop(0.8, '#c4570e')
  g.addColorStop(1, '#6a2806')
  ctx.fillStyle = g
  ctx.beginPath()
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6
    const rr = r * (k % 2 ? 0.92 : 1.02)
    if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
  // A tiny fern frozen inside the resin.
  ctx.strokeStyle = 'rgba(90, 30, 4, 0.55)'
  ctx.lineWidth = Math.max(1, r * 0.08)
  ctx.beginPath()
  ctx.moveTo(-r * 0.35, r * 0.35)
  ctx.quadraticCurveTo(0, 0, r * 0.3, -r * 0.4)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.beginPath()
  ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.28, r * 0.12, -0.6, 0, Math.PI * 2)
  ctx.fill()
}

const orb: Painter = (ctx, r) => {
  halo(ctx, r, 'rgba(120, 255, 210, 0.38)', 3)
  halo(ctx, r, 'rgba(170, 120, 255, 0.25)', 2)
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.3, '#b8fff0')
  g.addColorStop(0.75, '#6ad6ff')
  g.addColorStop(1, 'rgba(150, 110, 255, 0.85)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2)
  ctx.fill()
}

/** Ice cube; the relic glyph is stamped on top separately. */
const relic: Painter = (ctx, r) => {
  halo(ctx, r, 'rgba(255, 200, 110, 0.36)', 2.8)
  const s = r * 1.05
  ctx.rotate(-0.18)
  ctx.fillStyle = SHADOW
  ctx.fillRect(-s + 3, -s + 5, s * 2, s * 2)
  const brass = ctx.createRadialGradient(-s * 0.3, -s * 0.3, 1, 0, 0, s * 0.9)
  brass.addColorStop(0, 'rgba(255, 220, 150, 0.35)')
  brass.addColorStop(1, 'rgba(120, 70, 10, 0.25)')
  ctx.fillStyle = brass
  ctx.fillRect(-s, -s, s * 2, s * 2)
  const ice = ctx.createLinearGradient(-s, -s, s, s)
  ice.addColorStop(0, 'rgba(220, 245, 255, 0.45)')
  ice.addColorStop(0.5, 'rgba(160, 220, 255, 0.12)')
  ice.addColorStop(1, 'rgba(200, 235, 255, 0.3)')
  ctx.fillStyle = ice
  ctx.strokeStyle = 'rgba(230, 250, 255, 0.8)'
  ctx.lineWidth = Math.max(1, r * 0.08)
  ctx.beginPath()
  roundedRect(ctx, -s, -s, s * 2, s * 2, s * 0.3)
  ctx.fill()
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'
  ctx.lineWidth = Math.max(1, r * 0.1)
  ctx.beginPath()
  ctx.moveTo(-s * 0.7, -s * 0.78)
  ctx.lineTo(s * 0.2, -s * 0.78)
  ctx.stroke()
}

const snowball: Painter = (ctx, r) => {
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(r * 0.3, r * 0.45, r, r * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.6, '#d3e4f3')
  g.addColorStop(1, '#7c98b6')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(120, 150, 180, 0.35)'
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.arc(Math.cos(i * 1.7) * r * 0.55, Math.sin(i * 2.2) * r * 0.5, r * 0.1, 0, Math.PI * 2)
    ctx.fill()
  }
}

const stone: Painter = (ctx, r) => {
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(r * 0.3, r * 0.45, r, r * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r)
  g.addColorStop(0, '#d0d6dd')
  g.addColorStop(1, '#46505c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.lineWidth = r * 0.12
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2)
  ctx.stroke()
}

const puck: Painter = (ctx, r) => {
  ctx.fillStyle = SHADOW
  ctx.beginPath()
  ctx.ellipse(r * 0.25, r * 0.4, r * 1.05, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.4, 0, 0, 0, r)
  g.addColorStop(0, '#5a6370')
  g.addColorStop(0.6, '#1b1f26')
  g.addColorStop(1, '#07080b')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 120, 90, 0.9)'
  ctx.lineWidth = r * 0.16
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2)
  ctx.stroke()
}

/** Soft cold light under the skater. */
const glow: Painter = (ctx, r) => halo(ctx, r, 'rgba(126, 232, 255, 0.24)', 2.7)
/** Red light behind a crack that the loop being drawn would enclose. */
const warning: Painter = (ctx, r) => halo(ctx, r * 0.6, 'rgba(255, 80, 60, 0.65)', 4.2)

const PAINTERS: Record<Exclude<ItemKind, 'fish'> | HazardKind | 'glow' | 'warning', Painter> = { coin, gem, amber, orb, relic, snowball, stone, puck, glow, warning }
/** How far beyond the radius each sprite reaches (halo, shadow). */
const REACH: Record<keyof typeof PAINTERS, number> = { coin: 2.05, gem: 2.05, amber: 2.05, orb: 3.1, relic: 3, snowball: 1.6, stone: 1.6, puck: 1.6, glow: 2.8, warning: 2.6 }

const cache = new Map<string, HTMLCanvasElement>()

/** Draws the sprite centred at (x, y) in world units; pxPerUnit is the canvas pixels per world unit. */
export function stamp(ctx: CanvasRenderingContext2D, kind: keyof typeof PAINTERS, x: number, y: number, r: number, pxPerUnit: number): void {
  // Bucket sizes so animated scales reuse a few sprites instead of painting new ones.
  const px = Math.max(2, Math.round(r * pxPerUnit * 2) / 2)
  const key = `${kind}:${px}`
  let sprite = cache.get(key)
  if (!sprite) {
    const reach = REACH[kind]
    const size = Math.ceil(px * reach * 2)
    sprite = document.createElement('canvas')
    sprite.width = size
    sprite.height = size
    const sctx = sprite.getContext('2d')
    if (sctx) {
      sctx.translate(size / 2, size / 2)
      PAINTERS[kind](sctx, px)
    }
    if (cache.size > 400) cache.clear()
    cache.set(key, sprite)
  }
  const half = sprite.width / 2 / pxPerUnit
  ctx.drawImage(sprite, x - half, y - half, half * 2, half * 2)
}

/**
 * Caches any static drawing that fits a square of `half` world units around its centre.
 * `paint` draws in world units with the origin at the centre.
 */
export function stampCached(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, half: number, pxPerUnit: number, paint: (c: CanvasRenderingContext2D) => void, drawScale = 1): void {
  const fullKey = `${key}@${pxPerUnit.toFixed(2)}`
  let sprite = cache.get(fullKey)
  if (!sprite) {
    const size = Math.ceil(half * 2 * pxPerUnit)
    sprite = document.createElement('canvas')
    sprite.width = size
    sprite.height = size
    const sctx = sprite.getContext('2d')
    if (sctx) {
      sctx.translate(size / 2, size / 2)
      sctx.scale(pxPerUnit, pxPerUnit)
      paint(sctx)
    }
    if (cache.size > 400) cache.clear()
    cache.set(fullKey, sprite)
  }
  const h = half * drawScale
  ctx.drawImage(sprite, x - h, y - h, h * 2, h * 2)
}
