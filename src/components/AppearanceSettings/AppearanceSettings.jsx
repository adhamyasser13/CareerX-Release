import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import styles from './AppearanceSettings.module.css'

const options = ['light', 'dark', 'system']

export function AppearanceSettings() {
  const { hash, key } = useLocation()
  const heading = useRef(null)
  const { language, setLanguage } = useLanguage()
  const { t } = useMessages('settings')
  const { preference, resolvedTheme, setPreference } = useTheme()

  useLayoutEffect(() => {
    if (hash !== '#profile-settings') return

    const target = heading.current
    const scrollToHeading = () => target.scrollIntoView({ behavior: 'instant', block: 'start' })
    target.focus({ preventScroll: true })
    scrollToHeading()

    // Dashboard progress can expand above the heading after a direct fragment load.
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (document.activeElement === target) scrollToHeading()
    })
    observer.observe(target.closest('main'))
    return () => observer.disconnect()
  }, [hash, key])

  return (
    <section id="profile-settings" aria-labelledby="profile-settings-heading" className={styles.section}>
      <h2 id="profile-settings-heading" ref={heading} tabIndex={-1} className={styles.heading}>
        {t('profile')}
      </h2>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('appearance')}</legend>
        <div className={styles.options}>
          {options.map((value) => (
            <label className={styles.option} key={value}>
              <input
                type="radio"
                name="careerx-appearance"
                value={value}
                checked={preference === value}
                onChange={() => setPreference(value)}
              />
              {t(value)}
            </label>
          ))}
        </div>
        {preference === 'system' && (
          <p className={styles.system}>{t(resolvedTheme === 'dark' ? 'systemDark' : 'systemLight')}</p>
        )}
      </fieldset>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{t('language')}</legend>
        <div className={styles.options}>
          {[['en', 'English'], ['ar', 'العربية']].map(([value, label]) => (
            <label className={styles.option} key={value}>
              <input
                type="radio"
                name="careerx-language"
                value={value}
                checked={language === value}
                onChange={() => setLanguage(value)}
              />
              <span lang={value} dir={value === 'ar' ? 'rtl' : 'ltr'}>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}
