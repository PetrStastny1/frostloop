import type { LakeId } from '../logic/config.ts'

/**
 * Polar Night lakes: clear ice in blue twilight with lights frozen under it (STYLE.md). Lifted in v1.1 after
 * phone play in daylight found the near-black night too dark; the glow and gold still carry the look.
 * They differ by the colour of those lights, the aurora above and what lines the shore.
 */
export interface LakeLook {
  top: string
  mid: string
  bottom: string
  /** Under-ice light colours as "r, g, b". */
  lights: readonly string[]
  /** Aurora band colours as "r, g, b" and strength 0..1. */
  aurora: readonly string[]
  auroraStrength: number
  outside: string
  rim: string
  /** Hex colour used for the lake's thumbnail and accents in menus. */
  accent: string
}

export const LAKE_LOOKS: Record<LakeId, LakeLook> = {
  pond: {
    top: '#5790c7',
    mid: '#3a72b0',
    bottom: '#274c74',
    lights: ['255, 190, 90', '255, 170, 80', '90, 220, 255'],
    aurora: ['120, 210, 255'],
    auroraStrength: 0.35,
    outside: '#182c49',
    rim: '#dff4ff',
    accent: '#ffcf5a',
  },
  mountain: {
    top: '#5969c4',
    mid: '#4b5bc3',
    bottom: '#292f7a',
    lights: ['255, 150, 200', '170, 150, 255', '90, 220, 255'],
    aurora: ['255, 160, 210', '160, 140, 255'],
    auroraStrength: 0.6,
    outside: '#1c1f54',
    rim: '#eee6ff',
    accent: '#ff9fd0',
  },
  forest: {
    top: '#45a1c1',
    mid: '#337e9b',
    bottom: '#224e65',
    lights: ['120, 255, 190', '255, 180, 90', '90, 220, 255'],
    aurora: ['110, 255, 190'],
    auroraStrength: 0.45,
    outside: '#15373e',
    rim: '#d9ffef',
    accent: '#ffb347',
  },
  fjord: {
    top: '#5387c6',
    mid: '#3666a0',
    bottom: '#24406b',
    lights: ['255, 190, 90', '90, 220, 255', '140, 120, 255'],
    aurora: ['90, 255, 200', '150, 110, 255', '90, 255, 200'],
    auroraStrength: 1,
    outside: '#15243e',
    rim: '#9fe8ff',
    accent: '#7ee8ff',
  },
  glacier: {
    top: '#5792c7',
    mid: '#578cc7',
    bottom: '#305a8f',
    lights: ['140, 240, 255', '90, 200, 255', '220, 250, 255'],
    aurora: ['140, 240, 255'],
    auroraStrength: 0.5,
    outside: '#1e3859',
    rim: '#e6fbff',
    accent: '#8ff3ff',
  },
  canal: {
    top: '#6684b8',
    mid: '#3f609f',
    bottom: '#233969',
    lights: ['255, 200, 120', '255, 170, 90', '255, 220, 160'],
    aurora: ['255, 190, 120'],
    auroraStrength: 0.25,
    outside: '#1c2540',
    rim: '#ffe9c4',
    accent: '#ffc978',
  },
  aurora: {
    top: '#6057c7',
    mid: '#403aae',
    bottom: '#27246c',
    lights: ['170, 130, 255', '110, 255, 210', '255, 140, 220'],
    aurora: ['110, 255, 210', '180, 120, 255', '255, 130, 220', '110, 255, 210'],
    auroraStrength: 1.35,
    outside: '#1b1746',
    rim: '#e2d9ff',
    accent: '#b9a3ff',
  },
  crater: {
    top: '#5a678a',
    mid: '#3a456a',
    bottom: '#202747',
    lights: ['255, 200, 90', '255, 160, 60', '140, 120, 255'],
    aurora: ['255, 200, 110', '140, 120, 255'],
    auroraStrength: 0.55,
    outside: '#16162d',
    rim: '#ffe6a8',
    accent: '#ffd86b',
  },
}

type Rand = () => number

function edgePoint(rand: Rand, width: number, height: number): { x: number; y: number; nx: number; ny: number } {
  const side = Math.floor(rand() * 4)
  const along = rand()
  if (side === 0) return { x: along * width, y: 0, nx: 0, ny: 1 }
  if (side === 1) return { x: along * width, y: height, nx: 0, ny: -1 }
  if (side === 2) return { x: 0, y: along * height, nx: 1, ny: 0 }
  return { x: width, y: along * height, nx: -1, ny: 0 }
}

function softBlob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, outer: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function paintAurora(ctx: CanvasRenderingContext2D, look: LakeLook, width: number, height: number, rand: Rand): void {
  ctx.globalCompositeOperation = 'lighter'
  look.aurora.forEach((colour, band) => {
    const y0 = height * (0.08 + band * (0.8 / Math.max(1, look.aurora.length)) + rand() * 0.05)
    const amp = 30 + rand() * 30
    const grad = ctx.createLinearGradient(0, y0 - 90, 0, y0 + 130)
    const a = 0.075 * look.auroraStrength
    grad.addColorStop(0, `rgba(${colour}, 0)`)
    grad.addColorStop(0.5, `rgba(${colour}, ${a})`)
    grad.addColorStop(1, `rgba(${colour}, 0)`)
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(0, y0)
    const phase = rand() * 6
    for (let x = 0; x <= width + 20; x += 20) ctx.lineTo(x, y0 + Math.sin(x / 160 + phase) * amp + Math.sin(x / 70 + phase * 2) * 10)
    ctx.lineTo(width, y0 + 170)
    ctx.lineTo(0, y0 + 170)
    ctx.closePath()
    ctx.fill()
  })
  ctx.globalCompositeOperation = 'source-over'
}

function paintLights(ctx: CanvasRenderingContext2D, look: LakeLook, width: number, height: number, rand: Rand): void {
  ctx.globalCompositeOperation = 'lighter'
  const count = Math.round((width * height) / 32000) + 4
  for (let i = 0; i < count; i++) {
    const x = rand() * width
    const y = rand() * height
    const r = 50 + rand() * 170
    const colour = look.lights[i % look.lights.length]
    softBlob(ctx, x, y, r, `rgba(${colour}, ${i % 3 === 0 ? 0.15 : 0.1})`, `rgba(${colour}, 0)`)
    // Some lights read as a lantern far below: a tiny bright core.
    if (i % 3 === 0) {
      ctx.fillStyle = `rgba(${colour}, 0.45)`
      ctx.beginPath()
      ctx.arc(x, y, 1.8 + rand() * 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalCompositeOperation = 'source-over'
}

function paintFrost(ctx: CanvasRenderingContext2D, width: number, height: number, rand: Rand): void {
  for (let i = 0; i < (width * height) / 700; i++) {
    ctx.fillStyle = `rgba(220, 240, 255, ${0.02 + rand() * 0.07})`
    ctx.fillRect(rand() * width, rand() * height, 1.2, 1.2)
  }
  ctx.lineCap = 'round'
  for (let i = 0; i < (width * height) / 9000; i++) {
    const x = rand() * width
    const y = rand() * height
    const a = rand() * Math.PI * 2
    const l = 80 + rand() * 240
    const b = (rand() - 0.5) * 140
    ctx.strokeStyle = `rgba(225, 242, 255, ${0.03 + rand() * 0.05})`
    ctx.lineWidth = 0.6 + rand()
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (Math.cos(a) * l) / 2 - Math.sin(a) * b, y + (Math.sin(a) * l) / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l)
    ctx.stroke()
  }
  // Frozen air bubbles.
  for (let i = 0; i < 34; i++) {
    ctx.strokeStyle = `rgba(210, 240, 255, ${0.08 + rand() * 0.1})`
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(rand() * width, rand() * height, 1.5 + rand() * 4, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function paintStars(ctx: CanvasRenderingContext2D, width: number, height: number, rand: Rand, count: number): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(235, 245, 255, ${0.2 + rand() * 0.5})`
    ctx.beginPath()
    ctx.arc(rand() * width, rand() * height, 0.5 + rand() * 1.1, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** What lines the shore of each lake, painted into the ice edge. */
function paintShore(ctx: CanvasRenderingContext2D, lake: LakeId, width: number, height: number, rand: Rand): void {
  ctx.save()
  switch (lake) {
    case 'pond': {
      // Snow banks and reed tufts.
      for (let i = 0; i < 30; i++) {
        const p = edgePoint(rand, width, height)
        softBlob(ctx, p.x, p.y, 14 + rand() * 26, 'rgba(235, 246, 255, 0.4)', 'rgba(235, 246, 255, 0)')
      }
      ctx.lineCap = 'round'
      for (let i = 0; i < 16; i++) {
        const p = edgePoint(rand, width, height)
        for (let blade = 0; blade < 5; blade++) {
          const lean = (rand() - 0.5) * 0.9
          const length = 10 + rand() * 16
          const bx = p.x + (rand() - 0.5) * 10
          const by = p.y + (rand() - 0.5) * 10
          ctx.strokeStyle = `rgba(${150 + rand() * 40}, ${120 + rand() * 30}, 70, 0.55)`
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + (p.nx + lean * p.ny) * length, by + (p.ny + lean * p.nx) * length)
          ctx.stroke()
        }
      }
      break
    }
    case 'mountain': {
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 6; i++) {
        const x = (i / 6 + rand() * 0.1) * width
        const w = 120 + rand() * 160
        const h = 90 + rand() * 170
        const g = ctx.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, 'rgba(255, 180, 220, 0.10)')
        g.addColorStop(1, 'rgba(255, 180, 220, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(x - w / 2, 0)
        ctx.lineTo(x, h)
        ctx.lineTo(x + w / 2, 0)
        ctx.closePath()
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
      for (let i = 0; i < 16; i++) {
        const p = edgePoint(rand, width, height)
        const r = 9 + rand() * 15
        const cx = p.x + p.nx * r * 0.3
        const cy = p.y + p.ny * r * 0.3
        ctx.fillStyle = 'rgba(4, 4, 16, 0.4)'
        ctx.beginPath()
        ctx.ellipse(cx + 3, cy + 4, r, r * 0.7, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#3b3a5e'
        ctx.beginPath()
        for (let a = 0; a < 7; a++) {
          const angle = (a / 7) * Math.PI * 2
          const rr = r * (0.75 + rand() * 0.3)
          if (a === 0) ctx.moveTo(cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr * 0.8)
          else ctx.lineTo(cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr * 0.8)
        }
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(240, 236, 255, 0.75)'
        ctx.beginPath()
        ctx.ellipse(cx - r * 0.1, cy - r * 0.35, r * 0.6, r * 0.3, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }
    case 'forest': {
      // Pines seen from above along the banks, with their shadows on the ice.
      for (let i = 0; i < 26; i++) {
        const p = edgePoint(rand, width, height)
        const r = 16 + rand() * 18
        const cx = p.x - p.nx * r * 0.2
        const cy = p.y - p.ny * r * 0.2
        softBlob(ctx, cx + p.nx * r * 0.9, cy + p.ny * r * 0.9, r * 1.3, 'rgba(0, 8, 6, 0.45)', 'rgba(0, 8, 6, 0)')
        for (const [scale, colour] of [
          [1, '#0c2a22'],
          [0.68, '#123a2e'],
          [0.38, '#1a4a3a'],
        ] as const) {
          ctx.fillStyle = colour
          ctx.beginPath()
          const points = 9
          for (let k = 0; k <= points * 2; k++) {
            const angle = (k / (points * 2)) * Math.PI * 2 + i
            const rr = (k % 2 === 0 ? r : r * 0.55) * scale
            if (k === 0) ctx.moveTo(cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr)
            else ctx.lineTo(cx + Math.cos(angle) * rr, cy + Math.sin(angle) * rr)
          }
          ctx.fill()
        }
        ctx.fillStyle = 'rgba(235, 248, 255, 0.35)'
        ctx.beginPath()
        ctx.arc(cx - r * 0.2, cy - r * 0.25, r * 0.22, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }
    case 'fjord': {
      // Dark cliffs along two sides and stars reflected in the ice.
      for (let i = 0; i < 22; i++) {
        const p = edgePoint(rand, width, height)
        softBlob(ctx, p.x, p.y, 30 + rand() * 40, 'rgba(10, 26, 54, 0.5)', 'rgba(10, 26, 54, 0)')
      }
      paintStars(ctx, width, height, rand, 80)
      break
    }
    case 'glacier': {
      // Pale crevasse lines and blocks of blue ice at the edges.
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      for (let i = 0; i < 9; i++) {
        let x = rand() * width
        let y = rand() * height
        const a = rand() * Math.PI
        ctx.strokeStyle = 'rgba(160, 240, 255, 0.10)'
        ctx.lineWidth = 2 + rand() * 3
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 6; k++) {
          x += Math.cos(a + (rand() - 0.5) * 0.8) * 30
          y += Math.sin(a + (rand() - 0.5) * 0.8) * 30
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      for (let i = 0; i < 22; i++) {
        const p = edgePoint(rand, width, height)
        const s = 10 + rand() * 18
        ctx.save()
        ctx.translate(p.x + p.nx * s * 0.4, p.y + p.ny * s * 0.4)
        ctx.rotate(rand() * Math.PI)
        const g = ctx.createLinearGradient(-s, -s, s, s)
        g.addColorStop(0, 'rgba(200, 245, 255, 0.55)')
        g.addColorStop(1, 'rgba(60, 150, 210, 0.35)')
        ctx.fillStyle = g
        ctx.fillRect(-s / 2, -s / 2, s, s * 0.8)
        ctx.restore()
      }
      break
    }
    case 'canal': {
      // Stone embankments on the long sides with warm street-lamp pools.
      const long = width > height
      ctx.fillStyle = 'rgba(30, 26, 30, 0.9)'
      if (long) {
        ctx.fillRect(0, 0, width, 14)
        ctx.fillRect(0, height - 14, width, 14)
      } else {
        ctx.fillRect(0, 0, 14, height)
        ctx.fillRect(width - 14, 0, 14, height)
      }
      ctx.strokeStyle = 'rgba(255, 220, 170, 0.10)'
      ctx.lineWidth = 1
      const along = long ? width : height
      for (let s = 0; s < along; s += 22) {
        for (const edge of [0, 1]) {
          ctx.beginPath()
          if (long) {
            ctx.moveTo(s, edge ? height - 14 : 0)
            ctx.lineTo(s, edge ? height : 14)
          } else {
            ctx.moveTo(edge ? width - 14 : 0, s)
            ctx.lineTo(edge ? width : 14, s)
          }
          ctx.stroke()
        }
      }
      ctx.globalCompositeOperation = 'lighter'
      for (let s = 60; s < along; s += 160) {
        for (const edge of [0, 1]) {
          const x = long ? s : edge ? width - 18 : 18
          const y = long ? (edge ? height - 18 : 18) : s
          softBlob(ctx, x, y, 90, 'rgba(255, 190, 110, 0.20)', 'rgba(255, 190, 110, 0)')
          ctx.fillStyle = 'rgba(255, 230, 180, 0.8)'
          ctx.beginPath()
          ctx.arc(x, y, 2.4, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      break
    }
    case 'aurora': {
      paintStars(ctx, width, height, rand, 120)
      break
    }
    case 'crater': {
      // A ring of dark rock with a gold glow from below, and a dense starfield.
      paintStars(ctx, width, height, rand, 140)
      for (let i = 0; i < 26; i++) {
        const p = edgePoint(rand, width, height)
        softBlob(ctx, p.x, p.y, 26 + rand() * 30, 'rgba(14, 16, 34, 0.5)', 'rgba(14, 16, 34, 0)')
      }
      ctx.globalCompositeOperation = 'lighter'
      softBlob(ctx, width / 2, height / 2, Math.max(width, height) * 0.45, 'rgba(255, 190, 80, 0.06)', 'rgba(255, 190, 80, 0)')
      break
    }
  }
  ctx.restore()
}

/** Rasterised once per lake and size. */
export function paintIce(lake: LakeId, width: number, height: number, pxScale: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * pxScale)
  canvas.height = Math.ceil(height * pxScale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(pxScale, pxScale)
  const look = LAKE_LOOKS[lake]
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  const base = ctx.createLinearGradient(0, 0, width * 0.4, height)
  base.addColorStop(0, look.top)
  base.addColorStop(0.55, look.mid)
  base.addColorStop(1, look.bottom)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, width, height)
  paintAurora(ctx, look, width, height, rand)
  paintLights(ctx, look, width, height, rand)
  paintFrost(ctx, width, height, rand)
  paintShore(ctx, lake, width, height, rand)
  // Inner rim: a soft shadow and a lit edge so the lake reads as a sheet of ice.
  const rim = 30
  const edges: [number, number, number, number, number, number, number, number][] = [
    [0, 0, 0, rim, 0, 0, width, rim],
    [0, height, 0, height - rim, 0, height - rim, width, rim],
    [0, 0, rim, 0, 0, 0, rim, height],
    [width, 0, width - rim, 0, width - rim, 0, rim, height],
  ]
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, 'rgba(0, 3, 9, 0.6)')
    g.addColorStop(1, 'rgba(0, 3, 9, 0)')
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  // Vignette baked in: darker towards the corners, so no full-screen pass is needed per frame.
  const reach = Math.hypot(width, height) / 2
  const vignette = ctx.createRadialGradient(width / 2, height / 2, reach * 0.45, width / 2, height / 2, reach)
  vignette.addColorStop(0, 'rgba(0, 3, 9, 0)')
  vignette.addColorStop(1, 'rgba(0, 3, 9, 0.28)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = look.rim
  ctx.globalAlpha = 0.28
  ctx.lineWidth = 1.5
  ctx.strokeRect(1, 1, width - 2, height - 2)
  ctx.globalAlpha = 1
  return canvas
}
