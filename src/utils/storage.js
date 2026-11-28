// localStorage can be unavailable (private mode, blocked site data) or hold
// corrupted JSON. These helpers never throw, so the store always renders.

export function readStored(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable — keep working in memory only.
  }
}
