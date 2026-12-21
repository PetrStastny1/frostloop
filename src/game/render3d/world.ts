import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three'
import { ITEM_RADIUS, type ItemKind, type LakeId, type OutfitConfig } from '../logic/config.ts'
import type { Vec } from '../logic/geometry.ts'
import type { Item, RunState } from '../logic/run.ts'
import type { Fx } from '../render/fx.ts'
import { relicGlyphImage } from '../render/glyphs.ts'
import { CAMERA_PITCH, type Projection } from '../view/camera.ts'
import { LAKE_LOOKS, type LakeLook } from './looks.ts'
import { paintedGeometry, type PaintedPart } from './painted.ts'
import { SkaterModel } from './skater.ts'
import { paintAcross, paintCoinFace, paintCrack, paintGlyph, paintIce, paintSky, paintSnow, paintSoftDot, paintZone, seeded } from './textures.ts'

/**
 * The 2.5D lake: three.js draws the ice, shore, skater, trail and treasures from the run state each frame.
 * Nothing here changes the run. Lighting is two lights and no shadow maps; shadows are soft blobs and glows
 * are additive sprites, so a mid-range phone keeps its frame budget.
 */

export interface WorldOptions {
  outfit: OutfitConfig
  /** Trail colours for no streak, a streak of 2 and of 4 or more. */
  trail: readonly [string, string, string]
  /** Ids of items and cracks inside the loop being drawn. */
  enclosed: ReadonlySet<number>
  reduceMotion: boolean
  /** Treasures and the skater are drawn this much larger on small screens. */
  itemScale: number
}

/** World units per figure unit of the skater model (about 1.9 figure units tall). */
const SKATER_SIZE = 52
const MAX_TRAIL = 600
const MAX_ITEMS = 96
const MAX_HAZARDS = 8
const MAX_FLAKES = 150

const tmpMatrix = new Matrix4()
const tmpQuat = new Quaternion()
const tmpQuat2 = new Quaternion()
const tmpPos = new Vector3()
const tmpScale = new Vector3()
const tmpColor = new Color()
const STRIPE_INK = new Color('#123a8c')
// Glow tints parsed once: Color.set(string) runs a regex and allocates on every call.
const GLOW_COIN = new Color('#ffb21e')
const GLOW_GEM = new Color('#5fd8ff')
const GLOW_AMBER = new Color('#ff9a2e')
const GLOW_ORB = new Color('#a98cff')
const GLOW_FISH = new Color('#ff9c2a')
const GLOW_RELIC = new Color('#ffcf6a')
const AXIS_X = new Vector3(1, 0, 0)
const AXIS_Y = new Vector3(0, 1, 0)

function texture(source: HTMLCanvasElement, srgb = true): CanvasTexture {
  const t = new CanvasTexture(source)
  if (srgb) t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

const trailFade = (u: number) => 0.2 + 0.8 * Math.pow(u, 0.7)
const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2

/** A flat ribbon along a polyline on the ice, rewritten in place every frame. */
class Ribbon {
  readonly mesh: Mesh
  private readonly positions: Float32Array
  private readonly alphas: Float32Array
  private readonly geometry = new BufferGeometry()
  private readonly position: BufferAttribute
  private readonly colour: BufferAttribute
  private readonly width: number
  private readonly lift: number

  constructor(material: Material, width: number, lift: number) {
    this.width = width
    this.lift = lift
    this.positions = new Float32Array(MAX_TRAIL * 2 * 3)
    this.alphas = new Float32Array(MAX_TRAIL * 2 * 4).fill(1)
    const uv = new Float32Array(MAX_TRAIL * 2 * 2)
    const index: number[] = []
    for (let i = 0; i < MAX_TRAIL; i++) {
      uv.set([i / MAX_TRAIL, 0, i / MAX_TRAIL, 1], i * 4)
      if (i < MAX_TRAIL - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    this.position = new BufferAttribute(this.positions, 3).setUsage(DynamicDrawUsage)
    this.colour = new BufferAttribute(this.alphas, 4).setUsage(DynamicDrawUsage)
    this.geometry.setAttribute('position', this.position)
    this.geometry.setAttribute('color', this.colour)
    this.geometry.setAttribute('uv', new BufferAttribute(uv, 2))
    this.geometry.setIndex(index)
    this.mesh = new Mesh(this.geometry, material)
    this.mesh.frustumCulled = false
  }

  /**
   * `points` and then `tail` (the skater, not yet a trail point) as one polyline. Writes straight into the typed
   * arrays: no per-point arrays, so a long trail makes no garbage each frame.
   */
  update(points: readonly Vec[], tail: Vec | null, originX: number, originZ: number, fade: (u: number) => number): void {
    const total = points.length + (tail && points.length > 0 ? 1 : 0)
    const n = total > 1 ? Math.min(total, MAX_TRAIL) : 0
    const half = this.width / 2
    const lift = this.lift
    const positions = this.positions
    const alphas = this.alphas
    const at = (i: number): Vec => (i < points.length ? points[i] : tail!)
    for (let i = 0; i < n; i++) {
      const a = at(i > 0 ? i - 1 : 0)
      const b = at(i < n - 1 ? i + 1 : n - 1)
      const dx = b.x - a.x
      const dz = b.y - a.y
      const len = Math.hypot(dx, dz) || 1
      const nx = (-dz / len) * half
      const nz = (dx / len) * half
      const p = at(i)
      const x = p.x - originX
      const z = p.y - originZ
      const o = i * 6
      positions[o] = x + nx
      positions[o + 1] = lift
      positions[o + 2] = z + nz
      positions[o + 3] = x - nx
      positions[o + 4] = lift
      positions[o + 5] = z - nz
      const alpha = fade(n > 1 ? i / (n - 1) : 1)
      alphas[i * 8 + 3] = alpha
      alphas[i * 8 + 7] = alpha
    }
    this.geometry.setDrawRange(0, Math.max(0, n - 1) * 6)
    // Upload only the part of the buffers the trail uses this frame.
    this.upload(this.position, n * 6)
    this.upload(this.colour, n * 8)
  }

  private upload(attribute: BufferAttribute, count: number): void {
    attribute.clearUpdateRanges()
    if (count === 0) return
    attribute.addUpdateRange(0, count)
    attribute.needsUpdate = true
  }

  dispose(): void {
    this.geometry.dispose()
  }
}

/** Instanced flat sprites lying on the ice: glows, blob shadows, rings. */
class Decals {
  readonly mesh: InstancedMesh
  private count = 0

  constructor(geometry: BufferGeometry, material: Material, max: number) {
    geometry.rotateX(-Math.PI / 2)
    this.mesh = new InstancedMesh(geometry, material, max)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
  }

  begin(): void {
    this.count = 0
  }

  add(x: number, z: number, lift: number, size: number, color?: Color, squash = 1): void {
    if (this.count >= this.mesh.instanceMatrix.count) return
    tmpMatrix.makeScale(size, 1, size * squash).setPosition(x, lift, z)
    this.mesh.setMatrixAt(this.count, tmpMatrix)
    if (color !== undefined) this.mesh.setColorAt(this.count, color)
    this.count++
  }

  end(): void {
    this.mesh.count = this.count
    this.mesh.visible = this.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

/** One instanced mesh per solid kind of object; per frame `place` writes this frame's transforms. */
class Solids {
  readonly mesh: InstancedMesh
  private count = 0

  constructor(geometry: BufferGeometry, material: Material | Material[], max: number) {
    this.mesh = new InstancedMesh(geometry, material, max)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
  }

  begin(): void {
    this.count = 0
  }

  place(position: Vector3, rotation: Quaternion, scale: Vector3): void {
    if (this.count >= this.mesh.instanceMatrix.count) return
    this.mesh.setMatrixAt(this.count++, tmpMatrix.compose(position, rotation, scale))
  }

  end(): void {
    this.mesh.count = this.count
    this.mesh.visible = this.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

const SHIMMER_VERTEX = /* glsl */ `
  varying vec2 vWorld;
  void main() {
    vWorld = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** Loop flash: a frosty shimmer wave runs out from the loop's middle while the gold fill fades. */
const SHIMMER_FRAGMENT = /* glsl */ `
  uniform vec2 uCentre;
  uniform float uReach;
  uniform float uAge;
  uniform float uStrength;
  uniform vec3 uColour;
  uniform vec3 uWave;
  varying vec2 vWorld;
  void main() {
    float d = distance(vWorld, uCentre) / uReach;
    float front = uAge * 1.35;
    float wave = smoothstep(0.22, 0.0, abs(d - front));
    vec2 cell = floor(vWorld * 0.2);
    float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    vec2 inCell = fract(vWorld * 0.2) - 0.5;
    float sparkle = step(0.9, seed) * pow(max(0.0, sin(uAge * 14.0 + seed * 40.0)), 3.0) * smoothstep(0.3, 0.0, length(inCell));
    float fill = (1.0 - uAge) * 0.55;
    vec3 colour = mix(uColour, uWave, wave) + sparkle * 0.6;
    gl_FragColor = vec4(colour, (fill + wave * 0.75 * (1.0 - uAge) + sparkle * (1.0 - uAge) * 0.5) * uStrength);
  }
`

interface FlashMesh {
  mesh: Mesh
  material: ShaderMaterial
}

interface CrackDecal {
  mesh: Mesh
  plain: CanvasTexture
  warned: CanvasTexture | null
}

export class LakeWorld {
  readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(20, 1, 10, 20000)
  private readonly hemi = new HemisphereLight('#ffffff', '#cccccc', 2)
  private readonly sun = new DirectionalLight('#ffffff', 1.6)
  private lake = new Group()
  private lakeKey = ''
  private look: LakeLook = LAKE_LOOKS.pond
  private originX = 0
  private originZ = 0
  private readonly softDot = texture(paintSoftDot(), false)
  private readonly skater = new SkaterModel()
  private readonly trailLayers: { ribbon: Ribbon; material: MeshBasicMaterial; tint: 'glow' | 'stripe' | 'fixed'; colour: string }[]
  private readonly glows: Decals
  private readonly shadows: Decals
  private readonly rings: Decals
  private readonly coins: Solids
  private readonly gems: Solids
  private readonly ambers: Solids
  private readonly orbs: Solids
  private readonly snowballs: Solids
  private readonly stones: Solids
  private readonly pucks: Solids
  private readonly fishes: Solids
  private readonly fishTails: Solids
  private readonly relic = new Group()
  private readonly relicGlyph: Mesh
  private relicId = ''
  private readonly cracks = new Map<number, CrackDecal>()
  private readonly zones = new Map<number, Group>()
  private readonly flashes = new Map<object, FlashMesh>()
  private readonly spareFlashes: FlashMesh[] = []
  private readonly flakes: Points
  private readonly flakeSeeds: Float32Array
  private readonly treasureSolids: Solids[]
  private readonly hazardSolids: Solids[]
  /** Scratch sets reused every frame. */
  private readonly aliveCracks = new Set<number>()
  private readonly liveFlashes = new Set<object>()
  private readonly rolls = new Map<number, { angle: number; x: number; y: number }>()
  private lastNow = 0
  private stride = 0

  /** `keepFrames`: frame-by-frame capture reads the picture back after the frame (store videos, covers). */
  constructor(canvas: HTMLCanvasElement, keepFrames: boolean) {
    // MSAA only where the pixel ratio is low; on dense phone screens it costs more than it shows.
    this.renderer = new WebGLRenderer({ canvas, antialias: (devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance', preserveDrawingBuffer: keepFrames })
    this.renderer.setClearColor('#dfe6f6')
    this.scene.add(this.hemi, this.sun, this.sun.target)
    this.sun.position.set(-500, 900, -400)

    const across = texture(paintAcross(), false)
    const ribbonMaterial = (colour: string, opacity: number, additive: boolean) =>
      new MeshBasicMaterial({ color: colour, map: across, transparent: true, opacity, vertexColors: true, depthWrite: false, blending: additive ? AdditiveBlending : NormalBlending, side: DoubleSide, forceSinglePass: true })
    this.trailLayers = [
      // The wide additive layer is the bloom-like halo round a solid colour stripe and a white core.
      { width: 46, lift: 0.8, material: ribbonMaterial('#ffffff', 0.55, true), tint: 'glow' as const },
      { width: 13, lift: 1, material: ribbonMaterial('#ffffff', 1, false), tint: 'stripe' as const },
      { width: 3.6, lift: 1.2, material: ribbonMaterial('#ffffff', 1, false), tint: 'fixed' as const },
    ].map((layer, order) => {
      const ribbon = new Ribbon(layer.material, layer.width, layer.lift)
      ribbon.mesh.renderOrder = 2 + order * 0.1
      this.scene.add(ribbon.mesh)
      return { ribbon, material: layer.material, tint: layer.tint, colour: '' }
    })

    const flat = (opacity: number, additive: boolean, colour = '#ffffff') =>
      new MeshBasicMaterial({ map: this.softDot, color: colour, transparent: true, opacity, depthWrite: false, blending: additive ? AdditiveBlending : NormalBlending })
    this.shadows = new Decals(new PlaneGeometry(1, 1), flat(0.34, false, '#1c3a78'), MAX_ITEMS + 16)
    this.glows = new Decals(new PlaneGeometry(1, 1), flat(0.55, true), MAX_ITEMS + 8)
    this.rings = new Decals(new RingGeometry(0.86, 1, 40), new MeshBasicMaterial({ color: '#ffd77a', transparent: true, opacity: 0.85, depthWrite: false, blending: AdditiveBlending }), MAX_ITEMS)
    this.shadows.mesh.renderOrder = 1
    this.glows.mesh.renderOrder = 1
    this.rings.mesh.renderOrder = 3
    this.glows.mesh.setColorAt(0, tmpColor.set('#ffffff'))

    const coinFace = texture(paintCoinFace())
    const coinCap = new MeshLambertMaterial({ map: coinFace, emissive: '#ffb000', emissiveIntensity: 0.22 })
    // One material for rim and faces: a single draw call for every coin on the lake.
    const coinGeometry = new CylinderGeometry(1, 1, 0.26, 22)
    coinGeometry.clearGroups()
    this.coins = new Solids(coinGeometry, coinCap, MAX_ITEMS)
    this.gems = new Solids(new OctahedronGeometry(1, 0), new MeshLambertMaterial({ color: '#6fdcff', emissive: '#1c7fe0', emissiveIntensity: 0.55, flatShading: true }), 32)
    this.ambers = new Solids(new DodecahedronGeometry(1, 0), new MeshLambertMaterial({ color: '#ffb347', emissive: '#c2560a', emissiveIntensity: 0.55, flatShading: true }), 32)
    this.orbs = new Solids(new IcosahedronGeometry(1, 2), new MeshLambertMaterial({ color: '#d6c8ff', emissive: '#8a5cff', emissiveIntensity: 0.85 }), 8)
    this.snowballs = new Solids(new IcosahedronGeometry(1, 1), new MeshLambertMaterial({ color: '#ffffff', flatShading: true }), MAX_HAZARDS)
    this.stones = new Solids(new DodecahedronGeometry(1, 0), new MeshLambertMaterial({ color: '#8d8fb0', flatShading: true }), MAX_HAZARDS)
    this.pucks = new Solids(new CylinderGeometry(1, 1, 0.42, 20), new MeshLambertMaterial({ color: '#262a38' }), MAX_HAZARDS)
    const fishShape = new Shape()
    fishShape.absellipse(0, 0, 1, 0.45, 0, Math.PI * 2, false, 0)
    const fishGeometry = new ShapeGeometry(fishShape, 12).rotateX(-Math.PI / 2)
    const tailShape = new Shape()
    tailShape.moveTo(0, 0)
    tailShape.lineTo(-0.7, 0.5)
    tailShape.lineTo(-0.55, 0)
    tailShape.lineTo(-0.7, -0.5)
    const fishMaterial = new MeshBasicMaterial({ color: '#ffb238', transparent: true, opacity: 0.9, depthWrite: false })
    this.fishes = new Solids(fishGeometry, fishMaterial, 6)
    this.fishTails = new Solids(new ShapeGeometry(tailShape).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#e8891c', transparent: true, opacity: 0.9, depthWrite: false }), 6)
    this.treasureSolids = [this.coins, this.gems, this.ambers, this.orbs, this.fishes, this.fishTails]
    this.hazardSolids = [this.snowballs, this.stones, this.pucks]
    for (const solid of [...this.treasureSolids, ...this.hazardSolids]) this.scene.add(solid.mesh)
    this.fishes.mesh.renderOrder = 1
    this.fishTails.mesh.renderOrder = 1
    this.scene.add(this.shadows.mesh, this.glows.mesh, this.rings.mesh)

    const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial({ color: '#bfeaff', emissive: '#4fa8f0', emissiveIntensity: 0.35, transparent: true, opacity: 0.7, depthWrite: false }))
    this.relicGlyph = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false }))
    this.relicGlyph.renderOrder = 4
    this.relic.add(this.relicGlyph, cube)
    this.relic.visible = false
    this.scene.add(this.relic)

    this.skater.root.scale.setScalar(SKATER_SIZE)
    this.scene.add(this.skater.root)

    this.flakeSeeds = new Float32Array(MAX_FLAKES * 4)
    const rand = seeded(51)
    for (let i = 0; i < this.flakeSeeds.length; i++) this.flakeSeeds[i] = rand()
    const flakeGeometry = new BufferGeometry()
    flakeGeometry.setAttribute('position', new BufferAttribute(new Float32Array(MAX_FLAKES * 3), 3).setUsage(DynamicDrawUsage))
    this.flakes = new Points(flakeGeometry, new PointsMaterial({ size: 14, map: this.softDot, transparent: true, depthWrite: false, opacity: 0.9, color: '#ffffff' }))
    this.flakes.frustumCulled = false
    this.flakes.renderOrder = 5
    this.scene.add(this.flakes)
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio)
    this.renderer.setSize(width, height, false)
  }

  /** Builds the lake, shore and backdrop once per lake and size. */
  private prepare(run: RunState): void {
    const { width, height, lake } = run.setup
    const key = `${lake.id}:${width}:${height}`
    if (key === this.lakeKey) return
    this.lakeKey = key
    this.disposeGroup(this.lake)
    this.scene.remove(this.lake)
    for (const decal of this.cracks.values()) this.disposeCrack(decal)
    this.cracks.clear()
    for (const zone of this.zones.values()) this.disposeGroup(zone)
    this.zones.clear()
    this.rolls.clear()
    this.originX = width / 2
    this.originZ = height / 2
    this.look = LAKE_LOOKS[lake.id]
    this.lake = buildLake(lake.id, this.look, width, height)
    this.scene.add(this.lake)
    this.hemi.color.set(this.look.ambientSky)
    this.hemi.groundColor.set(this.look.ambientGround)
    this.sun.color.set(this.look.sun)
    this.renderer.setClearColor(this.look.snow)
    if (this.spareFlashes.length === 0 && this.flashes.size === 0) {
      // Compile the loop flash shader now rather than at the first loop of the run.
      const warm = this.flashMesh()
      warm.mesh.geometry = new PlaneGeometry(1, 1)
      const scene = new Scene()
      scene.add(this.hemi.clone(), warm.mesh)
      this.renderer.compile(scene, this.camera)
      this.spareFlashes.push(warm)
    }
    this.stones.mesh.material = new MeshLambertMaterial({ color: this.look.rock, flatShading: true })
    document.body.style.background = this.look.outside
  }

  render(run: RunState, projection: Projection, fx: Fx, now: number, options: WorldOptions): void {
    this.prepare(run)
    const dt = Math.min(0.1, Math.max(0, now - this.lastNow))
    this.lastNow = now
    const pose = projection.pose
    this.camera.fov = pose.fov
    this.camera.aspect = projection.width / projection.height
    this.camera.near = pose.distance * 0.25
    this.camera.far = pose.distance * 4
    this.camera.position.set(...projection.eye)
    this.camera.lookAt(pose.tx, 0, pose.tz)
    this.camera.updateProjectionMatrix()

    const size = options.itemScale
    this.shadows.begin()
    this.glows.begin()
    this.rings.begin()
    this.drawTrail(run, options)
    this.drawItems(run, now, size, options.enclosed)
    this.drawHazards(run)
    this.drawCracks(run, options.enclosed)
    this.drawZones(run, now)
    this.drawSkater(run, now, dt, size, options.outfit)
    this.drawFlashes(fx)
    this.drawSnow(projection, now, options.reduceMotion)
    this.shadows.end()
    this.glows.end()
    this.rings.end()
    this.renderer.render(this.scene, this.camera)
  }

  private drawTrail(run: RunState, options: WorldOptions): void {
    const streak = run.streak
    const colour = streak >= 4 ? options.trail[2] : streak >= 2 ? options.trail[1] : options.trail[0]
    for (const layer of this.trailLayers) {
      // The stripe is the trail colour deepened towards ink blue, so even a pale trail reads on pale ice.
      if (layer.tint !== 'fixed' && layer.colour !== colour) {
        layer.colour = colour
        if (layer.tint === 'glow') layer.material.color.set(colour)
        else layer.material.color.set(colour).lerp(STRIPE_INK, 0.64)
      }
      layer.ribbon.update(run.trail, run.skater, this.originX, this.originZ, trailFade)
    }
  }

  private itemLift(kind: ItemKind, r: number): number {
    if (kind === 'orb') return r * 2.4
    if (kind === 'relic') return r * 1.1
    return r * 1.25
  }

  private drawItems(run: RunState, now: number, size: number, enclosed: ReadonlySet<number>): void {
    for (const solid of this.treasureSolids) solid.begin()
    let relic: Item | null = null
    for (const item of run.items) {
      const stagger = (item.id % 9) * 0.035
      const age = Math.max(0, run.time - item.bornAt - stagger)
      const appear = age >= 0.35 ? 1 : Math.max(0, easeOutBack(age / 0.35))
      if (appear <= 0) continue
      const since = run.time - item.nudgedAt
      const wobble = since < 0.45 ? Math.sin(since * 60) * 4 * (1 - since / 0.45) : 0
      const r = ITEM_RADIUS[item.kind] * size * appear
      const x = item.x - this.originX + wobble
      const z = item.y - this.originZ
      const bob = Math.sin(now * 3 + item.id) * r * 0.12
      const lift = this.itemLift(item.kind, r) + bob
      if (enclosed.has(item.id)) this.rings.add(x, z, 1.4, r + 7 + Math.sin(now * 12) * 1.5)
      switch (item.kind) {
        case 'coin': {
          // Faces the camera, swings gently and now and then spins round to glint.
          const spin = (now * 0.5 + item.id * 0.37) % 4
          const swing = spin < 1 ? spin * Math.PI * 2 : Math.sin(now * 2 + item.id) * 0.5
          tmpQuat.setFromAxisAngle(AXIS_Y, swing)
          tmpQuat2.setFromAxisAngle(AXIS_X, CAMERA_PITCH)
          this.coins.place(tmpPos.set(x, lift, z), tmpQuat.multiply(tmpQuat2), tmpScale.set(r, r, r))
          this.glows.add(x, z, 0.5, r * 4.2, GLOW_COIN)
          this.shadows.add(x + 3, z + 3, 0.3, r * 2.2)
          break
        }
        case 'gem':
          tmpQuat.setFromAxisAngle(AXIS_Y, now * 1.4 + item.id)
          this.gems.place(tmpPos.set(x, lift, z), tmpQuat, tmpScale.set(r * 0.85, r * 1.3, r * 0.85))
          this.glows.add(x, z, 0.5, r * 4.4, GLOW_GEM)
          this.shadows.add(x + 3, z + 3, 0.3, r * 2)
          break
        case 'amber':
          tmpQuat.setFromAxisAngle(AXIS_Y, now * 0.9 + item.id)
          this.ambers.place(tmpPos.set(x, lift, z), tmpQuat, tmpScale.set(r * 0.95, r * 0.95, r * 0.95))
          this.glows.add(x, z, 0.5, r * 4.2, GLOW_AMBER)
          this.shadows.add(x + 3, z + 3, 0.3, r * 2)
          break
        case 'orb': {
          const pulse = 1 + Math.sin(now * 4 + item.id) * 0.08
          this.orbs.place(tmpPos.set(x, lift + Math.sin(now * 1.7 + item.id) * 6, z), tmpQuat.identity(), tmpScale.set(r * pulse, r * pulse, r * pulse))
          this.glows.add(x, z, 0.5, r * 6, GLOW_ORB)
          this.shadows.add(x, z, 0.3, r * 1.8)
          break
        }
        case 'fish': {
          // Swimming under the ice: flat, half seen through it.
          const heading = Math.atan2(item.vy, item.vx)
          tmpQuat.setFromAxisAngle(AXIS_Y, -heading)
          this.fishes.place(tmpPos.set(x, 0.4, z), tmpQuat, tmpScale.set(r, 1, r))
          const tailX = x - Math.cos(heading) * r * 0.8
          const tailZ = z - Math.sin(heading) * r * 0.8
          tmpQuat2.setFromAxisAngle(AXIS_Y, -heading + Math.sin(now * 8) * 0.35)
          this.fishTails.place(tmpPos.set(tailX, 0.45, tailZ), tmpQuat2, tmpScale.set(r, 1, r))
          this.glows.add(x, z, 0.3, r * 5.5, GLOW_FISH)
          break
        }
        case 'relic':
          relic = item
          this.drawRelic(item, x, lift, z, r, now)
          this.glows.add(x, z, 0.5, r * 6, GLOW_RELIC)
          this.shadows.add(x + 3, z + 3, 0.3, r * 2.4)
          break
      }
    }
    if (!relic) this.relic.visible = false
    for (const solid of this.treasureSolids) solid.end()
  }

  private drawRelic(item: Item, x: number, lift: number, z: number, r: number, now: number): void {
    const id = item.relic ?? ''
    if (id !== this.relicId) {
      const image = relicGlyphImage(id)
      if (!image) return
      this.relicId = id
      const material = this.relicGlyph.material as MeshBasicMaterial
      material.map?.dispose()
      material.map = texture(paintGlyph(image))
      material.needsUpdate = true
    }
    this.relic.visible = true
    this.relic.position.set(x, lift, z)
    const cube = this.relic.children[1]
    cube.scale.setScalar(r * 2.2)
    cube.rotation.set(0.25, now * 0.6, 0.12)
    // The glyph faces the camera inside the turning cube.
    this.relicGlyph.scale.setScalar(r * 2)
    this.relicGlyph.rotation.set(CAMERA_PITCH - Math.PI / 2, 0, -0.18)
  }

  private drawHazards(run: RunState): void {
    for (const solid of this.hazardSolids) solid.begin()
    for (const h of run.hazards) {
      const x = h.x - this.originX
      const z = h.y - this.originZ
      let roll = this.rolls.get(h.id)
      if (!roll) {
        roll = { angle: 0, x: h.x, y: h.y }
        this.rolls.set(h.id, roll)
      }
      const travelled = Math.hypot(h.x - roll.x, h.y - roll.y)
      roll.x = h.x
      roll.y = h.y
      roll.angle += travelled < 40 ? travelled / h.radius : 0
      const speed = Math.hypot(h.vx, h.vy) || 1
      // Rolls about the axis across its direction of travel.
      tmpPos.set(h.vy / speed, 0, -h.vx / speed)
      tmpQuat.setFromAxisAngle(tmpPos, -roll.angle)
      if (h.kind === 'snowball') this.snowballs.place(tmpPos.set(x, h.radius, z), tmpQuat, tmpScale.setScalar(h.radius))
      else if (h.kind === 'stone') {
        tmpQuat.setFromAxisAngle(AXIS_Y, roll.angle * 0.3 + h.id)
        this.stones.place(tmpPos.set(x, h.radius * 0.7, z), tmpQuat, tmpScale.set(h.radius, h.radius * 0.75, h.radius))
      } else {
        tmpQuat.setFromAxisAngle(AXIS_Y, roll.angle * 0.5)
        this.pucks.place(tmpPos.set(x, h.radius * 0.22, z), tmpQuat, tmpScale.set(h.radius, h.radius, h.radius))
      }
      this.shadows.add(x + 4, z + 4, 0.3, h.radius * 2.6)
    }
    for (const solid of this.hazardSolids) solid.end()
  }

  private drawCracks(run: RunState, enclosed: ReadonlySet<number>): void {
    const alive = this.aliveCracks
    alive.clear()
    for (const crack of run.cracks) {
      alive.add(crack.id)
      let decal = this.cracks.get(crack.id)
      if (!decal) {
        const plain = texture(paintCrack(crack, false))
        const mesh = new Mesh(new PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: plain, transparent: true, depthWrite: false }))
        mesh.renderOrder = 1
        decal = { mesh, plain, warned: null }
        this.cracks.set(crack.id, decal)
        this.scene.add(mesh)
      }
      const warn = enclosed.has(crack.id)
      if (warn && !decal.warned) decal.warned = texture(paintCrack(crack, true))
      const material = decal.mesh.material as MeshBasicMaterial
      const map = warn && decal.warned ? decal.warned : decal.plain
      if (material.map !== map) {
        material.map = map
        material.needsUpdate = true
      }
      const grow = Math.min(1, (run.time - crack.bornAt) / 0.5)
      decal.mesh.scale.setScalar(Math.max(0.01, grow))
      decal.mesh.position.set(crack.x - this.originX, 0.2, crack.y - this.originZ)
    }
    for (const [id, decal] of this.cracks) {
      if (alive.has(id)) continue
      this.disposeCrack(decal)
      this.cracks.delete(id)
    }
  }

  private drawZones(run: RunState, now: number): void {
    for (const zone of run.zones) {
      let group = this.zones.get(zone.id)
      if (!group) {
        group = new Group()
        const half = zone.radius + 14
        const decal = new Mesh(new PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: texture(paintZone(zone)), transparent: true, depthWrite: false }))
        decal.renderOrder = 1
        decal.position.y = 0.15
        group.add(decal)
        if (zone.kind === 'drift') {
          const mound = new Mesh(new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new MeshLambertMaterial({ color: '#ffffff' }))
          mound.scale.set(zone.radius * 0.82, 9, zone.radius * 0.82)
          group.add(mound)
        } else {
          const pole = new Mesh(new CylinderGeometry(0.9, 0.9, 30, 6), new MeshLambertMaterial({ color: '#d8e0ea' }))
          pole.position.set(zone.radius + 6, 15, 0)
          const shape = new Shape()
          shape.moveTo(0, 0)
          shape.lineTo(14, -4)
          shape.lineTo(0, -9)
          const flag = new Mesh(new ShapeGeometry(shape), new MeshLambertMaterial({ color: '#ff5a3c', side: DoubleSide }))
          flag.position.set(zone.radius + 6, 30, 0)
          flag.name = 'flag'
          group.add(pole, flag)
        }
        group.position.set(zone.x - this.originX, 0, zone.y - this.originZ)
        this.zones.set(zone.id, group)
        this.scene.add(group)
      }
      const flag = group.getObjectByName('flag')
      if (flag) flag.rotation.y = Math.sin(now * 3 + zone.id) * 0.4
    }
  }

  private drawSkater(run: RunState, now: number, dt: number, size: number, outfit: OutfitConfig): void {
    const s = run.skater
    this.skater.dress(outfit)
    const fallen = run.time < s.fallenUntil
    const x = s.x - this.originX
    const z = s.y - this.originZ
    const root = this.skater.root
    root.position.set(x, 0, z)
    const spin = fallen ? (s.fallenUntil - run.time) * 9 : 0
    const heading = s.heading + spin
    root.rotation.set(0, Math.atan2(Math.cos(heading), Math.sin(heading)), 0)
    root.scale.setScalar(SKATER_SIZE * size)
    root.visible = !(fallen && Math.floor(now * 12) % 2 === 0)
    if (run.started && !fallen && !run.ended) this.stride += dt * (3.2 + Math.abs(s.turning) * 1.5)
    this.skater.pose(this.stride, s.turning, now, fallen ? Math.min(1, (1.5 - (s.fallenUntil - run.time)) * 2) : 0)
    this.shadows.add(x + 4, z + 6, 0.3, 58 * size, undefined, 0.8)
  }

  /** Loop flashes reuse their meshes and materials, so closing a loop never compiles a shader mid-run. */
  private flashMesh(): FlashMesh {
    const spare = this.spareFlashes.pop()
    if (spare) return spare
    const material = new ShaderMaterial({
      vertexShader: SHIMMER_VERTEX,
      fragmentShader: SHIMMER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uCentre: { value: new Vector2() },
        uReach: { value: 30 },
        uAge: { value: 0 },
        uStrength: { value: 1 },
        uColour: { value: new Color() },
        uWave: { value: new Color() },
      },
    })
    const mesh = new Mesh(new BufferGeometry(), material)
    mesh.position.y = 0.5
    mesh.renderOrder = 1
    mesh.frustumCulled = false
    return { mesh, material }
  }

  private drawFlashes(fx: Fx): void {
    const live = this.liveFlashes
    live.clear()
    for (const flash of fx.flashes) {
      live.add(flash)
      let entry = this.flashes.get(flash)
      if (!entry) {
        let cx = 0
        let cz = 0
        for (const p of flash.polygon) {
          cx += p.x - this.originX
          cz += p.y - this.originZ
        }
        cx /= flash.polygon.length
        cz /= flash.polygon.length
        const reach = Math.max(...flash.polygon.map((p) => Math.hypot(p.x - this.originX - cx, p.y - this.originZ - cz)))
        const shape = new Shape(flash.polygon.map((p) => new Vector2(p.x - this.originX, -(p.y - this.originZ))))
        entry = this.flashMesh()
        entry.mesh.geometry.dispose()
        entry.mesh.geometry = new ShapeGeometry(shape).rotateX(-Math.PI / 2)
        const tone = flash.tone
        const u = entry.material.uniforms
        u.uCentre.value.set(cx, cz)
        u.uReach.value = Math.max(30, reach)
        u.uStrength.value = tone === 'gold' ? (fx.reduceFlash ? 0.4 : 1) : tone === 'water' ? 0.9 : 0.5
        u.uColour.value.set(tone === 'gold' ? '#ffcf3a' : tone === 'water' ? '#0b2a52' : '#9fe4ff')
        u.uWave.value.set(tone === 'water' ? '#3a7cc0' : '#f2fdff')
        this.flashes.set(flash, entry)
        this.scene.add(entry.mesh)
      }
      entry.material.uniforms.uAge.value = 1 - flash.life / flash.max
    }
    for (const [flash, entry] of this.flashes) {
      if (live.has(flash)) continue
      this.scene.remove(entry.mesh)
      this.flashes.delete(flash)
      this.spareFlashes.push(entry)
    }
  }

  private drawSnow(projection: Projection, now: number, reduceMotion: boolean): void {
    this.flakes.visible = !reduceMotion
    if (reduceMotion) return
    const attr = this.flakes.geometry.getAttribute('position') as BufferAttribute
    const positions = attr.array as Float32Array
    const spanX = projection.lakeWidth * 1.3
    const spanZ = projection.lakeHeight * 1.3
    const top = 420
    for (let i = 0; i < MAX_FLAKES; i++) {
      const seeds = this.flakeSeeds
      const k = i * 4
      const fall = (seeds[k + 2] + now * (0.03 + seeds[k + 3] * 0.04)) % 1
      positions[i * 3] = (seeds[k] - 0.5) * spanX + Math.sin(now * 0.5 + seeds[k + 3] * 9) * 12
      positions[i * 3 + 1] = top * (1 - fall)
      positions[i * 3 + 2] = (seeds[k + 1] - 0.5) * spanZ + projection.pose.tz
    }
    attr.needsUpdate = true
  }

  /** The skater in an outfit, three-quarter view, for the shop. */
  outfitPortrait(outfit: OutfitConfig, px: number): HTMLCanvasElement {
    const model = new SkaterModel()
    model.dress(outfit)
    model.pose(0.6, 0, 0.4, 0)
    model.root.rotation.y = 0.5
    const scene = new Scene()
    scene.add(new HemisphereLight('#eef4ff', '#b8b0dc', 2.2), model.root)
    const light = new DirectionalLight('#fff0dc', 1.6)
    light.position.set(-2, 4, 3)
    scene.add(light)
    const camera = new PerspectiveCamera(24, 1, 0.1, 50)
    camera.position.set(0, 2.2, 5.4)
    camera.lookAt(0, 0.95, 0)
    const target = new WebGLRenderTarget(px, px)
    target.texture.colorSpace = SRGBColorSpace
    this.renderer.setRenderTarget(target)
    this.renderer.setClearColor('#000000', 0)
    this.renderer.clear()
    this.renderer.render(scene, camera)
    const pixels = new Uint8Array(px * px * 4)
    this.renderer.readRenderTargetPixels(target, 0, 0, px, px, pixels)
    this.renderer.setRenderTarget(null)
    this.renderer.setClearColor(this.look.snow, 1)
    target.dispose()
    model.dispose()
    const out = document.createElement('canvas')
    out.width = px
    out.height = px
    const ctx = out.getContext('2d')
    if (ctx) {
      const image = ctx.createImageData(px, px)
      for (let row = 0; row < px; row++) image.data.set(pixels.subarray((px - 1 - row) * px * 4, (px - row) * px * 4), row * px * 4)
      ctx.putImageData(image, 0, 0)
    }
    return out
  }

  private disposeCrack(decal: CrackDecal): void {
    this.scene.remove(decal.mesh)
    decal.mesh.geometry.dispose()
    ;(decal.mesh.material as Material).dispose()
    decal.plain.dispose()
    decal.warned?.dispose()
  }

  private disposeGroup(group: Group): void {
    this.scene.remove(group)
    group.traverse((o) => {
      if (o instanceof Mesh || o instanceof InstancedMesh) {
        o.geometry.dispose()
        const materials: Material[] = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of materials) {
          const map = (m as MeshBasicMaterial).map
          if (map instanceof Texture) map.dispose()
          m.dispose()
        }
      }
    })
  }
}

/** Ice, snow, shore banks, decor, distant hills and the sky for one lake. Static: built once per lake and size. */
function buildLake(id: LakeId, look: LakeLook, width: number, height: number): Group {
  const group = new Group()
  const rand = seeded(id.length * 977 + width + height)
  const ice = new Mesh(new PlaneGeometry(width, height).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: texture(paintIce(look, width, height, 9301 + width)) }))
  group.add(ice)
  const ground = new Mesh(new PlaneGeometry(width * 8, height * 8).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: look.snow, map: texture(paintSnow(id.length * 13)) }))
  ground.position.y = -1
  group.add(ground)
  const hw = width / 2
  const hh = height / 2

  // Snow banks: squashed lumps just outside the edge, so the walls read as soft snow.
  const lumps: [number, number, number][] = []
  const perimeter = (width + height) * 2
  const n = Math.round(perimeter / 22)
  for (let i = 0; i < n; i++) {
    const s = (i / n) * perimeter
    let x: number
    let z: number
    let ox = 0
    let oz = 0
    if (s < width) [x, z, oz] = [-hw + s, -hh, -1]
    else if (s < width + height) [x, z, ox] = [hw, -hh + (s - width), 1]
    else if (s < width * 2 + height) [x, z, oz] = [hw - (s - width - height), hh, 1]
    else [x, z, ox] = [-hw, hh - (s - width * 2 - height), -1]
    const out = 12 + rand() * 8
    lumps.push([x + ox * out, z + oz * out, 15 + rand() * 9])
  }
  const bank = new InstancedMesh(new SphereGeometry(1, 10, 6), new MeshLambertMaterial({ color: '#ffffff' }), lumps.length)
  lumps.forEach(([x, z, r], i) => bank.setMatrixAt(i, tmpMatrix.compose(tmpPos.set(x, 0, z), tmpQuat.identity(), tmpScale.set(r * 1.3, r * 0.6, r * 1.3))))
  group.add(bank)

  // Decor stays clear of the near shore, where it would stand in front of the ice.
  const spots = (count: number, near: number, far: number): [number, number, number][] => {
    const out: [number, number, number][] = []
    for (let i = 0; i < count; i++) {
      const side = i % 3
      const t = rand()
      const d = near + rand() * (far - near)
      if (side === 0) out.push([(t - 0.5) * (width + 260), -hh - d, rand()])
      else if (side === 1) out.push([-hw - d, -hh + t * (height + 40), rand()])
      else out.push([hw + d, -hh + t * (height + 40), rand()])
    }
    return out
  }
  const add = (geometry: BufferGeometry, colour: string, places: [number, number, number][], transform: (p: [number, number, number]) => [number, number, number, number, number, number], extra: Partial<{ flat: boolean; emissive: string }> = {}) => {
    const material = new MeshLambertMaterial({ color: colour, flatShading: extra.flat ?? true, ...(extra.emissive ? { emissive: extra.emissive, emissiveIntensity: 0.9 } : {}) })
    const mesh = new InstancedMesh(geometry, material, places.length)
    places.forEach((p, i) => {
      const [x, y, z, sx, sy, sz] = transform(p)
      mesh.setMatrixAt(i, tmpMatrix.compose(tmpPos.set(x, y, z), tmpQuat.setFromAxisAngle(AXIS_Y, p[2] * 6), tmpScale.set(sx, sy, sz)))
    })
    group.add(mesh)
  }
  const pine = paintedGeometry([
    { geometry: new ConeGeometry(0.42, 0.55, 7), colour: look.pine, at: [0, 0.42, 0] },
    { geometry: new ConeGeometry(0.34, 0.48, 7), colour: look.pine, at: [0, 0.74, 0] },
    { geometry: new ConeGeometry(0.24, 0.42, 7), colour: look.pine, at: [0, 1, 0] },
    { geometry: new ConeGeometry(0.12, 0.2, 7), colour: '#ffffff', at: [0, 1.18, 0] },
    { geometry: new CylinderGeometry(0.06, 0.07, 0.25, 6), colour: '#7a4f3a', at: [0, 0.12, 0] },
  ])
  const pineMaterial = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const pines = (scale: number, at: [number, number, number][]) => {
    const mesh = new InstancedMesh(pine, pineMaterial, at.length)
    at.forEach(([x, z, r], i) => mesh.setMatrixAt(i, tmpMatrix.compose(tmpPos.set(x, 0, z), tmpQuat.setFromAxisAngle(AXIS_Y, r * 6), tmpScale.setScalar((34 + r * 30) * scale))))
    group.add(mesh)
  }
  // The near shore fills the thumb's corner of a phone: far enough out that nothing rises over the ice.
  const nearShore = (count: number): [number, number, number][] =>
    Array.from({ length: count }, () => [(rand() - 0.5) * (width + 300), hh + 95 + rand() * 260, rand()] as [number, number, number])
  for (const decor of look.decor) {
    if (decor === 'pines') {
      pines(1.6, spots(look.decor[0] === 'pines' ? 60 : 30, 40, 220))
      pines(0.95, nearShore(14))
    }
    if (decor === 'rocks') add(new DodecahedronGeometry(1, 0), look.rock, [...spots(26, 30, 160), ...nearShore(10)], ([x, z, r]) => [x, 4, z, 14 + r * 26, 10 + r * 22, 14 + r * 20])
    if (decor === 'iceblocks') add(new BoxGeometry(1, 1, 1), '#bfeeff', spots(24, 30, 160), ([x, z, r]) => [x, 10 + r * 10, z, 20 + r * 30, 20 + r * 30, 18 + r * 20], { emissive: '#3aa8e0' })
    if (decor === 'lamps') {
      const at = spots(12, 34, 60)
      add(new CylinderGeometry(1.4, 1.8, 1, 6), '#3a3f5a', at, ([x, z]) => [x, 30, z, 1, 60, 1])
      add(new SphereGeometry(1, 10, 8), '#fff4d0', at, ([x, z]) => [x, 63, z, 6, 6, 6], { flat: false, emissive: '#ffcf6a' })
    }
    if (decor === 'reeds') add(new ConeGeometry(1, 1, 4), '#a68a52', spots(30, 18, 40), ([x, z, r]) => [x, 9 + r * 6, z, 1.6, 18 + r * 12, 1.6])
  }

  // A cabin with lit windows and two snowmen on the near shore: the thumb's corner of a phone gets something to look at.
  const props: PaintedPart[] = []
  const roofShape = new Shape()
  roofShape.moveTo(-56, 0)
  roofShape.lineTo(0, 40)
  roofShape.lineTo(56, 0)
  props.push(
    { geometry: new BoxGeometry(90, 52, 64).translate(0, 26, 0), colour: '#b0704a' },
    { geometry: new ExtrudeGeometry(roofShape, { depth: 76, bevelEnabled: false }).translate(0, 50, -38), colour: '#ffffff' },
    { geometry: new BoxGeometry(16, 16, 1).translate(-22, 28, 32.5), colour: '#ffe08a' },
    { geometry: new BoxGeometry(16, 16, 1).translate(22, 28, 32.5), colour: '#ffe08a' },
  )
  const cabin = new Mesh(paintedGeometry(props), new MeshLambertMaterial({ vertexColors: true, emissive: '#3a2a10', emissiveIntensity: 0.4 }))
  cabin.position.set(-hw * 0.45, 0, hh + 230)
  cabin.rotation.y = 0.35
  group.add(cabin)
  const snowman = paintedGeometry([
    { geometry: new SphereGeometry(22, 12, 9), colour: '#ffffff', at: [0, 18, 0] },
    { geometry: new SphereGeometry(16, 12, 9), colour: '#ffffff', at: [0, 48, 0] },
    { geometry: new SphereGeometry(11, 12, 9), colour: '#ffffff', at: [0, 72, 0] },
    { geometry: new ConeGeometry(2.6, 12, 6), colour: '#ff8a2a', at: [0, 72, 15], rotate: [Math.PI / 2, 0, 0] },
    { geometry: new TorusGeometry(12, 3.4, 6, 14), colour: look.accent, at: [0, 61, 0], rotate: [Math.PI / 2, 0, 0] },
  ])
  const snowmen = new InstancedMesh(snowman, new MeshLambertMaterial({ vertexColors: true }), 2)
  ;[
    [hw * 0.5, hh + 150, 1],
    [hw * 0.15, hh + 330, 0.8],
  ].forEach(([x, z, k], i) => snowmen.setMatrixAt(i, tmpMatrix.compose(tmpPos.set(x, 0, z), tmpQuat.setFromAxisAngle(AXIS_Y, -0.4), tmpScale.setScalar(k))))
  group.add(snowmen)

  // Low-poly hills and far pines on the horizon, then the twilight sky, all facing the camera.
  // Rotated to face the camera, so the painted sky and hills show undistorted above the far shore.
  const face = CAMERA_PITCH - Math.PI / 2
  const upY = Math.cos(face)
  const upZ = Math.sin(face)
  const horizon = -hh - 260
  const hillParts: PaintedPart[] = look.hills.map((colour, layer) => {
    const shape = new Shape()
    const span = width * 3.2
    shape.moveTo(-span / 2, 0)
    for (let x = -span / 2; x <= span / 2; x += 70 + rand() * 60) shape.lineTo(x, (layer === 0 ? 240 : 140) * (0.35 + rand() * 0.65))
    shape.lineTo(span / 2, 0)
    // Both ranges in one mesh; the front one a little nearer and drawn over the back one.
    return { geometry: new ShapeGeometry(shape), colour, at: [0, 0, layer * 2] as const }
  })
  const hills = new Mesh(paintedGeometry(hillParts), new MeshBasicMaterial({ vertexColors: true }))
  hills.position.set(0, -2, horizon)
  hills.rotation.x = face
  group.add(hills)
  const far = spots(40, 150, 300).filter(([, z]) => z < -hh - 140)
  const silhouette = new InstancedMesh(new ConeGeometry(1, 1, 5), new MeshBasicMaterial({ color: look.hills[0] }), far.length)
  far.forEach(([x, z, r], i) => silhouette.setMatrixAt(i, tmpMatrix.compose(tmpPos.set(x, 30 + r * 20, z), tmpQuat.identity(), tmpScale.set(18 + r * 10, 60 + r * 40, 18 + r * 10))))
  group.add(silhouette)
  const sky = new Mesh(new PlaneGeometry(width * 5, 1400), new MeshBasicMaterial({ map: texture(paintSky(look, id.length * 31)) }))
  sky.position.set(0, 700 * upY - 4, horizon - 40 + 700 * upZ)
  sky.rotation.x = face
  group.add(sky)
  return group
}

/** null when the browser cannot draw WebGL (the game then shows a notice instead of the lake). */
export function createLakeWorld(canvas: HTMLCanvasElement, keepFrames = false): LakeWorld | null {
  const probe = document.createElement('canvas')
  if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return null
  return new LakeWorld(canvas, keepFrames)
}
