import { useMessages } from '../../context/LanguageContext.jsx'
import styles from './StatusBadge.module.css'

const statuses = new Set(['completed', 'in-progress', 'locked', 'available'])

export function StatusBadge({ status = 'available', className = '' }) {
  const { t } = useMessages('common')
  return (
    <span className={`${styles.badge} ${styles[status] ?? ''} ${className}`.trim()}>
      {statuses.has(status) ? t(status) : status}
    </span>
  )
}
