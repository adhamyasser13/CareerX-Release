import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import styles from './LanguageToggle.module.css'

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  const { t } = useMessages('shell')
  const next = language === 'en' ? 'ar' : 'en'

  return (
    <button type="button" className={styles.toggle} aria-label={t(`languageTo.${next}`)} onClick={() => setLanguage(next)}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </svg>
      <span lang="en" dir="ltr">{language.toUpperCase()}</span>
    </button>
  )
}
