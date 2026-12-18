import { isKnownSave, migrate, defaultProgress, type Progress } from '../logic/progress.ts'

const KEY = 'smycka.progress.v1'
/**
 * The first save this build could not read (unparseable, failed migration, or an unknown or newer version), kept
 * before the next save replaces it. Only a save the player actually had is written here, never a default save,
 * and an existing backup is never overwritten.
 */
export const BACKUP_KEY = 'smycka.progress.backup'

/** localStorage can throw in private mode, sandboxed iframes or when full; the game then runs without saving. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function writeText(key: string, text: string): boolean {
  const store = storage()
  if (!store) return false
  try {
    store.setItem(key, text)
    return true
  } catch {
    return false
  }
}

export function writeJson(key: string, value: unknown): boolean {
  return writeText(key, JSON.stringify(value))
}

export function removeKey(key: string): void {
  try {
    storage()?.removeItem(key)
  } catch {
    // Nothing stored, nothing to remove.
  }
}

function readText(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

/** Keeps the original text of an unreadable save, unless an earlier backup is already there. */
function backUp(text: string): void {
  if (readText(BACKUP_KEY) === null) writeText(BACKUP_KEY, text)
}

/**
 * Never stops startup: a save that cannot be parsed or migrated, or whose version this build does not know
 * (for example one written by a newer build), starts a fresh game and the original text is kept under
 * BACKUP_KEY. `upgrade` is the migration; tests pass a failing one to exercise the guard.
 */
export function loadProgress(upgrade: (raw: unknown) => Progress = migrate): Progress {
  const text = readText(KEY)
  if (!text) return defaultProgress()
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    backUp(text)
    return defaultProgress()
  }
  if (!isKnownSave(raw)) {
    backUp(text)
    return defaultProgress()
  }
  try {
    return upgrade(raw)
  } catch {
    backUp(text)
    return defaultProgress()
  }
}

/** Returns false when the browser refused to store the save (the run still counts in this session). */
export function saveProgress(progress: Progress): boolean {
  return writeJson(KEY, progress)
}
