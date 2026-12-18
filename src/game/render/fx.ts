import type { Vec } from '../logic/geometry.ts'
import type { ItemKind } from '../logic/config.ts'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  kind: 'spark' | 'snow' | 'shard' | 'bubble'
  rot: number
  vr: number
  drag: number
}

interface Ring {
  x: number
  y: number
  from: number
  to: number
  life: number
  max: number
  color: string
  width: number
  dashed: boolean
}

interface Flash {
  polygon: Vec[]
  life: number
  max: number
  tone: 'gold' | 'water' | 'empty'
}

interface Popup {
  x: number
  y: number
  text: string
  life: number
  max: number
  size: number
  color: string
  delay: number
}

export interface Flyer {
  kind: ItemKind
  from: Vec
  to: Vec
  t: number
  delay: number
  duration: number
  arrived: boolean
}

export interface Shard {
  a: Vec
  b: Vec
  vx: number
  vy: number
  vr: number
  rot: number
  life: number
  max: number
  color: string
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
export const easeOutBack = (t: number) => {
  const c = 1.70158
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}

export class Fx {
  particles: Particle[] = []
  rings: Ring[] = []
  flashes: Flash[] = []
  popups: Popup[] = []
  flyers: Flyer[] = []
  shards: Shard[] = []
  trauma = 0
  hitStop = 0
  private shakeClock = 0
  reduceFlash = false
  shakeStrength = 1
  /** prefers-reduced-motion: fewer particles and no hit-stop. */
  reduceMotion = false

  addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount)
  }

  /** Screen-space offset in px and roll in radians. */
  shake(): { x: number; y: number; roll: number } {
    const s = this.trauma * this.trauma * this.shakeStrength
    const t = this.shakeClock * 30
    return { x: 14 * s * Math.sin(t * 1.7), y: 10 * s * Math.sin(t * 2.3), roll: 0.025 * s * Math.sin(t * 1.1) }
  }

  burst(at: Vec, count: number, color: string, speed: number, kind: Particle['kind'] = 'spark', size = 2.4): void {
    // A cap keeps the frame budget on slow phones when several loops close at once.
    const room = Math.max(0, 260 - this.particles.length)
    const n = Math.min(room, this.reduceMotion ? Math.ceil(count / 3) : count)
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2
      const v = speed * (0.35 + Math.random() * 0.65)
      const max = 0.35 + Math.random() * 0.45
      this.particles.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: max,
        max,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        kind,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        drag: kind === 'snow' ? 3.2 : 2.2,
      })
    }
  }

  spray(at: Vec, heading: number, side: number): void {
    if (this.particles.length > 260) return
    const angle = heading + side * (Math.PI / 2) + (Math.random() - 0.5) * 0.8
    const v = 40 + Math.random() * 60
    const max = 0.3 + Math.random() * 0.3
    this.particles.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: max,
      max,
      size: 1.2 + Math.random() * 1.8,
      color: '#e8f6ff',
      kind: 'snow',
      rot: 0,
      vr: 0,
      drag: 4,
    })
  }

  ring(at: Vec, from: number, to: number, color: string, max = 0.45, width = 3, dashed = false): void {
    this.rings.push({ x: at.x, y: at.y, from, to, life: max, max, color, width, dashed })
  }

  flash(polygon: Vec[], tone: Flash['tone'], max = 0.5): void {
    this.flashes.push({ polygon, life: max, max, tone })
  }

  popup(at: Vec, text: string, size: number, color: string, delay = 0, max = 0.9): void {
    this.popups.push({ x: at.x, y: at.y, text, life: max, max, size, color, delay })
  }

  shatter(trail: Vec[], color: string): void {
    for (let i = 0; i < trail.length - 1; i += 2) {
      const a = trail[i]
      const b = trail[i + 1]
      const max = 0.5 + Math.random() * 0.4
      const angle = Math.random() * Math.PI * 2
      const v = 30 + Math.random() * 70
      this.shards.push({
        a: { x: a.x, y: a.y },
        b: { x: b.x, y: b.y },
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        vr: (Math.random() - 0.5) * 12,
        rot: 0,
        life: max,
        max,
        color,
      })
    }
  }

  update(realDt: number): void {
    this.shakeClock += realDt
    this.trauma = Math.max(0, this.trauma - 1.4 * realDt)
    this.hitStop = Math.max(0, this.hitStop - realDt)
    for (const p of this.particles) {
      p.life -= realDt
      const k = Math.exp(-p.drag * realDt)
      p.vx *= k
      p.vy *= k
      p.x += p.vx * realDt
      p.y += p.vy * realDt
      p.rot += p.vr * realDt
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const r of this.rings) r.life -= realDt
    this.rings = this.rings.filter((r) => r.life > 0)
    for (const f of this.flashes) f.life -= realDt
    this.flashes = this.flashes.filter((f) => f.life > 0)
    for (const p of this.popups) {
      if (p.delay > 0) p.delay -= realDt
      else p.life -= realDt
    }
    this.popups = this.popups.filter((p) => p.life > 0)
    for (const s of this.shards) {
      s.life -= realDt
      s.rot += s.vr * realDt
      const k = Math.exp(-2.5 * realDt)
      s.vx *= k
      s.vy *= k
      const dx = s.vx * realDt
      const dy = s.vy * realDt
      s.a.x += dx
      s.a.y += dy
      s.b.x += dx
      s.b.y += dy
    }
    this.shards = this.shards.filter((s) => s.life > 0)
    for (const f of this.flyers) {
      if (f.delay > 0) {
        f.delay -= realDt
        continue
      }
      f.t = Math.min(1, f.t + realDt / f.duration)
    }
  }

  /** Removes arrived flyers and reports how many arrived this frame. */
  collectArrivals(): Flyer[] {
    const arrived = this.flyers.filter((f) => f.t >= 1 && !f.arrived)
    for (const f of arrived) f.arrived = true
    this.flyers = this.flyers.filter((f) => !f.arrived)
    return arrived
  }

  flyerPosition(f: Flyer): { pos: Vec; scale: number } {
    const t = easeOutCubic(f.t)
    const mid = { x: (f.from.x + f.to.x) / 2 + (f.from.y - f.to.y) * 0.25, y: Math.min(f.from.y, f.to.y) - 60 }
    const u = 1 - t
    return {
      pos: {
        x: u * u * f.from.x + 2 * u * t * mid.x + t * t * f.to.x,
        y: u * u * f.from.y + 2 * u * t * mid.y + t * t * f.to.y,
      },
      scale: f.delay > 0 ? 1 : 1 + Math.sin(f.t * Math.PI) * 0.5 - f.t * 0.35,
    }
  }
}
