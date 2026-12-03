export const APPEARANCE_KEY = 'careerx:appearance:v1'
const DARK_QUERY = '(prefers-color-scheme: dark)'

export function normalizePreference(value) {
  return value === 'dark' || value === 'system' ? value : 'light'
}

export function resolveTheme(preference, systemDark) {
  return preference === 'dark' || (preference === 'system' && systemDark) ? 'dark' : 'light'
}

export function getSystemAppearance() {
  return globalThis.window?.matchMedia?.(DARK_QUERY)
}

export function readPreference() {
  try {
    return normalizePreference(window.localStorage.getItem(APPEARANCE_KEY))
  } catch {
    return 'light'
  }
}

export function persistPreference(preference) {
  try {
    const storage = window.localStorage
    if (storage.getItem(APPEARANCE_KEY) !== preference) {
      storage.setItem(APPEARANCE_KEY, preference)
    }
  } catch {
    // The provider can still apply the preference for this visit.
  }
}
