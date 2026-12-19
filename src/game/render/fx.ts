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

/** Drops the finished entries in place (order kept), handing each one to `recycle`; no new array per frame. */
function compact<T extends { life: number }>(list: T[], recycle?: (entry: T) => void): void {
  let kept = 0
  for (let i = 0; i < list.length; i++) {
    const entry = list[i]
    if (entry.life > 0) list[kept++] = entry
    else recycle?.(entry)
  }
  list.length = kept
}

const PARTICLE_CAP = 260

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
  /** Finished particles waiting for reuse, so bursts and spray make no garbage. */
  private readonly spareParticles: Particle[] = []
  private readonly shaken = { x: 0, y: 0, roll: 0 }
  private readonly flown = { pos: { x: 0, y: 0 }, scale: 1 }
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
    // Reused object: read it before the next call.
    this.shaken.x = 14 * s * Math.sin(t * 1.7)
    this.shaken.y = 10 * s * Math.sin(t * 2.3)
    this.shaken.roll = 0.025 * s * Math.sin(t * 1.1)
    return this.shaken
  }

  burst(at: Vec, count: number, color: string, speed: number, kind: Particle['kind'] = 'spark', size = 2.4): void {
    // A cap keeps the frame budget on slow phones when several loops close at once.
    const room = Math.max(0, PARTICLE_CAP - this.particles.length)
    const n = Math.min(room, this.reduceMotion ? Math.ceil(count / 3) : count)
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2
      const v = speed * (0.35 + Math.random() * 0.65)
      const max = 0.35 + Math.random() * 0.45
      this.particle(at, Math.cos(angle) * v, Math.sin(angle) * v, max, size * (0.6 + Math.random() * 0.8), color, kind, Math.random() * Math.PI, (Math.random() - 0.5) * 10, kind === 'snow' ? 3.2 : 2.2)
    }
  }

  private particle(at: Vec, vx: number, vy: number, max: number, size: number, color: string, kind: Particle['kind'], rot: number, vr: number, drag: number): void {
    const p = this.spareParticles.pop() ?? ({} as Particle)
    p.x = at.x
    p.y = at.y
    p.vx = vx
    p.vy = vy
    p.life = max
    p.max = max
    p.size = size
    p.color = color
    p.kind = kind
    p.rot = rot
    p.vr = vr
    p.drag = drag
    this.particles.push(p)
  }

  spray(at: Vec, heading: number, side: number): void {
    if (this.particles.length > PARTICLE_CAP) return
    const angle = heading + side * (Math.PI / 2) + (Math.random() - 0.5) * 0.8
    const v = 40 + Math.random() * 60
    this.particle(at, Math.cos(angle) * v, Math.sin(angle) * v, 0.3 + Math.random() * 0.3, 1.6 + Math.random() * 2, '#ffffff', 'snow', 0, 0, 4)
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
    compact(this.particles, (p) => this.spareParticles.push(p))
    for (const r of this.rings) r.life -= realDt
    compact(this.rings)
    for (const f of this.flashes) f.life -= realDt
    compact(this.flashes)
    for (const p of this.popups) {
      if (p.delay > 0) p.delay -= realDt
      else p.life -= realDt
    }
    compact(this.popups)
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
    compact(this.shards)
    for (const f of this.flyers) {
      if (f.delay > 0) {
        f.delay -= realDt
        continue
      }
      f.t = Math.min(1, f.t + realDt / f.duration)
    }
  }

  /** Removes arrived flyers and reports how many arrived this frame. */
  collectArrivals(): number {
    let arrived = 0
    let kept = 0
    for (let i = 0; i < this.flyers.length; i++) {
      const f = this.flyers[i]
      if (f.t >= 1 && !f.arrived) {
        f.arrived = true
        arrived++
      }
      if (!f.arrived) this.flyers[kept++] = f
    }
    this.flyers.length = kept
    return arrived
  }

  /** Where a flyer is now, in screen px. Reused object: read it before the next call. */
  flyerPosition(f: Flyer): { pos: Vec; scale: number } {
    const t = easeOutCubic(f.t)
    const midX = (f.from.x + f.to.x) / 2 + (f.from.y - f.to.y) * 0.25
    const midY = Math.min(f.from.y, f.to.y) - 60
    const u = 1 - t
    const out = this.flown
    out.pos.x = u * u * f.from.x + 2 * u * t * midX + t * t * f.to.x
    out.pos.y = u * u * f.from.y + 2 * u * t * midY + t * t * f.to.y
    out.scale = f.delay > 0 ? 1 : 1 + Math.sin(f.t * Math.PI) * 0.5 - f.t * 0.35
    return out
  }
}
