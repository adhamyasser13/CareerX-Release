import { roadmapPath, stagePath } from '../../lib/trackRoutes.js'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Button } from '../../components/Button/Button.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { YoutubePlayer } from '../../components/YoutubePlayer/YoutubePlayer.jsx'
import { ProjectSubmission } from '../../components/ProjectSubmission.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatDuration, isolateText } from '../../i18n/format.js'
import { areVideosComplete, isLessonComplete, isStageUnlocked } from '../../lib/progress.js'
import styles from './StagePage.module.css'

export function StagePage({ track, stageId, specialization }) {
  const { t } = useMessages('learning')
  const { language } = useLanguage()
  const { state, actions, meta } = useProgress()
  const [activeVideo, setActiveVideo] = useState(null)
  const [savingVideo, setSavingVideo] = useState(false)

  useEffect(() => {
    if (!meta.ready || meta.error || !track) return
    if (state.progress.tracks[track.id]) return
    const current = track.stages.find((item) => item.id === stageId)
    if (!current) return
    if (!isStageUnlocked(track, state.progress, current.id)) return
    actions.startTrack(track, stageId)
  }, [actions, meta.ready, meta.error, stageId, state.progress, track])

  const stage = track.stages.find((item) => item.id === stageId)
  if (!stage) {
    return (
      <StateMessage
        title={t('stageMissing')}
        action={<Button to={roadmapPath(track.id)}>{t('backRoadmap')}</Button>}
      />
    )
  }

  if (!isStageUnlocked(track, state.progress, stage.id)) {
    return <Navigate to={roadmapPath(track.id)} replace />
  }

  const completeLesson = (item) => isLessonComplete(track, state.progress, stage, item)
  const doneCount = stage.videos.filter(completeLesson).length
  const videosDone = areVideosComplete(track, state.progress, stage.id)
  const lessons = [...stage.videos, ...(stage.optionalVideos ?? [])]
  const firstIncomplete = specialization ? stage.videos.findIndex((item) => !completeLesson(item)) : 0
  const selectedIndex = activeVideo ?? Math.max(0, firstIncomplete)
  const video = lessons[selectedIndex] ?? stage.videos[0]
  const videoPercent = Math.round((doneCount / Math.max(stage.videos.length, 1)) * 100)
  const sourceLanguage = (value) => value === 'ar' ? t('sourceArabic') : value === 'en' ? t('sourceEnglish') : value?.toUpperCase() ?? t('unknownLanguage')

  async function markComplete(videoId = video.id) {
    if (savingVideo) return
    setSavingVideo(true)
    const saved = await actions.completeVideo({
      track,
      stageId: stage.id,
      videoId,
    })
    setSavingVideo(false)
    if (!saved) return
    const nextIncomplete = stage.videos.findIndex(
      (item) => item.id !== videoId && !completeLesson(item),
    )
    if (nextIncomplete >= 0) setActiveVideo(nextIncomplete)
  }

  return (
    <section className={styles.page}>
      <nav className={styles.crumb} aria-label={t('breadcrumb')}>
        <Link to={roadmapPath(track.id)} lang="en" dir="auto">{track.title}</Link>
        <span aria-hidden="true">/</span>
        <span lang="en" dir="auto">{stage.title}</span>
      </nav>

      <header className={styles.header}>
        <h1 className={styles.title} lang="en" dir="auto">{stage.title}</h1>
        <p className={styles.goal} lang="en" dir="auto">{stage.goal}</p>
        <ProgressBar value={videoPercent} label={t('videosDone', { done: doneCount, total: stage.videos.length, count: stage.videos.length })} />
      </header>

      <div className={styles.layout}>
        <div className={styles.playerCol}>
          <YoutubePlayer
            key={video.id}
            youtubeId={video.youtubeId}
            title={t('player', { title: isolateText(video.title) })}
            onEnded={() => markComplete(video.id)}
          />
          <div className={styles.videoMeta}>
            <h2 className={styles.videoTitle}><bdi lang="en">{video.title}</bdi></h2>
            <p className={styles.channel}>
              <bdi dir="auto">{video.channel}</bdi> · <bdi>{formatDuration(language, video.durationMin, 'minute')}</bdi> ·{' '}
              <span className={styles.lang}>{sourceLanguage(video.language)}</span>
            </p>
            {video.timing && (
              <p className={styles.videoTitle}>
                <strong>{t('optionalFoundation')}</strong> <bdi lang="en" dir="auto">{video.timing}. {video.prerequisites}</bdi>
              </p>
            )}
            {completeLesson(video) ? (
              <p className={styles.done}>{t('complete')}</p>
            ) : (
              <Button variant="secondary" disabled={savingVideo} onClick={() => markComplete(video.id)}>
                {t('markComplete')}
              </Button>
            )}
          </div>
        </div>

        <aside className={styles.sidebar}>
          <h3 className={styles.sideTitle}>{t('videos')}</h3>
          <ol className={styles.videoList}>
            {lessons.map((item, index) => {
              const complete = completeLesson(item)
              const optional = index >= stage.videos.length
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`${styles.videoBtn} ${index === selectedIndex ? styles.active : ''}`.trim()}
                    aria-current={index === selectedIndex ? 'true' : undefined}
                    onClick={() => setActiveVideo(index)}
                  >
                    <bdi lang="en">{item.title}</bdi>
                    <span className={styles.flag}>{optional ? t(complete ? 'optionalDone' : 'optional') : complete ? t('done') : sourceLanguage(item.language)}</span>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className={styles.project}>
            <h3 className={styles.sideTitle}>{t('project')}</h3>
            <p className={styles.projectTitle} lang="en" dir="auto">{stage.project.title}</p>
            <p className={styles.projectBody} lang="en" dir="auto">{stage.project.description}</p>
            <ProjectSubmission key={`${track.id}:${stage.id}`} trackId={track.id} stageId={stage.id} />
          </div>

          <Button
            to={`${stagePath(track.id, stage.id)}/quiz`}
            disabled={!videosDone}
          >
            {t(videosDone ? 'takeQuiz' : 'finishVideos')}
          </Button>
        </aside>
      </div>
    </section>
  )
}
