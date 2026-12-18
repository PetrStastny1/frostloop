import { BoxGeometry, BufferGeometry, CapsuleGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Euler, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { OutfitConfig } from '../logic/config.ts'

/**
 * The skater: a low-poly figure from primitives (the 3D mock), merged into one mesh per moving part so the
 * whole figure costs seven draw calls. Built in "figure units" (about 1.9 tall) and scaled to the world.
 */

type Paint = 'coat' | 'trousers' | 'hat' | 'scarf' | 'skin' | 'white' | 'blade' | 'eye' | 'cheek'

interface Part {
  geometry: BufferGeometry
  paint: Paint
  at?: [number, number, number]
  rotate?: [number, number, number]
  scale?: [number, number, number]
}

function colours(outfit: OutfitConfig): Record<Paint, Color> {
  return {
    coat: new Color(outfit.coat[0]),
    trousers: new Color(outfit.coat[1]),
    hat: new Color(outfit.hat),
    scarf: new Color(outfit.scarf),
    skin: new Color('#f3c6a2'),
    white: new Color('#ffffff'),
    blade: new Color('#c8d4e4'),
    eye: new Color('#1d2340'),
    cheek: new Color('#ff9a8a'),
  }
}

function merge(parts: Part[], palette: Record<Paint, Color>): BufferGeometry {
  const pieces = parts.map((part) => {
    const g = part.geometry
    const m = new Matrix4().compose(
      new Vector3(...(part.at ?? [0, 0, 0])),
      new Quaternion().setFromEuler(new Euler(...(part.rotate ?? [0, 0, 0]))),
      new Vector3(...(part.scale ?? [1, 1, 1])),
    )
    g.applyMatrix4(m)
    const c = palette[part.paint]
    const count = g.getAttribute('position').count
    const data = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) data.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new Float32BufferAttribute(data, 3))
    return g
  })
  const merged = mergeGeometries(pieces)
  for (const piece of pieces) piece.dispose()
  if (!merged) throw new Error('Skater parts do not merge')
  return merged
}

const capsule = (r: number, len: number) => new CapsuleGeometry(r, len, 3, 8)
const sphere = (r: number, w = 12, h = 9) => new SphereGeometry(r, w, h)

export class SkaterModel {
  readonly root = new Group()
  /** Leans into turns and tips over in a fall. */
  private readonly lean = new Group()
  private readonly hips = new Group()
  private readonly torso = new Group()
  private readonly head = new Group()
  private readonly armL = new Group()
  private readonly armR = new Group()
  private readonly legL = new Group()
  private readonly legR = new Group()
  private readonly scarfTail = new Group()
  private readonly material = new MeshLambertMaterial({ vertexColors: true })
  private outfitId = ''

  constructor() {
    this.root.add(this.lean)
    this.lean.add(this.hips)
    this.hips.position.y = 0.62
    this.hips.add(this.torso, this.legL, this.legR)
    this.torso.add(this.head, this.armL, this.armR, this.scarfTail)
    this.head.position.set(0, 0.6, 0.02)
    this.armL.position.set(0.25, 0.44, 0)
    this.armR.position.set(-0.25, 0.44, 0)
    this.legL.position.set(0.11, 0, 0)
    this.legR.position.set(-0.11, 0, 0)
    this.scarfTail.position.set(0.06, 0.46, -0.12)
  }

  dress(outfit: OutfitConfig): void {
    if (outfit.id === this.outfitId) return
    this.outfitId = outfit.id
    const p = colours(outfit)
    const set = (group: Group, parts: Part[]) => {
      const old = group.children.filter((child) => child instanceof Mesh)
      for (const mesh of old) mesh.geometry.dispose()
      if (old.length > 0) group.remove(...old)
      const mesh = new Mesh(merge(parts, p), this.material)
      group.add(mesh)
    }
    set(this.torso, [
      { geometry: capsule(0.2, 0.26), paint: 'coat', at: [0, 0.26, 0] },
      { geometry: new BoxGeometry(0.03, 0.3, 0.02), paint: 'white', at: [0, 0.28, 0.2] },
      { geometry: new TorusGeometry(0.15, 0.065, 6, 14), paint: 'scarf', at: [0, 0.46, 0], rotate: [Math.PI / 2, 0, 0] },
    ])
    set(this.head, [
      { geometry: sphere(0.23, 16, 12), paint: 'skin' },
      { geometry: new SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint: 'hat', at: [0, 0.03, 0] },
      { geometry: new TorusGeometry(0.2, 0.05, 6, 16), paint: 'hat', at: [0, 0.04, 0], rotate: [Math.PI / 2, 0, 0] },
      { geometry: sphere(0.085), paint: 'scarf', at: [0, 0.27, 0] },
      { geometry: sphere(0.028, 6, 5), paint: 'eye', at: [0.075, -0.02, 0.19] },
      { geometry: sphere(0.028, 6, 5), paint: 'eye', at: [-0.075, -0.02, 0.19] },
      { geometry: sphere(0.034, 6, 5), paint: 'cheek', at: [0.12, -0.08, 0.16], scale: [1, 1, 0.4] },
      { geometry: sphere(0.034, 6, 5), paint: 'cheek', at: [-0.12, -0.08, 0.16], scale: [1, 1, 0.4] },
    ])
    for (const arm of [this.armL, this.armR]) {
      set(arm, [
        { geometry: capsule(0.072, 0.34), paint: 'coat', at: [0, -0.2, 0] },
        { geometry: sphere(0.085), paint: 'hat', at: [0, -0.42, 0] },
      ])
    }
    for (const leg of [this.legL, this.legR]) {
      set(leg, [
        { geometry: capsule(0.088, 0.4), paint: 'trousers', at: [0, -0.26, 0] },
        { geometry: new BoxGeometry(0.16, 0.14, 0.3), paint: 'white', at: [0, -0.53, 0.04] },
        { geometry: new BoxGeometry(0.03, 0.045, 0.4), paint: 'blade', at: [0, -0.62, 0.04] },
      ])
    }
    set(this.scarfTail, [
      { geometry: new BoxGeometry(0.11, 0.035, 0.2), paint: 'scarf', at: [0, 0, -0.1] },
      { geometry: new BoxGeometry(0.1, 0.035, 0.18), paint: 'scarf', at: [0.01, -0.02, -0.28], rotate: [0.25, 0, 0] },
    ])
  }

  /**
   * Pose for this frame. `turning` is the logic's -1..1 (negative turns left on screen), `stride` the skating
   * phase in radians, `speed` 0..1 how hard they push.
   */
  pose(stride: number, turning: number, now: number, fallen: number): void {
    const s = Math.sin(stride)
    const c = Math.cos(stride)
    // Lean into the turn: a positive roll about the forward axis tips the head to the figure's right, the inside of a right turn.
    this.lean.rotation.set(fallen > 0 ? 1.25 * Math.min(1, fallen * 3) : 0, 0, turning * 0.34)
    this.torso.rotation.set(0.24 + Math.abs(turning) * 0.08, 0, 0)
    this.head.rotation.set(-0.42, turning * 0.25, 0)
    this.hips.rotation.z = s * 0.06
    this.hips.position.y = 0.62 - Math.abs(c) * 0.04 - Math.abs(turning) * 0.04
    this.legL.rotation.set(-0.25 + Math.max(0, s) * 0.9, 0, 0.1 + Math.max(0, s) * 0.35)
    this.legR.rotation.set(-0.25 + Math.max(0, -s) * 0.9, 0, -0.1 - Math.max(0, -s) * 0.35)
    this.armL.rotation.set(-s * 0.9 - 0.2, 0, 0.35 + Math.max(0, turning) * 0.6)
    this.armR.rotation.set(s * 0.9 - 0.2, 0, -0.35 - Math.max(0, -turning) * 0.6)
    this.scarfTail.rotation.set(-0.6 + Math.sin(now * 11) * 0.18, Math.sin(now * 7) * 0.35 - turning * 0.4, Math.sin(now * 9) * 0.15)
  }

  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose()
    })
    this.material.dispose()
  }
}
