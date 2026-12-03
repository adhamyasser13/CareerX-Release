import { Link } from 'react-router-dom'
import statistics from 'virtual:careerx-curriculum-statistics'
import { mainTracks } from '../../lib/catalogRuntime.js'
import { trackPath } from '../../lib/trackRoutes.js'
import { Button } from '../../components/Button/Button.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatNumber, formatPercent } from '../../i18n/format.js'
import styles from './LandingPage.module.css'

const doubts = ['doubtStart', 'doubtOrder', 'doubtVideos', 'doubtReady']
const steps = ['pick', 'order', 'prove']

export function LandingPage() {
  const { t } = useMessages('landing')
  const { t: common } = useMessages('common')
  const { language } = useLanguage()
  const values = { trackCount: mainTracks.length, questionCount: 9, score: formatPercent(language, 70) }
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
        <p className={styles.brand}>
          <bdi lang="en" dir="ltr">Career<span className={styles.x}>X</span></bdi>
        </p>
        <h1 className={styles.title}>{t('hero')}</h1>
        <p className={styles.lead}>{t('lead')}</p>
        <div className={styles.actions}>
          <Button to="/discover">{t('find')}</Button>
          <Button to="/tracks" variant="secondary">
            {t('browse')}
          </Button>
        </div>
        </div>
        <div className={styles.preview} aria-label={t('demo')}>
          <div className={styles.previewCard}>
            <p className={styles.eyebrow}>{t('previewEyebrow')}</p>
            <h2>{t('previewTrack')}</h2>
            <div className={styles.progressLabel}><span>{t('demo')}</span><span>{formatPercent(language, 60)}</span></div>
            <div className={styles.progressTrack} aria-hidden="true"><span /></div>
            <ul className={styles.previewStages}>
              {['stageOne', 'stageTwo', 'stageThree'].map((stage, index) => <li key={stage}><span><b aria-hidden="true">{index < 2 ? '✓' : '○'}</b> {t(stage)}</span><small>{t(index < 2 ? 'completed' : 'inProgress')}</small></li>)}
            </ul>
          </div>
          <div className={styles.nextCard}><span aria-hidden="true">▶</span><div><small>{t('upNext')}</small><strong>{t('nextLesson')}</strong></div></div>
        </div>
      </section>
      <section className={styles.stats} aria-label={t('statistics')}>
        {[['tracks','statsTracks'], ['specializations','statsSpecializations'], ['videos','statsVideos']].map(([key,label]) => <div key={key}><strong>{formatNumber(language, statistics[key])}</strong><span>{t(label)}</span></div>)}
      </section>

      <section className={styles.problem} aria-labelledby="problem-heading">
        <h2 id="problem-heading" className={styles.sectionTitle}>
          {t('problem')}
        </h2>
        <ul className={styles.doubts}>
          {doubts.map((item) => (
            <li key={item}>{t(item)}</li>
          ))}
        </ul>
        <p className={styles.promise}>
          {t('promise')}
        </p>
      </section>

      <section className={styles.how} aria-labelledby="how-heading">
        <h2 id="how-heading" className={styles.sectionTitle}>
          {t('how')}
        </h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step} className={styles.step}>
              <span className={styles.stepIndex}>{index + 1}</span>
              <div>
                <h3 className={styles.stepTitle}>{t(`${step}Title`)}</h3>
                <p className={styles.stepBody}>{t(`${step}Body`, values)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {mainTracks.length ? (
        <section className={styles.catalog} aria-labelledby="catalog-heading">
          <div className={styles.catalogHead}>
            <h2 id="catalog-heading" className={styles.sectionTitle}>
              {t('catalogTitle', { count: mainTracks.length })}
            </h2>
            <Button to="/tracks" variant="ghost">
              {t('allRoadmaps')}
            </Button>
          </div>
          <ul className={styles.trackList}>
            {mainTracks.map((track) => (
              <li key={track.id}>
                <Link className={styles.trackRow} to={trackPath(track.id)}>
                  <span className={styles.trackTitle} lang="en" dir="auto">{track.title}</span>
                  <span className={styles.trackMeta}>
                    {track.kind === 'category'
                      ? common('specializationCount', { count: track.specializations.length })
                      : `${common('trackLevelBeginner')} · ${common('stageCount', { count: track.stageCount })}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
