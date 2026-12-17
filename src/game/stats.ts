import { readJson, removeKey, writeJson } from './storage/save.ts'

const KEY = 'smycka.playtest.v1'

export interface RunRecord {
  at: string
  lake: string
  control: string
  seconds: number
  coins: number
  loops: number
  breaks: number
  collapses: number
  bestLoop: number
}

/** Local playtest instrumentation; nothing leaves the device. */
export interface PlaytestStats {
  sessions: number
  totalSessionSeconds: number
  runs: number
  totalRunSeconds: number
  firstRunAt: string | null
  /** Seconds from page load to the first closed loop, first session only. */
  firstLoopSeconds: number | null
  recentRuns: RunRecord[]
}

function empty(): PlaytestStats {
  return { sessions: 0, totalSessionSeconds: 0, runs: 0, totalRunSeconds: 0, firstRunAt: null, firstLoopSeconds: null, recentRuns: [] }
}

export class Playtest {
  stats: PlaytestStats
  sessionSeconds = 0
  sessionRuns = 0
  private lastTick = performance.now()

  constructor() {
    this.stats = { ...empty(), ...readJson<PlaytestStats>(KEY) }
    this.stats.sessions += 1
    this.flush()
    document.addEventListener('visibilitychange', () => {
      this.tick()
      this.flush()
    })
    addEventListener('pagehide', () => {
      this.tick()
      this.flush()
    })
    setInterval(() => {
      this.tick()
      this.flush()
    }, 5000)
  }

  /** Counts only time while the page is visible. */
  tick(): void {
    const now = performance.now()
    const delta = (now - this.lastTick) / 1000
    this.lastTick = now
    if (document.visibilityState !== 'visible' || delta > 30) return
    this.sessionSeconds += delta
    this.stats.totalSessionSeconds += delta
  }

  firstLoop(): void {
    if (this.stats.sessions === 1 && this.stats.firstLoopSeconds === null) {
      this.stats.firstLoopSeconds = Math.round(performance.now() / 100) / 10
      this.flush()
    }
  }

  run(record: Omit<RunRecord, 'at'>): void {
    const at = new Date().toISOString()
    this.stats.runs += 1
    this.sessionRuns += 1
    this.stats.totalRunSeconds += record.seconds
    this.stats.firstRunAt ??= at
    this.stats.recentRuns = [...this.stats.recentRuns, { at, ...record }].slice(-60)
    this.flush()
  }

  reset(): void {
    removeKey(KEY)
    this.stats = empty()
    this.sessionSeconds = 0
    this.sessionRuns = 0
  }

  private flush(): void {
    writeJson(KEY, this.stats)
  }
}
