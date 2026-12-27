export interface StorageLike {
  get(key: string): string | undefined
  set(key: string, value: string): void
}

export function fixtureWriter<T = Record<string, unknown>>(
  storage: StorageLike,
): (patch: Partial<T> | ((current: T) => T)) => void
