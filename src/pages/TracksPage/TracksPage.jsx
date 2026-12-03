import { Link } from 'react-router-dom'
import { mainTracks } from '../../lib/catalogRuntime.js'
import { trackPath } from '../../lib/trackRoutes.js'
import { useRoadmaps } from '../../lib/useRoadmaps.js'
import { Button } from '../../components/Button/Button.jsx'
import { Card } from '../../components/Card/Card.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import { trackPercent } from '../../lib/progress.js'
import styles from './TracksPage.module.css'

export function TracksPage() {
  const { t } = useMessages('catalog')
  const { t: common } = useMessages('common')
  const { state, meta } = useProgress()
  const startedIds = meta.ready && !meta.error ? mainTracks
    .filter(({ roadmapId }) => roadmapId && Object.hasOwn(state.progress.tracks, roadmapId))
    .map(({ roadmapId }) => roadmapId).join(',') : ''
  const { tracks, error, retry } = useRoadmaps(startedIds)

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>
          {t('intro', { count: mainTracks.length })}
        </p>
      </header>
      <div className={styles.grid}>
        {mainTracks.map((track) => {
          const category = track.kind === 'category'
          const roadmap = tracks?.find((item) => item?.id === track.roadmapId)
          const started = Boolean(track.roadmapId && Object.hasOwn(state.progress.tracks, track.roadmapId))

          return (
            <Card key={track.id} className={styles.card}>
              <div className={styles.meta}>
                <span className={styles.level}>{track.level === 'beginner' ? common('trackLevelBeginner') : track.level}</span>
                <span>{category ? common('specializationCount', { count: track.specializations.length }) : common('stageCount', { count: track.stageCount })}</span>
              </div>
              <h2 className={styles.cardTitle}>
                <Link to={trackPath(track.id)} lang="en" dir="auto">{track.title}</Link>
              </h2>
              <p className={styles.desc} lang="en" dir="auto">{track.description}</p>
              {roadmap ? <ProgressBar value={trackPercent(roadmap, state.progress)} label={t('progress')} /> : null}
              <Button to={trackPath(track.id)} variant={started ? 'secondary' : 'primary'}>
                {t(category ? 'view' : started ? 'continue' : 'open')}
              </Button>
            </Card>
          )
        })}
      </div>
      {(error || meta.error) && (
        <StateMessage
          title={t('unavailable')}
          body={meta.error ? common('savedProgressError') : t('loadError')}
          action={<Button onClick={meta.error ? meta.retry : retry}>{common('retry')}</Button>}
        />
      )}
    </section>
  )
}
