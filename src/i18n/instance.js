import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import enShell from './ui/en/shell.json'
import arShell from './ui/ar/shell.json'
import enCommon from './ui/en/common.json'
import arCommon from './ui/ar/common.json'
import enSettings from './ui/en/settings.json'
import arSettings from './ui/ar/settings.json'
import { supportedLanguages } from './preference.js'

export const i18n = createInstance()
i18n.use(initReactI18next)
void i18n.init({
  lng: 'en',
  supportedLngs: supportedLanguages,
  fallbackLng: 'en',
  ns: ['shell', 'common', 'settings'],
  defaultNS: 'common',
  resources: {
    en: { shell: enShell, common: enCommon, settings: enSettings },
    ar: { shell: arShell, common: arCommon, settings: arSettings },
  },
  initAsync: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false }, // React escapes text and attribute values.
  react: { useSuspense: false },
})

export function reportMissingMessage(language, namespace, key) {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('careerx:missing-translation', { detail: { language, namespace, key } }))
  }
  if (import.meta.env.DEV) console.warn('Missing CareerX message', { language, namespace, key })
}
