import { migrate, defaultProgress, type Progress } from '../logic/progress.ts'

const KEY = 'smycka.progress.v1'

/** localStorage can throw in private mode, sandboxed iframes or when full; the game then runs without saving. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function readJson<T>(key: string): T | null {
  try {
    const raw = storage()?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    // Unreadable or corrupt entry: start fresh rather than refuse to load the game.
    return null
  }
}

export function writeJson(key: string, value: unknown): boolean {
  const store = storage()
  if (!store) return false
  try {
    store.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeKey(key: string): void {
  try {
    storage()?.removeItem(key)
  } catch {
    // Nothing stored, nothing to remove.
  }
}

export function loadProgress(): Progress {
  const raw = readJson<unknown>(KEY)
  return raw === null ? defaultProgress() : migrate(raw)
}

/** Returns false when the browser refused to store the save (the run still counts in this session). */
export function saveProgress(progress: Progress): boolean {
  return writeJson(KEY, progress)
}
