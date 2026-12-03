import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatPercent } from '../../i18n/format.js'
import styles from './ProgressBar.module.css'

export function ProgressBar({ value = 0, label, className = '' }) {
  const { language } = useLanguage()
  const { t } = useMessages('common')
  const clamped = Math.max(0, Math.min(100, value))

  return (
    <div className={`${styles.wrap} ${className}`.trim()}>
      {label ? (
        <div className={styles.meta}>
          <span>{label}</span>
          <span className={styles.value}>{formatPercent(language, clamped)}</span>
        </div>
      ) : null}
      <div
        className={styles.track}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? t('progress')}
      >
        <div className={styles.fill} style={{ inlineSize: `${clamped}%` }} />
      </div>
    </div>
  )
}
