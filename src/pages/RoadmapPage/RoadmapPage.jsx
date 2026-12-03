import { stagePath } from '../../lib/trackRoutes.js'
import { specializationAction } from '../../lib/specializationAction.js'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button/Button.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StatusBadge } from '../../components/StatusBadge/StatusBadge.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatDuration, isolateText } from '../../i18n/format.js'
import { nextOpenStage, sortedStages, stageStatus, trackPercent } from '../../lib/progress.js'
import styles from './RoadmapPage.module.css'

export function RoadmapPage({ track, specialization }) {
  const { t } = useMessages('learning')
  const { t: common } = useMessages('common')
  const { language } = useLanguage()
  const { state } = useProgress()
  const stages = sortedStages(track)
  const percent = trackPercent(track, state.progress)
  const continueStage = nextOpenStage(track, state.progress)
  const action = specialization ? specializationAction(track, state.progress) : null

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>{track.level === 'beginner' ? common('trackLevelBeginner') : track.level} · {common('stageCount', { count: stages.length })}</p>
        <h1 className={styles.title} lang="en" dir="auto">{track.title}</h1>
        {track.description !== track.title && <p className={styles.lead} lang="en" dir="auto">{track.description}</p>}
        {specialization && (
          <>
            <p className={styles.lead}><strong>{t('before')}</strong> <bdi lang="en" dir="auto">{track.prerequisites}</bdi></p>
            <p className={styles.lead}><strong>{t('coverage')}</strong> <bdi lang="en" dir="auto">{track.coverageNotes}</bdi></p>
          </>
        )}
        <ProgressBar value={percent} label={t('progress')} />
        {action ? <Button to={action.to}>{t(({ 'Start learning': 'start', 'Review Roadmap': 'review', 'Resume quiz': 'resume', 'Continue learning': 'continue' })[action.label])}</Button> : (
          <Button to={stagePath(track.id, continueStage.id)}>{t('continueTitle', { title: isolateText(continueStage.title) })}</Button>
        )}
      </header>

      <ol className={styles.list}>
        {stages.map((stage) => {
          const status = stageStatus(track, state.progress, stage.id)
          const locked = status === 'locked'
          const content = (
            <>
              <div className={styles.rowTop}>
                <span className={styles.order}>{String(stage.order).padStart(2, '0')}</span>
                <StatusBadge status={status} />
              </div>
              <h2 className={styles.stageTitle} lang="en" dir="auto">{stage.title}</h2>
              <p className={styles.goal} lang="en" dir="auto">{stage.goal}</p>
              <p className={styles.hours}>{t('approximate', { duration: formatDuration(language, stage.estimatedHours, 'hour') })}</p>
            </>
          )

          return (
            <li key={stage.id} className={`${styles.item} ${styles[status] ?? ''}`.trim()}>
              {locked ? (
                <div className={styles.lockedBlock} aria-disabled="true">
                  {content}
                  <p className={styles.lockHint}>{t('unlock')}</p>
                </div>
              ) : (
                <Link
                  className={styles.link}
                  to={stagePath(track.id, stage.id)}
                >
                  {content}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
