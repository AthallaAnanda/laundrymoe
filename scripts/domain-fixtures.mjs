/** Test-only persisted-state setup, delivered through the existing storage boundary. */
export function fixtureWriter(storage) {
  const listeners = []
  const original = globalThis.window?.addEventListener?.bind(globalThis.window)
  globalThis.window ??= {}
  globalThis.window.addEventListener = (name, listener) => {
    if (name === 'storage') listeners.push(listener)
    original?.(name, listener)
  }
  return patch => {
    const key = 'lm-prototype-v2'
    const current = JSON.parse(storage.get(key))
    const next = typeof patch === 'function' ? patch(current) : {...current,...patch}
    const newValue = JSON.stringify(next)
    storage.set(key,newValue)
    listeners.forEach(listener => listener({key,newValue}))
  }
}
