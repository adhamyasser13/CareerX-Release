import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { i18n, reportMissingMessage } from '../i18n/instance.js'
import { languageDirection, normalizeLanguage, persistLanguage, readLanguage, subscribeLanguage } from '../i18n/preference.js'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [language, setActiveLanguage] = useState(readLanguage)
  const direction = languageDirection(language)

  const setLanguage = useCallback((value) => {
    const next = normalizeLanguage(value)
    setActiveLanguage(next)
    persistLanguage(next)
  }, [])

  useLayoutEffect(() => subscribeLanguage(setActiveLanguage), [])

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = direction
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content', i18n.getFixedT(language, 'shell')('description'),
    )
  }, [language, direction])

  const value = useMemo(() => ({ language, direction, setLanguage }), [language, direction, setLanguage])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}

export function useMessages(namespace) {
  const { language } = useLanguage()
  const { t, ready } = useTranslation(namespace, {
    i18n,
    lng: language,
    bindI18nStore: 'added',
  })
  return {
    ready: ready && i18n.hasResourceBundle(language, namespace),
    t(key, options) {
      if (!i18n.exists(key, { ...options, lng: language, ns: namespace, fallbackLng: false })) {
        reportMissingMessage(language, namespace, key)
      }
      return t(key, options)
    },
  }
}
