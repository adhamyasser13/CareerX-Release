import { mainTracks } from '../../lib/catalogRuntime.js'
import { roadmapPath, stagePath, startedSpecializations, trackPath } from '../../lib/trackRoutes.js'
import { useRoadmaps } from '../../lib/useRoadmaps.js'
import { Button } from '../../components/Button/Button.jsx'
import { AppearanceSettings } from '../../components/AppearanceSettings/AppearanceSettings.jsx'
import { Card } from '../../components/Card/Card.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatPercent, isolateText } from '../../i18n/format.js'
import { RouteResources } from '../../i18n/RouteResources.jsx'
import { isStageComplete, nextOpenStage, trackPercent } from '../../lib/progress.js'
import { specializationAction } from '../../lib/specializationAction.js'
import styles from './DashboardPage.module.css'

const dashboardResources = ['dashboard', 'learning']

export function DashboardPage() {
  return (
    <>
      <RouteResources namespaces={dashboardResources}><DashboardProgress /></RouteResources>
      <AppearanceSettings />
    </>
  )
}

function DashboardProgress() {
  const { t } = useMessages('dashboard')
  const { t: common } = useMessages('common')
  const { t: learning } = useMessages('learning')
  const { language } = useLanguage()
  const { state, meta } = useProgress()
  const started = meta.ready && !meta.error
    ? mainTracks.filter(({ id }) => Object.hasOwn(state.progress.tracks, id))
    : []
  const specializationIds = meta.ready && !meta.error
    ? startedSpecializations(state.progress).map(({ roadmapId }) => roadmapId)
    : []
  const ids = [...started.map(({ id }) => id), ...specializationIds]
  const { tracks, error, retry } = useRoadmaps(ids.join(','))

  if (error || meta.error) {
    return (
      <StateMessage
        title={t('unavailable')}
        body={meta.error ? common('savedProgressError') : t('loadError')}
        action={<Button onClick={meta.error ? meta.retry : retry}>{common('retry')}</Button>}
      />
    )
  }

  if (!tracks || !meta.ready) return <StateMessage title={t('loading')} />

  const roadmaps = new Map(tracks.filter(Boolean).map((track) => [track.id, track]))
  const specializationTracks = specializationIds.map((id) => roadmaps.get(id)).filter(Boolean)

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>
          {t('summary', { started: started.length, total: mainTracks.length })}
        </p>
      </header>

      <div className={styles.grid}>
        {mainTracks.map((entry) => {
          const track = roadmaps.get(entry.id)
          const networkingCategory = entry.id === 'networking' && entry.kind === 'category'
          if (networkingCategory && !track) {
            return (
              <Card key={entry.id} className={styles.card}>
                <h2 className={styles.cardTitle} lang="en" dir="auto">{entry.title}</h2>
                <Button to={trackPath(entry.id)} variant="secondary">{t('openRoadmaps')}</Button>
              </Card>
            )
          }
          const percent = track ? trackPercent(track, state.progress) : 0
          const current = track && nextOpenStage(track, state.progress)
          const stages = track?.stages ?? []
          const completedCount = track ? stages.filter(({ id }) => isStageComplete(track, state.progress, id)).length : 0
          const quizRows = stages
            .map((stage) => {
              const quiz = state.getStageProgress(track.id, stage.id).quiz
              if (!quiz.attempts) return null
              return (
                <li key={stage.id}>
                  {t(quiz.passed ? 'quizPassed' : 'quizScore', { title: isolateText(stage.title), score: formatPercent(language, quiz.bestScore) })}
                </li>
              )
            })
            .filter(Boolean)

          return (
            <Card key={entry.id} className={styles.card}>
              <h2 className={styles.cardTitle}>{networkingCategory ? t('legacy', { title: isolateText(entry.title) }) : <bdi lang="en">{entry.title}</bdi>}</h2>
              <ProgressBar
                value={percent}
                label={t('stageRatio', { completed: completedCount, total: entry.stageCount, count: entry.stageCount })}
              />
              {current ? (
                <p className={styles.current}>
                  {t('current', { title: isolateText(current.title) })}
                </p>
              ) : (
                <p className={styles.current}>{t('notStarted')}</p>
              )}
              {quizRows.length ? <ul className={styles.quizzes}>{quizRows}</ul> : null}
              <Button
                to={
                  current ? stagePath(entry.id, current.id) : roadmapPath(entry.id)
                }
                variant={current ? 'primary' : 'secondary'}
              >
                {t(current ? 'continue' : 'openRoadmap')}
              </Button>
            </Card>
          )
        })}
        {specializationTracks.map((track) => {
          const progress = state.progress
          const action = specializationAction(track, progress)
          const completed = track.stages.filter((stage) => isStageComplete(track, progress, stage.id)).length
          return (
            <Card key={track.id} className={styles.card}>
              <h2 className={styles.cardTitle} lang="en" dir="auto">{track.title}</h2>
              <ProgressBar value={trackPercent(track, progress)} label={t('stageRatio', { completed, total: track.stages.length, count: track.stages.length })} />
              {action && <Button to={action.to}>{learning(({ 'Start learning': 'start', 'Review Roadmap': 'review', 'Resume quiz': 'resume', 'Continue learning': 'continue' })[action.label])}</Button>}
            </Card>
          )
        })}
      </div>
    </section>
  )
}
