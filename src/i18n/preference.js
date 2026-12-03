export const LANGUAGE_KEY = 'careerx:language:v1'
export const supportedLanguages = ['en', 'ar']

export const normalizeLanguage = (value) => value === 'ar' ? 'ar' : 'en'
export const languageDirection = (language) => language === 'ar' ? 'rtl' : 'ltr'

export function readLanguage() {
  try {
    return normalizeLanguage(window.localStorage.getItem(LANGUAGE_KEY))
  } catch {
    return 'en'
  }
}

export function persistLanguage(language) {
  try {
    const storage = window.localStorage
    if (storage.getItem(LANGUAGE_KEY) !== language) storage.setItem(LANGUAGE_KEY, language)
  } catch {
    // The active language remains usable when storage is blocked.
  }
}

export function subscribeLanguage(listener) {
  function sync(event) {
    if (event.key !== LANGUAGE_KEY && event.key !== null) return
    try {
      if (event.storageArea !== window.localStorage) return
    } catch {
      return
    }
    listener(readLanguage())
  }
  window.addEventListener('storage', sync)
  return () => window.removeEventListener('storage', sync)
}
