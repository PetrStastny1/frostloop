import '../styles/main.css'
import { Sound } from '../game/feedback/audio.ts'
import { botInput, createBotMemory, type BotMemory } from '../game/logic/bot.ts'
import { MISSIONS, TURN_RADIUS, WORLD_LONG_MAX, WORLD_SHORT, lakeById, type LakeId, type MissionId, type UpgradeId } from '../game/logic/config.ts'
import { applyRun, buyUpgrade, defaultProgress, missionValue, runSetupFor, summarize, type Progress, type Settings } from '../game/logic/progress.ts'
import { advance, createRun, rotateWorld, type RunEvent, type RunState, type SteerInput } from '../game/logic/run.ts'
import { Fx } from '../game/render/fx.ts'
import { Scene, trailColor, type View } from '../game/render/scene.ts'
import { Playtest } from '../game/stats.ts'
import { loadProgress, saveProgress } from '../game/storage/save.ts'
import { t } from '../i18n/strings.ts'
import { ICONS } from '../ui/icons.ts'
import { holdHint, lakesScreen, pauseScreen, resultsScreen, settingsScreen, shopScreen, titleScreen } from '../ui/screens.ts'

type Mode = 'title' | 'run' | 'paused' | 'ending' | 'results'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ctx = canvas.getContext('2d')!
const hud = document.querySelector<HTMLElement>('#hud')!
const hint = document.querySelector<HTMLElement>('#hint')!
const screen = document.querySelector<HTMLElement>('#screen')!
const debugPanel = document.querySelector<HTMLElement>('#debug')!
const debug = new URLSearchParams(location.search).has('debug')

let progress: Progress = loadProgress()
const sound = new Sound()
const fx = new Fx()
const scene = new Scene()
const playtest = new Playtest()

let mode: Mode = 'title'
let run: RunState = createAttractRun()
let botMemory: BotMemory = createBotMemory()
let view: View = fitView(run)
let endingTimer = 0
let collapses = 0
/** Page-wide: the playtest records time to the very first loop once. */
let firstLoopRecorded = false
/** Per run: the first loop of this run clears the steering hint. */
let runLoopSeen = false
let keepHintUntilLoop = false
let wasStarted = false
let lastFrame = performance.now()
let fps = 60
const input: SteerInput = { left: false, right: false }
const pointers = new Map<number, 'left' | 'right'>()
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

function fitView(state: RunState): View {
  const dpr = Math.min(2, devicePixelRatio || 1)
  const top = hudTopInset()
  const availW = innerWidth - 20
  const availH = innerHeight - top - 10
  const scale = Math.min(availW / state.setup.width, availH / state.setup.height)
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
  return {
    scale,
    dpr,
    width: innerWidth,
    height: innerHeight,
    offsetX: (innerWidth - state.setup.width * scale) / 2,
    offsetY: top + (availH - state.setup.height * scale) / 2,
    // On small screens treasures and the skater are drawn larger, so a coin is not a 16 px dot.
    itemScale: scale < 0.9 ? 1.3 : 1,
  }
}

function createAttractRun(): RunState {
  const { width, height } = worldSize()
  const setup = runSetupFor({ ...progress, runsPlayed: 1 }, width, height, 1 + Math.floor(Math.random() * 1e6))
  const attract = createRun({ ...setup, duration: 1e9 })
  attract.started = true
  return attract
}

function applySettings(settings: Settings): void {
  sound.enabled = settings.sound
  sound.music = settings.music
  fx.shakeStrength = settings.shake
  fx.reduceFlash = settings.reduceFlash
}

function persist(next: Progress): void {
  progress = next
  saveProgress(progress)
}

// ---------- Screens ----------

function show(node: HTMLElement | null): void {
  screen.replaceChildren(...(node ? [node] : []))
}

function goTitle(): void {
  mode = 'title'
  hud.hidden = true
  hint.hidden = true
  run = createAttractRun()
  botMemory = createBotMemory()
  view = fitView(run)
  fx.flyers = []
  scene.guide = false
  show(
    titleScreen(progress, {
      play: startRun,
      shop: () => openShop(goTitle),
      lakes: openLakes,
      settings: () => openSettings(goTitle),
      toggleMusic: () => {
        sound.unlock()
        const settings = { ...progress.settings, music: !progress.settings.music }
        persist({ ...progress, settings })
        applySettings(settings)
        goTitle()
      },
    }),
  )
}

function openShop(back: () => void): void {
  show(
    shopScreen(
      progress,
      (id: UpgradeId) => {
        const next = buyUpgrade(progress, id)
        if (!next) return
        persist(next)
        sound.buy()
        openShop(back)
      },
      back,
    ),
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

function startRun(): void {
  sound.unlock()
  const { width, height } = worldSize()
  run = createRun(runSetupFor(progress, width, height, Math.floor(Math.random() * 2 ** 31)))
  view = fitView(run)
  fx.flyers = []
  fx.particles = []
  collapses = 0
  scene.guide = progress.runsPlayed === 0
  runLoopSeen = false
  wasStarted = false
  keepHintUntilLoop = progress.runsPlayed < 2
  mode = 'run'
  show(null)
  buildHud()
  // The skater waits for the first input, so the hint shows at every start.
  hint.hidden = false
  hint.replaceChildren(holdHint(progress.settings.control))
}

/** Later runs drop the hint shortly after the first input; the first two keep it until a loop closes. */
function onRunStarted(): void {
  if (keepHintUntilLoop) return
  const current = run
  setTimeout(() => {
    if (run === current && mode === 'run') hint.replaceChildren()
  }, 1200)
}

function pause(): void {
  if (mode !== 'run') return
  mode = 'paused'
  releaseAll()
  show(
    pauseScreen(
      () => {
        show(null)
        mode = 'run'
        lastFrame = performance.now()
      },
      () => {
        show(null)
        finishRun()
      },
    ),
  )
}

function finishRun(): void {
  const summary = summarize(run)
  const outcome = applyRun(progress, summary)
  playtest.run({
    lake: summary.lake,
    control: progress.settings.control,
    seconds: Math.round(run.time),
    coins: summary.coins,
    loops: summary.loops,
    breaks: summary.breaks,
    collapses,
    bestLoop: summary.bestLoop,
  })
  persist(outcome.progress)
  mode = 'results'
  hud.hidden = true
  hint.hidden = true
  const values = Object.fromEntries(MISSIONS.map((m) => [m.id, missionValue(m.id, summary)])) as Record<MissionId, number>
  show(resultsScreen(summary, outcome, values, { again: startRun, shop: () => openShop(goTitle), home: goTitle }))
}

// ---------- HUD ----------

let hudCoins: HTMLElement
let hudCoinValue: HTMLElement
let hudTimer: HTMLElement
let hudTimerText: HTMLElement
let hudTimerBar: HTMLElement
let hudStreak: HTMLElement
let shownCoins = 0

function buildHud(): void {
  hud.hidden = false
  shownCoins = 0
  hudCoinValue = document.createElement('span')
  hudCoinValue.textContent = '0'
  hudCoins = document.createElement('div')
  hudCoins.className = 'pill'
  hudCoins.id = 'hud-coins'
  hudCoins.dataset.testid = 'hud-coins'
  const dot = document.createElement('span')
  dot.className = 'coin-dot'
  hudCoins.append(dot, hudCoinValue)
  hudTimer = document.createElement('div')
  hudTimer.className = 'pill timer'
  hudTimerText = document.createElement('span')
  hudTimerBar = document.createElement('span')
  hudTimerBar.className = 'timer-bar'
  hudStreak = document.createElement('span')
  hudStreak.className = 'streak'
  hudTimer.append(hudTimerText, hudStreak, hudTimerBar)
  const pauseButton = document.createElement('button')
  pauseButton.className = 'pill hud-button icon'
  pauseButton.setAttribute('aria-label', t('paused'))
  pauseButton.innerHTML = ICONS.pause
  pauseButton.addEventListener('pointerdown', (e) => e.stopPropagation())
  pauseButton.addEventListener('click', pause)
  hud.replaceChildren(hudCoins, hudTimer, pauseButton)
}

function updateHud(): void {
  const left = Math.max(0, run.setup.duration - run.time)
  hudTimerText.textContent = `${Math.ceil(left)}s`
  hudTimerBar.style.width = `${(left / run.setup.duration) * 100}%`
  hudTimer.classList.toggle('low', left < 5)
  hudStreak.textContent = run.streak >= 2 ? `· ×${run.streak}` : ''
  hudStreak.style.color = trailColor(run.streak)
  hudCoinValue.textContent = String(shownCoins)
}

function hudCoinWorldPos(): { x: number; y: number } {
  const rect = hudCoins?.getBoundingClientRect()
  const sx = rect ? rect.left + 22 : 30
  const sy = rect ? rect.top + rect.height / 2 : 30
  return { x: (sx - view.offsetX) / view.scale, y: (sy - view.offsetY) / view.scale }
}

// ---------- Events -> juice ----------

function react(events: RunEvent[]): void {
  for (const e of events) {
    switch (e.type) {
      case 'loop': {
        const big = e.multiplier >= 3
        fx.flash(e.polygon, 'gold', big ? 0.6 : 0.45)
        fx.ring(e.centre, 10, 90 + e.multiplier * 20, '#ffe08a', 0.5, 4)
        fx.burst(e.centre, 14 + e.multiplier * 5, '#fff2c0', 260, 'spark', 2.6)
        fx.addTrauma(0.18 + e.multiplier * 0.09)
        if (big) fx.hitStop = 0.06
        const target = hudCoinWorldPos()
        e.items.forEach((item, i) => {
          fx.burst(item, 3, '#ffe9a8', 90, 'spark', 1.6)
          fx.flyers.push({ kind: item.kind, from: { x: item.x, y: item.y }, to: target, t: 0, delay: 0.08 + i * 0.03, duration: 0.55, arrived: false })
        })
        fx.popup({ x: e.centre.x, y: e.centre.y + 6 }, `+${e.gained}`, 26, '#fff6d6', 0.05)
        if (e.multiplier > 1) fx.popup({ x: e.centre.x, y: e.centre.y - 26 }, `×${e.multiplier}`, 20 + e.multiplier * 6, e.multiplier >= 5 ? '#ffd86b' : e.multiplier >= 3 ? '#ffe9a8' : '#bff3ff', 0, 1.1)
        sound.collect(e.items.length, e.multiplier)
        if (navigator.vibrate) navigator.vibrate(big ? [18, 30, 24] : 12)
        if (mode === 'run' && !runLoopSeen) {
          runLoopSeen = true
          hint.replaceChildren()
          if (!firstLoopRecorded) {
            firstLoopRecorded = true
            playtest.firstLoop()
          }
        }
        break
      }
      case 'emptyLoop':
        fx.flash(e.polygon, 'empty', 0.3)
        sound.emptyLoop()
        break
      case 'collapse':
        collapses += 1
        fx.flash(e.polygon, 'water', 1.1)
        fx.ring(e.centre, 6, 70, '#9fd8ff', 0.8, 2)
        fx.ring(e.centre, 6, 110, '#9fd8ff', 1.1, 1.5)
        for (const item of e.items) fx.burst(item, 4, '#bfe6ff', 40, 'bubble', 1.6)
        fx.popup(e.centre, t('iceCollapsed'), 18, '#cfe9ff', 0, 1.2)
        fx.addTrauma(0.45)
        sound.collapse()
        if (navigator.vibrate) navigator.vibrate([40, 40, 40])
        break
      case 'trailBreak':
        fx.shatter(e.trail, trailColor(run.streak))
        fx.burst(e.at, 10, '#e8f6ff', 140, 'snow', 2)
        fx.addTrauma(0.22)
        sound.shatter()
        if (navigator.vibrate) navigator.vibrate(20)
        break
      case 'fall':
        fx.burst(e.at, 18, '#e8f6ff', 160, 'snow', 2.4)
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
      case 'passOver':
        // Skating over a treasure does nothing: wobble it and draw the circle that would catch it.
        fx.ring(e.item, TURN_RADIUS * 0.5, TURN_RADIUS + 6, '#bff3ff', 0.9, 2, true)
        if (mode === 'run' && progress.runsPlayed < 2 && !runLoopSeen) fx.popup({ x: e.item.x, y: e.item.y - 30 }, t('circleIt'), 15, '#dff6ff', 0, 1.1)
        sound.tick()
        break
      case 'spawn':
        break
      case 'end':
        if (mode === 'run') {
          mode = 'ending'
          endingTimer = 0.9
          releaseAll()
          sound.end()
        }
        break
    }
  }
}

// ---------- Input ----------

function setSteer(): void {
  const scheme = progress.settings.control
  let left = false
  let right = false
  for (const side of pointers.values()) {
    if (scheme === 'one-button' || side === 'left') left = true
    else right = true
  }
  if (scheme === 'one-button') {
    if (keys.size > 0) left = true
  } else {
    if (keys.has('ArrowLeft') || keys.has('KeyA')) left = true
    if (keys.has('ArrowRight') || keys.has('KeyD')) right = true
  }
  input.left = left
  input.right = right
}

function releaseAll(): void {
  pointers.clear()
  keys.clear()
  setSteer()
}

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'run') return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e.clientX < innerWidth / 2 ? 'left' : 'right')
  setSteer()
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(type, (e) => {
    pointers.delete(e.pointerId)
    setSteer()
  })
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault())

const STEER_KEYS = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'Enter'])
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (mode === 'run') pause()
    return
  }
  if (mode !== 'run' || !STEER_KEYS.has(e.code)) return
  e.preventDefault()
  keys.add(e.code)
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
// Audio may only start after a gesture; the first tap anywhere starts the music.
addEventListener('pointerdown', () => sound.unlock(), { once: true })
addEventListener('keydown', () => sound.unlock(), { once: true })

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

function frame(now: number): void {
  const realDt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  fps = fps * 0.95 + (1 / Math.max(realDt, 0.001)) * 0.05
  playtest.tick()

  if (mode === 'run' || mode === 'title') {
    if (fx.hitStop <= 0) {
      const steer = mode === 'title' ? () => botInput(run, botMemory, 'one-button') : () => input
      react(advance(run, realDt, steer))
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
  if (s.turning !== 0 && run.time >= s.fallenUntil && skatingSprayClock > 0.03 && (mode === 'run' || mode === 'title')) {
    skatingSprayClock = 0
    fx.spray(s, s.heading, -s.turning)
  }
  if (mode === 'run') sound.skate(true, s.turning !== 0)
  else sound.skate(false, false)

  fx.update(realDt)
  const arrivals = fx.collectArrivals().length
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

  scene.draw(ctx, run, view, fx, now / 1000)
  if (debug) drawDebug()
  requestAnimationFrame(frame)
}

let debugClock = 0
function drawDebug(): void {
  debugClock += 1
  if (debugClock % 15 !== 0) return
  const s = playtest.stats
  const avgRun = s.runs ? Math.round(s.totalRunSeconds / s.runs) : 0
  const last = s.recentRuns[s.recentRuns.length - 1]
  const minutes = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
  debugPanel.hidden = false
  debugPanel.innerHTML = [
    `<b>Playtest</b> · ${progress.settings.control}`,
    `session #${s.sessions} · ${minutes(playtest.sessionSeconds)} · runs ${playtest.sessionRuns}`,
    `all sessions ${minutes(s.totalSessionSeconds)} · runs ${s.runs} (avg ${avgRun}s)`,
    `first loop ${s.firstLoopSeconds ?? '–'}s after load`,
    last ? `last run: ${last.coins}c, ${last.loops} loops, ${last.breaks} breaks, ${last.collapses} cracks, best ${last.bestLoop}` : 'no runs yet',
    `lake ${lakeById(progress.lake).id} · coins ${progress.coins} · fps ${Math.round(fps)}`,
    // Buttons only between runs, so the panel never swallows a steering tap.
    mode === 'run' ? '' : '<button data-act="copy">Copy JSON</button><button data-act="coins">+200 coins</button><button data-act="reset">Reset all</button>',
  ].join('<br>')
}

debugPanel.addEventListener('click', (e) => {
  const act = (e.target as HTMLElement).dataset.act
  if (act === 'copy') void navigator.clipboard?.writeText(JSON.stringify({ stats: playtest.stats, progress }, null, 2))
  if (act === 'coins') {
    persist({ ...progress, coins: progress.coins + 200 })
    if (mode === 'title') goTitle()
  }
  if (act === 'reset') {
    playtest.reset()
    persist(defaultProgress())
    applySettings(progress.settings)
    goTitle()
  }
})

goTitle()
requestAnimationFrame(frame)
