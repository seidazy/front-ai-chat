export const STORAGE_KEYS = {
  conversations: 'lumen:conversations:v1',
  settings: 'lumen:settings:v1',
  seeded: 'lumen:seeded:v1',
  integrations: 'lumen:integrations:v1',
} as const;

export class PersistenceError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'PersistenceError';
  }
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    throw new PersistenceError('Could not read saved data.', { cause: error });
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    const quota =
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.code === 22);
    throw new PersistenceError(
      quota
        ? 'Storage is full, so this conversation could not be saved.'
        : 'Could not save data locally.',
      { cause: error },
    );
  }
}

export function removeKey(key: string) {
  localStorage.removeItem(key);
}
