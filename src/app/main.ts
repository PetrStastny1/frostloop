import '../styles/main.css'
import { Sound } from '../game/feedback/audio.ts'
import { botInput, botTraceInput, createBotMemory, type BotMemory } from '../game/logic/bot.ts'
import { TRAILS, TURN_RADIUS, WORLD_LONG_MAX, WORLD_SHORT, lakeMissions, outfitById, trailById, type LakeId, type OutfitId, type TrailId, type UpgradeId } from '../game/logic/config.ts'
import { dailyChallenge, dayKey, type DailyChallenge } from '../game/logic/daily.ts'
import {
  applyRun,
  buyOutfit,
  buyTrail,
  buyUpgrade,
  completedOn,
  dailySettled,
  doubleRunCoins,
  followAssist,
  missionValue,
  runSetupFor,
  summarize,
  unlockedLakes,
  type Progress,
  type Settings,
} from '../game/logic/progress.ts'
import type { Vec } from '../game/logic/geometry.ts'
import { coached, createCoach, ghostHeading, updateCoach, type Coach } from '../game/logic/coach.ts'
import { advance, createRun, rotateWorld, type RunEvent, type RunState, type SteerInput } from '../game/logic/run.ts'
import { Fx } from '../game/render/fx.ts'
import { drawOverlay, enclosedBy, trailColor, type CoachView as OverlayCoach } from '../game/render/overlay.ts'
import type { LakeWorld } from '../game/render3d/world.ts'
import { fitCamera, followTarget, type CameraFit, type Projection } from '../game/view/camera.ts'
import { loadProgress, saveProgress } from '../game/storage/save.ts'
import { formatNumber, setLocale, t } from '../i18n/strings.ts'
import { createPlatform, type AdHooks } from '../platform/index.ts'
import { ICONS } from '../ui/icons.ts'
import {
  albumScreen,
  dailyScreen,
  lakesScreen,
  missionChip,
  missionText,
  noWebglScreen,
  pauseScreen,
  resultsScreen,
  settingsScreen,
  shopScreen,
  steerHint,
  titleScreen,
  useOutfitPainter,
  type ShopTab,
} from '../ui/screens.ts'

type Mode = 'title' | 'run' | 'paused' | 'ending' | 'results'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ctx = canvas.getContext('2d')!
const stage = document.querySelector<HTMLElement>('#stage')!
const hud = document.querySelector<HTMLElement>('#hud')!
const hint = document.querySelector<HTMLElement>('#hint')!
const screen = document.querySelector<HTMLElement>('#screen')!
const stick = document.querySelector<HTMLElement>('#stick')!
const stickKnob = stick.querySelector<HTMLElement>('span')!

/**
 * Dev server only (stripped from production builds): `?autoplay` lets the autopilot skate real runs and
 * `?manual` hands the frame clock to the capture tool, so store videos are rendered frame by frame.
 */
const capture = import.meta.env.DEV ? new URLSearchParams(location.search) : null
const autoplay = capture?.has('autoplay') ?? false
const manualClock = capture?.has('manual') ?? false
/** Dev server only: `?zoom=1.7&near=0.9` frames the store video on a phone the way a phone frames the game, closer. */
const captureZoom = Number(capture?.get('zoom')) || undefined
const captureNear = Number(capture?.get('near')) || undefined

const platform = createPlatform()
const sound = new Sound()
const fx = new Fx()
const worldCanvas = document.querySelector<HTMLCanvasElement>('#world')!
/** The three.js lake, loaded as its own chunk while the portal SDK starts. */
let world: LakeWorld | null = null
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

/** Canvas pixels per CSS px on the title (the attract run behind the menu), whatever the screen's DPR. */
const TITLE_RESOLUTION = 0.75
/** WebGL pixel ratio cap in a run; the 2D overlay of sparks and text stays sharp up to 2. */
const WORLD_RATIO_CAP = 1.5
/** Camera follow rate (1/s) on touch: quick enough that the skater stays near his spot at full speed. */
const CAMERA_EASE = 6
/** Vertical field of view: narrow, so the far side of the lake is not much smaller than the near side. */
const CAMERA_FOV = 20

interface View {
  fit: CameraFit
  /** The camera this frame: the fit's base moved along the lake by the follow. */
  camera: Projection
  /** Touch layout: the camera follows the skater (false: the whole lake in view, a still camera). */
  follows: boolean
  tx: number
  tz: number
  /** Overlay canvas pixels per CSS px. */
  dpr: number
  /** Treasures and the skater are drawn larger on small screens. */
  itemScale: number
}
/** Render resolution factors, stepped down by adaptResolution(). */
const RESOLUTION_STEPS = [1, 0.8, 0.65, 0.5]
let resolutionStep = 0
let slowFrames = 1 / 60
let sampledFrames = 0

let progress: Progress = loadProgress()
let saveFailed = false
let mode: Mode = 'title'
let run: RunState = createAttractRun()
let daily: DailyChallenge | null = null
let botMemory: BotMemory = createBotMemory()
let view: View = fitView(run)
let endingTimer = 0
/** Per run: the first loop of this run clears the steering hint. */
let runLoopSeen = false
let keepHintUntilLoop = false
let wasStarted = false
let usedKeyboard = false
let lastFrame = performance.now()
interface SteerPointer {
  x: number
  y: number
  startX: number
  startY: number
  downAt: number
}

let input: SteerInput = { left: false, right: false }
/** First runs: the wordless coach (ghost path, pulsing target, ghost thumb, nudges). */
let coach: Coach = createCoach()
let coachOn = false
let coachAlpha = 0
let ghostThumb: { x: number; y: number } | null = null
/** Hold-to-steer: the point on the ice the skater is heading for, shown as a dotted cue while touching. */
let cue: Vec | null = null
const pointers = new Map<number, SteerPointer>()
/** Desktop follow steering: the cursor over the lake, and whether a click in this run handed it the steering. */
let mouse: { x: number; y: number } | null = null
let mouseSteers = false
const keys = new Set<string>()

applySettings(progress.settings)

function hudTopInset(): number {
  return innerWidth < 700 ? 64 : 70
}

function worldSize(): { width: number; height: number } {
  const availW = innerWidth - 20
  const availH = innerHeight - hudTopInset() - 10
  const aspect = availH / availW
  if (aspect >= 1) return { width: WORLD_SHORT, height: Math.round(Math.min(WORLD_LONG_MAX, WORLD_SHORT * aspect)) }
  return { width: Math.round(Math.min(WORLD_LONG_MAX, WORLD_SHORT / aspect)), height: WORLD_SHORT }
}

function isPortrait(width: number, height: number): boolean {
  return height >= width
}

/**
 * Render resolution steps down when frames run long (slow phones, throttled CPUs) and never back up
 * within a session, so the picture does not pump. Logic runs on its fixed step either way.
 */

function adaptResolution(realDt: number): void {
  if (resolutionStep >= RESOLUTION_STEPS.length - 1) return
  // Average frame time over about a second; below 55 fps for that long means the phone is struggling.
  slowFrames = slowFrames * 0.97 + realDt * 0.03
  sampledFrames++
  if (sampledFrames > 90 && slowFrames > 1 / 55) {
    sampledFrames = 0
    slowFrames = 1 / 60
    resolutionStep++
    view = fitView(run)
  }
}

/** Touch screens get the following camera that keeps the skater above the thumb; mouse screens see the whole lake. */
function touchLayout(): boolean {
  const device = platform.device()
  if (device) return device !== 'desktop'
  return matchMedia('(pointer: coarse)').matches
}

function fitView(state: RunState): View {
  const step = RESOLUTION_STEPS[resolutionStep]
  const deviceRatio = Math.min(2, devicePixelRatio || 1)
  const title = mode === 'title'
  const touch = touchLayout()
  // The title's attract run is a soft backdrop under the menu: it is drawn at reduced resolution.
  const dpr = title ? TITLE_RESOLUTION * step : deviceRatio * step
  const worldRatio = (title ? 1 : Math.min(WORLD_RATIO_CAP, deviceRatio)) * step
  const screenSize = { width: innerWidth, height: innerHeight }
  const fit = fitCamera({
    screen: screenSize,
    lake: { width: state.setup.width, height: state.setup.height },
    // The title shows sky and shore round the whole lake; a run frames the lake under the HUD.
    // On touch the far shore starts under the mission chip, which shares the top edge with the hint.
    band: title ? { top: innerHeight * (innerHeight > innerWidth ? 0.26 : 0.14), bottom: innerHeight * 0.06, side: -10 } : { top: hudTopInset() + (touch ? 46 : 2), bottom: 10, side: 6 },
    fov: CAMERA_FOV,
    whole: title || !touch,
    align: title ? 'centre' : 'bottom',
    zoom: captureZoom,
    nearEdge: captureNear,
  })
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
  world?.setSize(innerWidth, innerHeight, worldRatio)
  const centre = fit.base.toScreen(state.setup.width / 2, state.setup.height / 2)
  // Touch: start on the skater rather than easing over from the far shore.
  const start = followTarget(fit, state.skater)
  const camera = fit.base.withTarget(start.tz, start.tx)
  return { fit, camera, follows: !(title || !touch), tx: start.tx, tz: start.tz, dpr, itemScale: centre.scale < 0.9 ? 1.3 : 1 }
}

function createAttractRun(): RunState {
  const { width, height } = worldSize()
  const setup = runSetupFor({ ...progress, runsPlayed: 3 }, width, height, 1 + Math.floor(Math.random() * 1e6))
  const attract = createRun({ ...setup, duration: 1e9, relic: null, lake: { ...setup.lake, hazards: [], wind: null } })
  attract.started = true
  return attract
}

function applySettings(settings: Settings): void {
  sound.enabled = settings.sound
  sound.music = settings.music
  fx.shakeStrength = reducedMotion.matches ? 0 : settings.shake
  fx.reduceFlash = settings.reduceFlash || reducedMotion.matches
  fx.reduceMotion = reducedMotion.matches
}

function persist(next: Progress): void {
  progress = next
  if (!saveProgress(progress)) saveFailed = true
}

function todayChallenge(): DailyChallenge {
  return dailyChallenge(dayKey(Date.now()), unlockedLakes(progress))
}

function dailyOpen(): boolean {
  return completedOn(progress, 'pond') >= 2
}

const adHooks: AdHooks = {
  started: () => sound.silence('ad', true),
  ended: () => sound.silence('ad', false),
}

// ---------- Screens ----------

function show(node: HTMLElement | null): void {
  screen.replaceChildren(...(node ? [node] : []))
  const focusable = node?.querySelector<HTMLElement>('[data-testid="play"]') ?? node?.querySelector<HTMLElement>('[data-testid="again"]') ?? node?.querySelector<HTMLElement>('button')
  if (node && focusable && document.activeElement !== focusable && !touchLayout()) focusable.focus({ preventScroll: true })
}

function goTitle(): void {
  mode = 'title'
  platform.gameplayStop()
  hud.hidden = true
  hint.hidden = true
  daily = null
  run = createAttractRun()
  botMemory = createBotMemory()
  view = fitView(run)
  fx.flyers = []
  const today = todayChallenge()
  show(
    titleScreen(
      progress,
      { dailyOpen: dailyOpen(), dailyDoneToday: dailySettled(progress.daily, today.day), saveFailed },
      {
        play: () => startRun(null),
        shop: () => openShop('upgrades', goTitle),
        lakes: openLakes,
        album: () => show(albumScreen(progress, goTitle)),
        daily: openDaily,
        settings: () => openSettings(goTitle),
        toggleMusic: () => {
          sound.unlock()
          const settings = { ...progress.settings, music: !progress.settings.music }
          persist({ ...progress, settings })
          applySettings(settings)
          goTitle()
        },
      },
    ),
  )
}

function openShop(tab: ShopTab, back: () => void): void {
  show(
    shopScreen(progress, tab, {
      buy: (id: UpgradeId) => {
        const next = buyUpgrade(progress, id)
        if (!next) return
        persist(next)
        sound.buy()
        openShop(tab, back)
      },
      outfit: (id: OutfitId) => {
        const next = buyOutfit(progress, id)
        if (!next) return
        if (!progress.outfits.includes(id)) sound.buy()
        else sound.tap()
        persist(next)
        openShop(tab, back)
      },
      trail: (id: TrailId) => {
        const next = buyTrail(progress, id)
        if (!next) return
        if (!progress.trails.includes(id)) sound.buy()
        else sound.tap()
        persist(next)
        openShop(tab, back)
      },
      tab: (next) => {
        sound.tap()
        openShop(next, back)
      },
      close: back,
    }),
  )
}

function openLakes(): void {
  show(
    lakesScreen(
      progress,
      (id: LakeId) => {
        persist({ ...progress, lake: id })
        sound.tap()
        goTitle()
      },
      goTitle,
    ),
  )
}

function openDaily(): void {
  const challenge = todayChallenge()
  const midnight = Date.parse(`${challenge.day}T00:00:00Z`) + 86_400_000
  show(dailyScreen(progress, challenge, midnight - Date.now(), { play: () => startRun(challenge), close: goTitle }))
}

function openSettings(back: () => void): void {
  show(
    settingsScreen(
      progress.settings,
      (settings) => {
        persist({ ...progress, settings })
        applySettings(settings)
        openSettings(back)
      },
      back,
    ),
  )
}

function usesKeyboard(): boolean {
  const device = platform.device()
  if (device) return device === 'desktop'
  return usedKeyboard || matchMedia('(pointer: fine)').matches
}

function startRun(challenge: DailyChallenge | null): void {
  sound.unlock()
  daily = challenge
  const { width, height } = worldSize()
  mode = 'run'
  run = createRun(runSetupFor(progress, width, height, Math.floor(Math.random() * 2 ** 31), challenge))
  if (autoplay) botMemory = createBotMemory()
  view = fitView(run)
  fx.flyers = []
  fx.particles = []
  runLoopSeen = false
  wasStarted = false
  coach = createCoach()
  coachOn = coached(progress.runsPlayed, challenge !== null)
  coachAlpha = 0
  ghostThumb = null
  // The first runs keep the hint until a loop closes, also while the orbit help fades out.
  keepHintUntilLoop = progress.runsPlayed < FADE_HINT_RUNS
  show(null)
  buildHud()
  // The skater waits for the first input, so the hint shows at every start.
  hint.hidden = false
  hint.replaceChildren(currentHint(usesKeyboard()))
  mouseSteers = false
  releaseAll()
}

/** Runs that keep the steering hint until the first loop: the tutorial runs and the runs where the orbit help fades. */
const FADE_HINT_RUNS = 4

function currentHint(keyboard: boolean): HTMLElement {
  return steerHint(progress.settings.control, keyboard, !daily && followAssist(progress.runsPlayed) < 1)
}

/** Between runs a midgame ad may play (Full Launch only, CrazyGames caps how often). */
async function nextRun(challenge: DailyChallenge | null): Promise<void> {
  try {
    if (platform.adsEnabled && progress.runsPlayed >= 3) {
      show(null)
      await platform.midgame(adHooks)
    }
  } finally {
    // The results screen is already gone: whatever the ad did, the next run starts.
    startRun(challenge)
  }
}

/** Later runs drop the hint shortly after the first input; the first two keep it until a loop closes. */
function onRunStarted(): void {
  platform.gameplayStart()
  if (keepHintUntilLoop) return
  const current = run
  setTimeout(() => {
    if (run === current && mode === 'run') hint.replaceChildren()
  }, 1200)
}

function pause(): void {
  if (mode !== 'run') return
  mode = 'paused'
  platform.gameplayStop()
  releaseAll()
  show(
    pauseScreen(
      () => {
        show(null)
        mode = 'run'
        lastFrame = performance.now()
        if (run.started) platform.gameplayStart()
      },
      () => {
        show(null)
        finishRun()
      },
    ),
  )
}

function finishRun(): void {
  platform.gameplayStop()
  const summary = summarize(run, daily)
  const challenge = daily
  const outcome = applyRun(progress, summary)
  persist(outcome.progress)
  if (outcome.completed.length > 0 || outcome.dailyDone) sound.mission()
  if (outcome.newRelics.length > 0) sound.relicCaught()
  if (outcome.unlocked.length > 0) platform.happytime()
  mode = 'results'
  hud.hidden = true
  hint.hidden = true
  show(
    resultsScreen(summary, outcome, {
      again: () => void nextRun(challenge),
      shop: () => openShop('upgrades', goTitle),
      home: goTitle,
      doubleCoins: platform.adsEnabled
        ? async () => {
            const watched = await platform.rewarded(adHooks)
            if (watched) persist(doubleRunCoins(progress, summary))
            return watched
          }
        : undefined,
    }),
  )
}

// ---------- HUD ----------

let hudCoins: HTMLElement
let hudCoinValue: HTMLElement
let hudTimer: HTMLElement
let hudTimerText: HTMLElement
let hudTimerBar: HTMLElement
let hudStreak: HTMLElement
let chip: ReturnType<typeof missionChip>
let shownCoins = 0

function buildHud(): void {
  hud.hidden = false
  shownCoins = 0
  hudCoinValue = document.createElement('span')
  hudCoinValue.textContent = '0'
  hudCoins = document.createElement('div')
  hudCoins.className = 'pill'
  hudCoins.dataset.testid = 'hud-coins'
  const dot = document.createElement('span')
  dot.className = 'coin-dot'
  hudCoins.append(dot, hudCoinValue)
  hudTimer = document.createElement('div')
  hudTimer.className = 'pill timer'
  hudTimerText = document.createElement('span')
  hudTimerText.className = 'num'
  hudTimerBar = document.createElement('span')
  hudTimerBar.className = 'timer-bar'
  hudStreak = document.createElement('span')
  hudStreak.className = 'streak'
  hudTimer.append(hudTimerText, hudStreak, hudTimerBar)
  const pauseButton = document.createElement('button')
  pauseButton.className = 'pill hud-button icon'
  pauseButton.setAttribute('aria-label', t('paused'))
  pauseButton.dataset.testid = 'pause'
  pauseButton.innerHTML = ICONS.pause
  pauseButton.addEventListener('pointerdown', (e) => e.stopPropagation())
  pauseButton.addEventListener('click', pause)
  chip = missionChip()
  hudCache.clear()
  hudFrame = 0
  hud.replaceChildren(hudCoins, hudTimer, pauseButton, chip.node)
}

/** Writes to the DOM only when a value changes; per-frame text writes cost layout on slow phones. */
const hudCache = new Map<HTMLElement, string>()
function setText(node: HTMLElement, text: string): void {
  if (hudCache.get(node) === text) return
  hudCache.set(node, text)
  node.textContent = text
}

let hudFrame = 0
function updateHud(): void {
  const left = Math.max(0, run.setup.duration - run.time)
  const secs = Math.ceil(left)
  setText(hudTimerText, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`)
  hudTimerBar.style.transform = `scaleX(${(left / run.setup.duration).toFixed(3)})`
  hudTimer.classList.toggle('low', left < 5)
  setText(hudStreak, run.streak >= 2 ? `· ×${run.streak}` : '')
  hudStreak.style.color = trailColor(run.streak, trailById(progress.trail).colors)
  setText(hudCoinValue, formatNumber(shownCoins))
  if (hudFrame++ % 6 !== 0) return
  if (daily) {
    chip.node.hidden = hint.childElementCount > 0
    chip.update(t('dailyTarget', { n: daily.target }), `${formatNumber(Math.min(run.coins, daily.target))}/${formatNumber(daily.target)}`, run.coins >= daily.target)
    return
  }
  // The first mission still open on this lake, with live progress from this run. It shares the top edge with the
  // steering hint and waits until the hint has gone.
  const summary = summarize(run)
  const open = lakeMissions(run.setup.lake.id).find((m) => !progress.missions.includes(m.id))
  if (!open || hint.childElementCount > 0) {
    chip.node.hidden = true
    return
  }
  chip.node.hidden = false
  const value = missionValue(open.id, summary)
  chip.update(missionText(open), `${Math.min(value, open.target)}/${open.target}`, value >= open.target)
}

/** Where caught treasure flies to: the coin counter, in CSS px. */
function hudCoinScreenPos(): { x: number; y: number } {
  const rect = hudCoins?.getBoundingClientRect()
  return { x: rect ? rect.left + 22 : 30, y: rect ? rect.top + rect.height / 2 : 30 }
}

function vibrate(pattern: number | number[]): void {
  if (navigator.vibrate) navigator.vibrate(pattern)
}

// ---------- Coach ----------

/** Ghost thumb distance from the skater on screen, CSS px: about where a thumb steering him would rest. */
const GHOST_THUMB_REACH = 112

/** Nudge after a while without a loop: a soft chime, a short buzz, a ring out of the target. */
function nudge(): void {
  sound.nudge()
  vibrate([16, 50, 16])
  if (coach.target) fx.ring(coach.target.centre, 14, coach.target.radius + 40, '#ffd25a', 0.9, 3, true)
}

/** What the overlay draws for the coach this frame; the ghost thumb glides rather than jumps. */
function coachView(realDt: number): OverlayCoach | null {
  const visible = mode === 'run' && coachOn && coach.show && coach.target !== null
  coachAlpha = Math.max(0, Math.min(1, coachAlpha + (visible ? realDt * 3 : -realDt * 4)))
  if (coachAlpha <= 0 || !coach.target) {
    ghostThumb = null
    return null
  }
  let thumb: { x: number; y: number } | null = null
  if (view.follows) {
    const s = run.skater
    const at = view.camera.toScreen(s.x, s.y)
    const heading = ghostHeading(run, coach.target)
    const reach = GHOST_THUMB_REACH / Math.max(0.1, at.scale)
    const aim = view.camera.toScreen(s.x + Math.cos(heading) * reach, s.y + Math.sin(heading) * reach)
    const k = ghostThumb ? 1 - Math.exp(-realDt * 9) : 1
    ghostThumb = ghostThumb ?? { x: aim.x, y: aim.y }
    ghostThumb.x += (aim.x - ghostThumb.x) * k
    ghostThumb.y += (aim.y - ghostThumb.y) * k
    thumb = ghostThumb
  }
  return { target: coach.target, thumb, nudgeAge: run.time - coach.nudgedAt, alpha: coachAlpha }
}

// ---------- Events -> juice ----------

function react(events: RunEvent[]): void {
  const playing = mode === 'run'
  for (const e of events) {
    switch (e.type) {
      case 'loop': {
        const big = e.multiplier >= 3
        fx.flash(e.polygon, 'gold', big ? 0.7 : 0.5)
        fx.ring(e.centre, 10, 90 + e.multiplier * 20, '#ffe08a', 0.55, 4)
        if (big) fx.ring(e.centre, 20, 150 + e.multiplier * 20, '#fff2c0', 0.8, 2)
        fx.burst(e.centre, 14 + e.multiplier * 6, '#fff2c0', 260, 'spark', 2.6)
        fx.addTrauma(0.18 + e.multiplier * 0.09)
        if (big && !fx.reduceMotion) fx.hitStop = 0.06
        const target = hudCoinScreenPos()
        e.items.forEach((item, i) => {
          fx.burst(item, 3, '#ffe9a8', 90, 'spark', 1.6)
          const from = view.camera.toScreen(item.x, item.y, 14)
          fx.flyers.push({ kind: item.kind, from: { x: from.x, y: from.y }, to: target, t: 0, delay: 0.08 + i * 0.03, duration: 0.55, arrived: false })
        })
        fx.popup({ x: e.centre.x, y: e.centre.y + 8 }, `+${e.gained}`, 26, '#ffffff', 0.05)
        if (e.multiplier > 1) fx.popup({ x: e.centre.x, y: e.centre.y - 24 }, `×${e.multiplier}`, 24 + e.multiplier * 6, e.multiplier >= 5 ? '#ffc93c' : e.multiplier >= 3 ? '#ffd86b' : '#fff4c2', 0, 1.1)
        sound.collect(e.items.length, e.multiplier)
        if (playing) {
          vibrate(big ? [18, 30, 24] : 12)
          if (!runLoopSeen) {
            runLoopSeen = true
            hint.replaceChildren()
          }
        }
        break
      }
      case 'emptyLoop':
        fx.flash(e.polygon, 'empty', 0.3)
        sound.emptyLoop()
        break
      case 'collapse':
        fx.flash(e.polygon, 'water', 1.1)
        fx.ring(e.centre, 6, 70, '#9fd8ff', 0.8, 2)
        fx.ring(e.centre, 6, 110, '#9fd8ff', 1.1, 1.5)
        for (const item of e.items) fx.burst(item, 4, '#bfe6ff', 40, 'bubble', 1.6)
        fx.popup(e.centre, t('iceCollapsed'), 18, '#cfe9ff', 0, 1.2)
        fx.addTrauma(0.45)
        sound.collapse()
        if (playing) vibrate([40, 40, 40])
        break
      case 'trailBreak':
        fx.shatter(e.trail, trailColor(run.streak, trailById(progress.trail).colors))
        fx.burst(e.at, 10, '#e8f6ff', 140, 'snow', 2)
        fx.addTrauma(0.22)
        sound.shatter()
        if (playing) vibrate(20)
        break
      case 'fall':
        fx.burst(e.at, 18, e.cause === 'hole' ? '#9fd8ff' : '#e8f6ff', 160, e.cause === 'hole' ? 'bubble' : 'snow', 2.4)
        fx.addTrauma(0.35)
        sound.fall()
        break
      case 'nearMiss':
        fx.burst(e.at, 6, '#bff3ff', 120, 'spark', 1.8)
        sound.nearMiss()
        break
      case 'wall':
        fx.burst(e.at, 6, '#e8f6ff', 90, 'snow', 1.6)
        break
      case 'hazardIn':
        fx.ring(e.hazard, 4, 40, '#ffffff', 0.6, 2)
        break
      case 'relicIn':
        fx.ring(e.item, 10, 120, '#ffd58a', 1.2, 2)
        fx.ring(e.item, 10, 80, '#ffd58a', 0.9, 3)
        if (playing) {
          fx.popup({ x: e.item.x, y: e.item.y - 36 }, t('relicSurfaced'), 15, '#ffe9b8', 0, 1.6)
          sound.relicIn()
        }
        break
      case 'gustWarn':
        if (playing) {
          fx.popup({ x: run.skater.x, y: run.skater.y - 40 }, t('gust'), 16, '#e6f6ff', 0, 1)
          sound.gust()
        }
        break
      case 'passOver':
        // Skating over a treasure does nothing: wobble it and draw the circle that would catch it.
        fx.ring(e.item, TURN_RADIUS * 0.5, TURN_RADIUS + 6, '#bff3ff', 0.9, 2, true)
        if (playing && progress.runsPlayed < 2 && !runLoopSeen) fx.popup({ x: e.item.x, y: e.item.y - 30 }, t('circleIt'), 15, '#dff6ff', 0, 1.1)
        sound.tick()
        break
      case 'spawn':
        break
      case 'end':
        if (playing) {
          mode = 'ending'
          endingTimer = 0.9
          releaseAll()
          platform.gameplayStop()
          sound.end()
        }
        break
    }
  }
}

// ---------- Input ----------

/** Finger steering on touch: CSS px between the fingertip and the point the skater steers to. */
const TOUCH_LIFT = 40
/** Hold-to-steer: a finger or cursor this close (CSS px) to the skater on screen changes nothing, as if lifted. */
const STEER_DEAD_ZONE = 36
/** Joystick thumb travel (CSS px) below which the stick counts as centred. */
const STICK_DEAD_ZONE = 12
/** Joystick base radius in CSS px; the knob stops at its rim. */
const STICK_RADIUS = 48

/** The point on the ice under a screen position (the camera never sees the horizon, so there always is one). */
function toWorld(x: number, y: number): Vec {
  return view.camera.toWorld(x, y) ?? { x: run.skater.x, y: run.skater.y }
}

/** The finger that steers: the newest one still down, so a second thumb takes over from the first. */
function steeringPointer(): SteerPointer | null {
  let newest: SteerPointer | null = null
  for (const p of pointers.values()) if (!newest || p.downAt > newest.downAt) newest = p
  return newest
}

function setSteer(): void {
  const scheme = progress.settings.control
  let left = keys.has('ArrowLeft') || keys.has('KeyA')
  let right = keys.has('ArrowRight') || keys.has('KeyD')
  if (scheme === 'one-button') {
    left = keys.size > 0 || pointers.size > 0
    right = false
  } else if (scheme === 'two-halves') {
    for (const p of pointers.values()) {
      if (p.startX < innerWidth / 2) left = true
      else right = true
    }
  }
  const next: SteerInput = { left, right }
  const finger = steeringPointer()
  cue = null
  if (scheme === 'follow') {
    // Default, touch and mouse alike: hold anywhere (or move the cursor after a click) and the skater heads from
    // where he is toward the finger. The camera carries him on, so he never reaches a thumb held below or beside him.
    next.coast = true
    const point = finger ?? (mouse && mouseSteers ? mouse : null)
    if (point) towardPoint(next, point)
    // A thumb is a direction (the camera keeps him clear of it); the cursor on the still desktop lake is a spot
    // he can reach and circle, so the orbit help of the first runs stays for the mouse.
    if (finger && view.follows) next.direct = true
  } else if (scheme === 'drag') {
    // Option: drag anywhere and the skater turns the way the thumb drags. Mouse: as the default.
    next.coast = true
    if (finger) {
      next.press = true
      if (Math.hypot(finger.x - finger.startX, finger.y - finger.startY) >= STICK_DEAD_ZONE) next.aim = Math.atan2(finger.y - finger.startY, finger.x - finger.startX)
    } else if (mouse && mouseSteers) towardPoint(next, mouse)
  } else if (scheme === 'joystick') {
    // "Finger" option: the skater follows the fingertip itself (a little above it), or the cursor.
    next.coast = true
    if (finger) next.target = toWorld(finger.x, finger.y - TOUCH_LIFT)
    else if (mouse && mouseSteers) next.target = toWorld(mouse.x, mouse.y)
  }
  input = next
  drawStick(scheme === 'drag' ? finger : null)
}

/**
 * Hold-to-steer toward a screen point. On the skater (within STEER_DEAD_ZONE px) he carries on as with the finger
 * lifted, on the curve he is carving; elsewhere he turns toward the point on the ice under it, with the usual
 * turn limits and orbit help.
 */
function towardPoint(next: SteerInput, point: { x: number; y: number }): void {
  next.press = true
  const s = run.skater
  const at = view.camera.toScreen(s.x, s.y)
  if (Math.hypot(point.x - at.x, point.y - at.y) < STEER_DEAD_ZONE) return
  next.target = toWorld(point.x, point.y)
  cue = next.target
}

/** Floating joystick: the base appears where the thumb landed, the knob follows the thumb up to the rim. */
function drawStick(finger: SteerPointer | null): void {
  stick.hidden = !finger
  if (!finger) return
  const dx = finger.x - finger.startX
  const dy = finger.y - finger.startY
  const k = Math.min(1, STICK_RADIUS / Math.max(1, Math.hypot(dx, dy)))
  stick.style.transform = `translate(${finger.startX}px, ${finger.startY}px)`
  stickKnob.style.transform = `translate(${dx * k}px, ${dy * k}px)`
}

function releaseAll(): void {
  pointers.clear()
  keys.clear()
  setSteer()
}

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'run') return
  e.preventDefault()
  if (e.pointerType === 'mouse' && (progress.settings.control === 'follow' || progress.settings.control === 'drag' || progress.settings.control === 'joystick')) {
    // A click hands steering to the cursor, which then steers without holding the button (as in Paper.io).
    mouse = { x: e.clientX, y: e.clientY }
    mouseSteers = true
    setSteer()
    return
  }
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, downAt: performance.now() })
  setSteer()
})
canvas.addEventListener('pointermove', (e) => {
  const finger = pointers.get(e.pointerId)
  if (finger) {
    finger.x = e.clientX
    finger.y = e.clientY
  } else if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }
  else return
  setSteer()
})
// The cursor left the lake: the skater keeps carving the curve it is on.
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'mouse') return
  mouse = null
  setSteer()
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(type, (e) => {
    if (!pointers.delete(e.pointerId)) return
    setSteer()
  })
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
// Keep the portal page from scrolling or zooming under the game.
// Panels that are taller than a small phone still scroll inside themselves.
const insidePanel = (e: Event) => e.target instanceof Element && e.target.closest('.panel') !== null
addEventListener('touchmove', (e) => insidePanel(e) || e.preventDefault(), { passive: false })
addEventListener('wheel', (e) => insidePanel(e) || e.preventDefault(), { passive: false })

const STEER_KEYS = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'Enter'])
addEventListener('keydown', (e) => {
  // Escape belongs to the browser's fullscreen (CrazyGames quality guidelines): it pauses only outside fullscreen.
  if (e.code === 'KeyP' || (e.code === 'Escape' && !document.fullscreenElement)) {
    if (mode === 'run') pause()
    return
  }
  if (mode !== 'run' || !STEER_KEYS.has(e.code)) {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && e.target === document.body) e.preventDefault()
    return
  }
  e.preventDefault()
  if (!usedKeyboard) {
    usedKeyboard = true
    if (!run.started && !platform.device()) hint.replaceChildren(currentHint(true))
  }
  keys.add(e.code)
  // The arrows take the steering back from a resting cursor until the mouse is clicked again.
  mouseSteers = false
  setSteer()
})
addEventListener('keyup', (e) => {
  keys.delete(e.code)
  setSteer()
})
addEventListener('blur', () => {
  releaseAll()
  pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause()
    sound.suspend()
  } else sound.resume()
})
// Audio may only start after a gesture (iOS needs resume() inside the gesture itself).
addEventListener('pointerdown', () => sound.unlock())
addEventListener('touchend', () => sound.unlock())
addEventListener('keydown', () => sound.unlock(), { once: true })
reducedMotion.addEventListener('change', () => applySettings(progress.settings))

addEventListener('resize', () => {
  if (mode === 'title') {
    run = createAttractRun()
    botMemory = createBotMemory()
  } else {
    const world = worldSize()
    // A phone turned mid-run: turn the lake with it instead of squeezing it into a strip.
    if (isPortrait(world.width, world.height) !== isPortrait(run.setup.width, run.setup.height)) {
      rotateWorld(run)
      pause()
    }
  }
  view = fitView(run)
})

// ---------- Loop ----------

let skatingSprayClock = 0
let enclosed = new Set<number>()
let drawnFrames = 0

/** Dev server only: main-thread milliseconds this game spends per frame (logic, lake and overlay), for tools/capture/perf.ts. */
const frameCost = { ms: 0, world: 0, overlay: 0, frames: 0 }

function frame(now: number): void {
  const began = performance.now()
  const realDt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  if ((mode === 'run' || mode === 'title') && !manualClock) adaptResolution(realDt)

  if (mode === 'run' || mode === 'title') {
    // A finger held still still steers: the skater and the camera move under it, so the aim is redone each frame.
    if (mode === 'run' && (pointers.size > 0 || mouseSteers)) setSteer()
    if (fx.hitStop <= 0) {
      const steer = mode === 'title' ? () => botInput(run, botMemory, 'two-halves') : autoplay ? () => botTraceInput(run, botMemory) : () => input
      const events = advance(run, realDt, steer)
      react(events)
      if (mode === 'run' && coachOn && updateCoach(coach, run, events)) nudge()
    }
    if (mode === 'run' && run.started && !wasStarted) {
      wasStarted = true
      onRunStarted()
    }
    sound.intensity = mode === 'run' && run.streak >= 2 ? 1 : 0
  }
  if (mode === 'ending') {
    endingTimer -= realDt
    if (endingTimer <= 0) finishRun()
  }

  // Snow spray while carving.
  const s = run.skater
  skatingSprayClock += realDt
  if (Math.abs(s.turning) > 0.2 && run.time >= s.fallenUntil && skatingSprayClock > 0.03 && (mode === 'run' || mode === 'title')) {
    skatingSprayClock = 0
    fx.spray(s, s.heading, -Math.sign(s.turning))
  }
  sound.skate(mode === 'run', Math.abs(s.turning) > 0.2)

  fx.update(realDt)
  const arrivals = fx.collectArrivals()
  if (arrivals > 0) {
    // Each arriving treasure moves the counter an equal share of what is still owed.
    const owed = run.coins - shownCoins
    shownCoins += Math.ceil((owed * arrivals) / (fx.flyers.length + arrivals))
    hudCoins?.classList.remove('bump')
    void hudCoins?.offsetWidth
    hudCoins?.classList.add('bump')
  }
  if (fx.flyers.length === 0) shownCoins = run.coins
  if (mode === 'run' || mode === 'ending' || mode === 'paused') updateHud()

  const shake = fx.shake()
  stage.style.transform = shake.x || shake.y ? `translate(${shake.x.toFixed(1)}px, ${shake.y.toFixed(1)}px) rotate(${shake.roll.toFixed(4)}rad)` : ''
  // The camera eases after the skater on touch screens; with the whole lake in view it holds still.
  // Touch: it holds the skater a little above the middle, a short ease behind him.
  const follow = followTarget(view.fit, run.skater)
  const ease = 1 - Math.exp(-realDt * CAMERA_EASE)
  view.tx += (follow.tx - view.tx) * ease
  view.tz += (follow.tz - view.tz) * ease
  view.camera = view.fit.base.withTarget(view.tz, view.tx)
  if (drawnFrames++ % 3 === 0) enclosed = enclosedBy(run, enclosed)
  const trail = mode === 'title' ? TRAILS[0].colors : trailById(progress.trail).colors
  const beforeWorld = import.meta.env.DEV ? performance.now() : 0
  world?.render(run, view.camera, fx, now / 1000, { outfit: outfitById(progress.outfit), trail, enclosed, reduceMotion: reducedMotion.matches, itemScale: view.itemScale })
  const beforeOverlay = import.meta.env.DEV ? performance.now() : 0
  drawOverlay(ctx, run, view.camera, fx, now / 1000, view.dpr, {
    guide: mode === 'title' || progress.runsPlayed > 0 || daily ? 'none' : progress.settings.control === 'follow' || progress.settings.control === 'drag' ? 'follow' : 'hold',
    target: mode === 'run' && input.target && !cue ? input.target : null,
    cue: mode === 'run' ? cue : null,
    enclosed,
    trail,
    itemScale: view.itemScale,
    coach: coachView(realDt),
  })
  if (import.meta.env.DEV) {
    const done = performance.now()
    frameCost.ms += done - began
    frameCost.world += beforeOverlay - beforeWorld
    frameCost.overlay += done - beforeOverlay
    frameCost.frames++
  }
  if (!manualClock) requestAnimationFrame(frame)
}

async function boot(): Promise<void> {
  const [, lake] = await Promise.all([platform.init(), import('../game/render3d/world.ts')])
  setLocale(platform.locale())
  world = lake.createLakeWorld(worldCanvas, manualClock)
  if (!world) {
    platform.loadingStop()
    show(noWebglScreen())
    return
  }
  const painter = world
  useOutfitPainter((outfit, px) => painter.outfitPortrait(outfit, px))
  view = fitView(run)
  sound.silence('portal', platform.forcedMute())
  platform.onForcedMuteChange((muted) => sound.silence('portal', muted))
  goTitle()
  platform.loadingStop()
  if (import.meta.env.DEV) Object.assign(window, { frostloop: { world, run: () => run, view: () => view, frameCost, coach: () => ({ on: coachOn, show: coach.show, target: coach.target, nudges: coach.nudges, thumb: ghostThumb }) } })
  if (manualClock) Object.assign(window, { captureFrame: frame })
  else requestAnimationFrame(frame)
}

void boot()
