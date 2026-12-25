const KEY_PREFIX = 'leaf-ledger:'

/** A stand-in with the same three methods as localStorage, kept in memory only. */
export function createMemoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  }
}

/**
 * localStorage when the browser allows it, otherwise memory. Private-browsing modes and
 * blocked site data can make localStorage throw, and the shop should still work for the visit.
 */
export function browserStorage() {
  try {
    const probe = `${KEY_PREFIX}probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    return createMemoryStorage()
  }
}

/** Reads and writes JSON under namespaced keys, treating unreadable entries as missing. */
export function createJsonStore(storage) {
  return {
    read(key, fallback) {
      try {
        const raw = storage.getItem(KEY_PREFIX + key)
        return raw === null ? fallback : JSON.parse(raw)
      } catch {
        return fallback
      }
    },
    write(key, value) {
      try {
        storage.setItem(KEY_PREFIX + key, JSON.stringify(value))
      } catch {
        // Storage is full or blocked. The value stays in React state for this visit.
      }
    },
    remove(key) {
      try {
        storage.removeItem(KEY_PREFIX + key)
      } catch {
        // Nothing was stored, so there is nothing to remove.
      }
    },
  }
}
