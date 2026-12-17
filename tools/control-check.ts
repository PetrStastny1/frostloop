// Compares the one-button and two-halves schemes with the same autopilot on all lakes.
// Usage: node tools/control-check.ts
import { createBotMemory, botInput } from '../src/game/logic/bot.ts'
import { LAKES } from '../src/game/logic/config.ts'
import { createRun, step, type RunEvent } from '../src/game/logic/run.ts'

const schemes = ['one-button', 'two-halves'] as const
for (const lake of LAKES) {
  for (const scheme of schemes) {
    let coins = 0
    let loops = 0
    let breaks = 0
    let collapses = 0
    let bestLoop = 0
    let firstLoop = 0
    const runs = 40
    for (let seed = 1; seed <= runs; seed++) {
      const state = createRun({ lake, width: 600, height: 960, duration: 45, trailLength: 520, speed: 170, seed })
      const memory = createBotMemory()
      const events: RunEvent[] = []
      let first = -1
      while (!state.ended) {
        step(state, botInput(state, memory, scheme), events)
        if (first < 0 && state.loops > 0) first = state.time
      }
      coins += state.coins
      loops += state.loops
      breaks += state.breaks
      collapses += events.filter((e) => e.type === 'collapse').length
      bestLoop = Math.max(bestLoop, state.bestLoop)
      firstLoop += first < 0 ? 45 : first
    }
    const avg = (n: number) => (n / runs).toFixed(1)
    process.stdout.write(
      `${lake.id.padEnd(9)} ${scheme.padEnd(11)} coins ${avg(coins).padStart(6)}  loops ${avg(loops).padStart(5)}  breaks ${avg(breaks).padStart(4)}  collapses ${avg(collapses).padStart(4)}  firstLoop ${avg(firstLoop).padStart(5)}s  bestLoop ${bestLoop}\n`,
    )
  }
}
