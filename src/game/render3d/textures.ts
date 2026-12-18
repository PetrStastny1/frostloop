import type { Crack, Zone } from '../logic/run.ts'
import type { LakeLook } from './looks.ts'

/** Canvas painters for the textures of the 2.5D lake. Each runs once per lake, crack or zone, never per frame. */

type Rand = () => number

export function seeded(seed: number): Rand {
  let s = seed >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}

export function canvas(width: number, height: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')
  if (ctx) paint(ctx, width, height)
  return c
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, outer: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

/**
 * Bright clear ice: a lit centre, deeper patches, lights frozen underneath, the aurora mirrored on the far half,
 * a sheen of sky light, hairline cracks, old skate marks, bubbles and a frosted rim.
 */
export function paintIce(look: LakeLook, lakeWidth: number, lakeHeight: number, seed: number): HTMLCanvasElement {
  const long = 1024
  const k = long / Math.max(lakeWidth, lakeHeight)
  return canvas(Math.round(lakeWidth * k), Math.round(lakeHeight * k), (ctx, w, h) => {
    const rand = seeded(seed)
    const unit = Math.max(w, h) / 1024
    const base = ctx.createRadialGradient(w * 0.46, h * 0.56, 10, w / 2, h / 2, Math.max(w, h) * 0.72)
    base.addColorStop(0, look.iceCentre)
    base.addColorStop(1, look.iceEdge)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 22; i++) {
      const r = (60 + rand() * 200) * unit
      blob(ctx, rand() * w, rand() * h, r, `rgba(${look.iceDeep}, ${0.1 + rand() * 0.12})`, `rgba(${look.iceDeep}, 0)`)
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 9; i++) {
      const colour = look.lights[i % look.lights.length]
      const r = (50 + rand() * 90) * unit
      blob(ctx, rand() * w, rand() * h, r, `rgba(${colour}, 0.2)`, `rgba(${colour}, 0)`)
    }
    look.aurora.forEach((colour, band) => {
      const y0 = h * (0.04 + band * 0.06)
      const g = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.3)
      const a = 0.12 * look.auroraStrength
      g.addColorStop(0, `rgba(${colour}, 0)`)
      g.addColorStop(0.35, `rgba(${colour}, ${a})`)
      g.addColorStop(1, `rgba(${colour}, 0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, y0)
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y0 + Math.sin((x / w) * 7 + band) * h * 0.03)
      ctx.lineTo(w, y0 + h * 0.3)
      ctx.lineTo(0, y0 + h * 0.3)
      ctx.fill()
    })
    // A diagonal sheen of sky light across the polished ice.
    const sheen = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, h)
    sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0)')
    sheen.addColorStop(0.4, 'rgba(255, 255, 255, 0.16)')
    sheen.addColorStop(0.46, 'rgba(255, 255, 255, 0.05)')
    sheen.addColorStop(0.52, 'rgba(255, 255, 255, 0.13)')
    sheen.addColorStop(0.64, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // Hairline cracks frozen deep in the ice (decoration only; the dangerous thin ice is drawn on top).
    for (let i = 0; i < 7; i++) {
      let x = rand() * w
      let y = rand() * h
      let a = rand() * Math.PI * 2
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + rand() * 0.2})`
      ctx.lineWidth = 1.1 * unit
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let s = 0; s < 9; s++) {
        a += (rand() - 0.5) * 0.9
        x += Math.cos(a) * 14 * unit
        y += Math.sin(a) * 14 * unit
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    for (let i = 0; i < 80; i++) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.16 + rand() * 0.22})`
      ctx.lineWidth = (1 + rand() * 1.4) * unit
      const r = (60 + rand() * 280) * unit
      const a0 = rand() * Math.PI * 2
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h, r, a0, a0 + 0.4 + rand() * 1.1)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.lineWidth = 1.2 * unit
    for (let i = 0; i < 80; i++) {
      ctx.beginPath()
      ctx.arc(rand() * w, rand() * h, (1.5 + rand() * 4) * unit, 0, Math.PI * 2)
      ctx.stroke()
    }
    const frost = 22 * unit
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
      [0, 0, 0, frost, 0, 0, w, frost],
      [0, h, 0, h - frost, 0, h - frost, w, frost],
      [0, 0, frost, 0, 0, 0, frost, h],
      [w, 0, w - frost, 0, w - frost, 0, frost, h],
    ]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
      g.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = g
      ctx.fillRect(rx, ry, rw, rh)
    }
  })
}

/** Snow round the lake: soft drifts in the light and shadow colours, with a sparkle of frost. */
export function paintSnow(seed: number): HTMLCanvasElement {
  return canvas(512, 512, (ctx, w, h) => {
    const rand = seeded(seed)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const r = 20 + rand() * 60
      blob(ctx, rand() * w, rand() * h, r, rand() < 0.5 ? 'rgba(200, 196, 240, 0.35)' : 'rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0)')
    }
    // The lake sits in the middle eighth; the snow right round it is brightest.
    blob(ctx, w / 2, h / 2, w * 0.16, 'rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    for (let i = 0; i < 400; i++) ctx.fillRect(rand() * w, rand() * h, 1, 1)
  })
}

/** Twilight sky, aurora and stars for the dome behind the far shore. */
export function paintSky(look: LakeLook, seed: number): HTMLCanvasElement {
  return canvas(1024, 512, (ctx, w, h) => {
    const rand = seeded(seed)
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, look.skyTop)
    sky.addColorStop(0.55, look.skyMid)
    sky.addColorStop(0.9, look.skyHorizon)
    sky.addColorStop(1, look.skyHorizon)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    for (let i = 0; i < 110; i++) ctx.fillRect(rand() * w, rand() * h * 0.45, 1.6, 1.6)
    ctx.globalCompositeOperation = 'lighter'
    look.aurora.forEach((colour, band) => {
      for (let x = 0; x < w; x += 3) {
        const y = h * (0.36 + band * 0.06) + Math.sin((x / w) * (6 + band * 2) + band) * h * 0.07
        const len = h * (0.2 + 0.08 * Math.sin(x * 0.02 + band))
        const a = (0.13 + 0.07 * Math.sin(x * 0.013 + band * 2)) * look.auroraStrength
        const g = ctx.createLinearGradient(0, y - len, 0, y)
        g.addColorStop(0, `rgba(${colour}, 0)`)
        g.addColorStop(0.8, `rgba(${colour}, ${a})`)
        g.addColorStop(1, `rgba(${colour}, ${a * 0.4})`)
        ctx.fillStyle = g
        ctx.fillRect(x, y - len, 3, len)
      }
    })
  })
}

/** White in the middle fading out: glows, blob shadows, soft decals. Tinted by the material colour. */
export function paintSoftDot(size = 128, core = 0.4): HTMLCanvasElement {
  return canvas(size, size, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    g.addColorStop(0, 'rgba(255, 255, 255, 1)')
    g.addColorStop(core, 'rgba(255, 255, 255, 0.5)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
  })
}

/** Across a ribbon: transparent edges, solid middle. */
export function paintAcross(): HTMLCanvasElement {
  return canvas(4, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(255, 255, 255, 0)')
    g.addColorStop(0.5, 'rgba(255, 255, 255, 1)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

/** The coin's face: warm gold with a ring and the snowflake relief of the 2D coin. */
export function paintCoinFace(): HTMLCanvasElement {
  return canvas(128, 128, (ctx, w) => {
    const r = w / 2
    ctx.translate(r, r)
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r)
    g.addColorStop(0, '#fffbe0')
    g.addColorStop(0.35, '#ffd86b')
    g.addColorStop(0.85, '#e39a24')
    g.addColorStop(1, '#a8650e')
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, w, w)
    ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)'
    ctx.lineWidth = r * 0.09
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(150, 86, 10, 0.55)'
    ctx.lineCap = 'round'
    for (let a = 0; a < 3; a++) {
      const angle = (a / 3) * Math.PI
      ctx.beginPath()
      ctx.moveTo(Math.cos(angle) * r * 0.4, Math.sin(angle) * r * 0.4)
      ctx.lineTo(-Math.cos(angle) * r * 0.4, -Math.sin(angle) * r * 0.4)
      ctx.stroke()
    }
  })
}

/** Thin ice: a dark star of cracks with a light edge; red while a loop being drawn would sink it. */
export function paintCrack(crack: Crack, enclosed: boolean): HTMLCanvasElement {
  const half = 40
  const px = 3
  return canvas(half * 2 * px, half * 2 * px, (ctx, w) => {
    ctx.translate(w / 2, w / 2)
    ctx.scale(px, px)
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 38)
    g.addColorStop(0, enclosed ? 'rgba(150, 10, 30, 0.5)' : 'rgba(10, 40, 90, 0.45)')
    g.addColorStop(1, 'rgba(10, 40, 90, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, 38, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const [stroke, width, offset] of [
      ['rgba(255, 255, 255, 0.85)', 3.6, 0.8],
      [enclosed ? 'rgba(225, 30, 45, 1)' : 'rgba(16, 48, 110, 0.95)', 1.8, 0],
    ] as const) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.beginPath()
      for (const arm of crack.shape) {
        ctx.moveTo(offset, offset)
        const midX = arm.x * 0.5 + arm.y * 0.15
        const midY = arm.y * 0.5 - arm.x * 0.15
        ctx.lineTo(midX + offset, midY + offset)
        ctx.lineTo(arm.x + offset, arm.y + offset)
        ctx.moveTo(midX + offset, midY + offset)
        ctx.lineTo(midX + arm.y * 0.3 + offset, midY - arm.x * 0.3 + offset)
      }
      ctx.stroke()
    }
  })
}

/** Decal under a zone: wind-carved snow for a drift, open dark water ringed with broken ice for a hole. */
export function paintZone(zone: Zone): HTMLCanvasElement {
  const half = zone.radius + 14
  const px = 3
  return canvas(Math.ceil(half * 2 * px), Math.ceil(half * 2 * px), (ctx, w) => {
    ctx.translate(w / 2, w / 2)
    ctx.scale(px, px)
    const r = zone.radius
    if (zone.kind === 'drift') {
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r + 8)
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
      g.addColorStop(0.75, 'rgba(240, 246, 255, 0.75)')
      g.addColorStop(1, 'rgba(240, 246, 255, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(150, 170, 220, 0.45)'
      ctx.lineWidth = 1.4
      for (let k = 0; k < 3; k++) {
        ctx.beginPath()
        ctx.arc(6, 4, r * (0.45 + k * 0.17), -2.4, -0.6)
        ctx.stroke()
      }
      return
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, '#071a33')
    g.addColorStop(0.75, '#0e3460')
    g.addColorStop(1, '#3d78b0')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3
      ctx.beginPath()
      ctx.arc(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5), 2 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }
  })
}

/** A relic's Lucide glyph with a warm glow, for the sprite frozen inside its ice cube. */
export function paintGlyph(image: HTMLImageElement): HTMLCanvasElement {
  return canvas(128, 128, (ctx, w) => {
    ctx.fillStyle = 'rgba(16, 36, 90, 0.88)'
    ctx.beginPath()
    ctx.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffd58a'
    ctx.lineWidth = w * 0.04
    ctx.stroke()
    ctx.drawImage(image, w * 0.2, w * 0.2, w * 0.6, w * 0.6)
  })
}
