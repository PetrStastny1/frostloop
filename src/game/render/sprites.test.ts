import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { roundedRect, stamp } from './sprites.ts'

/** A 2D context that records its calls; `withRoundRect` false is a browser before Safari 16. */
function recordingContext(withRoundRect: boolean): { ctx: CanvasRenderingContext2D; calls: string[] } {
  const calls: string[] = []
  const gradient = { addColorStop: () => {} }
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get(target, name) {
      if (name in target) return target[name]
      if (name === 'roundRect' && !withRoundRect) return undefined
      return (...args: unknown[]) => {
        calls.push(String(name))
        return String(name).startsWith('create') ? gradient : args.length
      }
    },
    set(target, name, value) {
      target[name] = value
      return true
    },
  })
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls }
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'document')
})

test('rounded rectangles use roundRect where it exists', () => {
  const { ctx, calls } = recordingContext(true)
  roundedRect(ctx, 0, 0, 10, 10, 3)
  assert.deepEqual(calls, ['roundRect'])
})

test('rounded rectangles fall back to arcs without roundRect (Safari before 16)', () => {
  const { ctx, calls } = recordingContext(false)
  roundedRect(ctx, 0, 0, 10, 10, 3)
  assert.deepEqual(calls, ['moveTo', 'arcTo', 'arcTo', 'arcTo', 'arcTo', 'closePath'])
})

test('a relic sprite paints on a canvas without roundRect', () => {
  const { ctx: sprite, calls } = recordingContext(false)
  const canvas = { width: 0, height: 0, getContext: () => sprite }
  Object.defineProperty(globalThis, 'document', { value: { createElement: () => canvas }, configurable: true })
  const { ctx: screen } = recordingContext(true)
  assert.doesNotThrow(() => stamp(screen, 'relic', 0, 0, 10, 1.5))
  assert.ok(calls.includes('arcTo'))
})
