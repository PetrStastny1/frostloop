import { defaultProgress, type Progress } from '../logic/progress.ts'

const KEY = 'smycka.progress.v1'

/** localStorage can throw in private mode or sandboxed iframes; the game then runs without saving. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadProgress(): Progress {
  const raw = storage()?.getItem(KEY)
  if (!raw) return defaultProgress()
  const parsed = JSON.parse(raw) as Partial<Progress>
  if (parsed.version !== 1) return defaultProgress()
  const base = defaultProgress()
  return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings } } as Progress
}

export function saveProgress(progress: Progress): void {
  storage()?.setItem(KEY, JSON.stringify(progress))
}

export function readJson<T>(key: string): T | null {
  const raw = storage()?.getItem(key)
  return raw ? (JSON.parse(raw) as T) : null
}

export function writeJson(key: string, value: unknown): void {
  storage()?.setItem(key, JSON.stringify(value))
}

export function removeKey(key: string): void {
  storage()?.removeItem(key)
}
