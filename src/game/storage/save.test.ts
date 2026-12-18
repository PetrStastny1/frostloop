import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { defaultProgress } from '../logic/progress.ts'
import { BACKUP_KEY, loadProgress, saveProgress } from './save.ts'

/** In-memory stand-in for the browser's localStorage. */
function installStorage(entries: Record<string, string> = {}): Map<string, string> {
  const map = new Map(Object.entries(entries))
  const store = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true })
  return map
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'localStorage')
})

const KEY = 'smycka.progress.v1'

test('the malformed save from the review loads instead of crashing startup', () => {
  installStorage({ [KEY]: '{"version":4,"coins":{"toString":null}}' })
  assert.deepEqual(loadProgress(), defaultProgress())
})

test('a save that cannot be parsed or migrated starts fresh and is kept as a backup', () => {
  const store = installStorage({ [KEY]: '{"version":4,"coins":' })
  assert.deepEqual(loadProgress(), defaultProgress())
  assert.equal(store.get(BACKUP_KEY), '{"version":4,"coins":')

  store.set(KEY, '{"version":4,"coins":12}')
  const failing = () => {
    throw new TypeError('migration bug')
  }
  assert.deepEqual(loadProgress(failing), defaultProgress())
  assert.equal(store.get(BACKUP_KEY), '{"version":4,"coins":', 'an earlier backup is not overwritten')

  assert.equal(saveProgress(defaultProgress()), true)
  assert.equal(store.get(BACKUP_KEY), '{"version":4,"coins":', 'the next save leaves the backup alone')
})

test('a save with an unknown or newer version is backed up before the fresh start', () => {
  const future = '{"version":6,"coins":900,"lakes":["pond","fjord"]}'
  const store = installStorage({ [KEY]: future })
  assert.deepEqual(loadProgress(), defaultProgress())
  assert.equal(store.get(BACKUP_KEY), future)

  // The fresh game saves a default save; neither that save nor the next load touches the backup.
  assert.equal(saveProgress(defaultProgress()), true)
  assert.notEqual(store.get(KEY), future)
  assert.deepEqual(loadProgress(), defaultProgress())
  assert.equal(store.get(BACKUP_KEY), future, 'a default save never replaces the backup')

  // A later unreadable save does not replace the first backup either.
  store.set(KEY, '{"version":"x"}')
  assert.deepEqual(loadProgress(), defaultProgress())
  assert.equal(store.get(BACKUP_KEY), future)
})

test('a save without a version or that is not an object is backed up', () => {
  for (const text of ['{"coins":5}', 'null', '"text"', '[1,2]']) {
    const store = installStorage({ [KEY]: text })
    assert.deepEqual(loadProgress(), defaultProgress())
    assert.equal(store.get(BACKUP_KEY), text)
  }
})

test('a known version loads without writing a backup', () => {
  const store = installStorage({ [KEY]: JSON.stringify({ ...defaultProgress(), coins: 5 }) })
  assert.equal(loadProgress().coins, 5)
  assert.equal(store.has(BACKUP_KEY), false)
})

test('a valid save round-trips', () => {
  installStorage()
  const progress = { ...defaultProgress(), coins: 77 }
  assert.equal(saveProgress(progress), true)
  assert.deepEqual(loadProgress(), progress)
})

test('without storage the game starts fresh and reports that saving failed', () => {
  assert.deepEqual(loadProgress(), defaultProgress())
  assert.equal(saveProgress(defaultProgress()), false)
})
