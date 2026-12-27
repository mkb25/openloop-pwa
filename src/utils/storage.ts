import { AppState } from '../types';
import { createSeedState } from '../data/seed';

const STORAGE_KEY = 'openloop.v1.state';

/**
 * Storage adapter seam:
 * - v1: browser localStorage (zero backend, synchronous, device-local).
 * - v2: swap internals for IndexedDB, JSON export/import, or cloud sync repository.
 */
export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.groceryWindows) ||
      !Array.isArray(parsed.groceryItems) ||
      !Array.isArray(parsed.openLoops)
    ) {
      return createSeedState();
    }
    return parsed as AppState;
  } catch {
    return createSeedState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing restriction; keep running in memory.
  }
}

export function resetState(): AppState {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}
