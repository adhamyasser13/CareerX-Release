import { roadmapPath, stagePath } from '../../lib/trackRoutes.js'
import { useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { Link, Navigate } from 'react-router-dom'
import { Trans } from 'react-i18next'
import { Button } from '../../components/Button/Button.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatPercent, isolateText } from '../../i18n/format.js'
import { areVideosComplete, isStageUnlocked, sortedStages } from '../../lib/progress.js'
import { accountSessionId, createAccountRpc } from '../../lib/accountRpc.js'
import styles from './QuizPage.module.css'

export function QuizPage({ track, stageId, specialization }) {
  const { t } = useMessages('quiz')
  const { t: learning } = useMessages('learning')
  const { language } = useLanguage()
  const { state, actions } = useProgress()
  const { session } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const [review, setReview] = useState([])
  const requestId = useRef(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const stage = track.stages.find((item) => item.id === stageId)

  if (!stage) {
    return (
      <StateMessage
        title={t('missing')}
        action={<Button to="/tracks">{t('backTracks')}</Button>}
      />
    )
  }

  if (!isStageUnlocked(track, state.progress, stage.id)) {
    return <Navigate to={roadmapPath(track.id)} replace />
  }

  if ((specialization && !state.progress.tracks[track.id]) || !areVideosComplete(track, state.progress, stage.id)) {
    return (
      <StateMessage
        title={t('locked')}
        body={t('lockedBody')}
        action={
          <Button to={stagePath(track.id, stage.id)}>{t('backStage')}</Button>
        }
      />
    )
  }

  const questions = stage.quiz.questions
  const allAnswered = questions.every((_, index) => answers[index] !== undefined)
  const stageProgress = state.getStageProgress(track.id, stage.id)
  const stages = sortedStages(track)
  const stageIndex = stages.findIndex((item) => item.id === stage.id)
  const nextStage = stages[stageIndex + 1]

  async function submit() {
    if (!allAnswered || !session || submitting) return
    setSubmitting(true)
    setSubmitError(false)
    requestId.current ??= crypto.randomUUID()
    try {
      const { getSupabaseClient } = await import('../../lib/supabase/client.js')
      const client = getSupabaseClient()
      const rpc=createAccountRpc({client,origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId:accountSessionId(session.access_token)})
      const data = await rpc('careerx_submit_quiz', {
        p_roadmap: track.id, p_stage: stage.id,
        p_answers: questions.map((_, index) => answers[index]), p_request: requestId.current,
      })
      if (!data?.[0]) throw new Error('Quiz submission failed')
      const feedback = await rpc('careerx_my_attempt_review', { p_request: requestId.current })
      await actions.submitQuiz({ track, stageId: stage.id, ...data[0] })
      setReview(feedback)
      setResult(data[0])
    } catch {
      setSubmitError(true)
    } finally {
      setSubmitting(false)
    }
  }

  function retake() {
    setAnswers({})
    setResult(null)
    setReview([])
    requestId.current = null
  }

  return (
    <section className={styles.page}>
      <nav className={styles.crumb} aria-label={learning('breadcrumb')}>
        <Link to={roadmapPath(track.id)} lang="en" dir="auto">{track.title}</Link>
        <span aria-hidden="true">/</span>
        <Link to={stagePath(track.id, stage.id)} lang="en" dir="auto">{stage.title}</Link>
        <span aria-hidden="true">/</span>
        <span>{learning('quiz')}</span>
      </nav>

      <header className={styles.header}>
        <h1 className={styles.title}>{t('heading', { title: isolateText(stage.title) })}</h1>
        <p className={styles.lead}>
          {t('instructions', { score: formatPercent(language, stage.quiz.passingScore) })}
        </p>
        {stageProgress.quiz.attempts > 0 ? (
          <p className={styles.best}>
            {t('best', { score: formatPercent(language, stageProgress.quiz.bestScore), attempts: stageProgress.quiz.attempts })}
          </p>
        ) : null}
      </header>

      {result ? (
        <div className={`${styles.result} ${result.passed ? styles.pass : styles.fail}`}>
          <h2 className={styles.resultTitle}>
            {t(result.passed ? 'passed' : 'failed')}
          </h2>
          <p className={styles.resultBody}>
            {t('score', { score: formatPercent(language, result.score), correct: result.correct, total: questions.length })}{' '}
            {result.passed
              ? nextStage ? t('unlocked', { title: isolateText(nextStage.title) }) : t('finished')
              : t('need', { score: formatPercent(language, stage.quiz.passingScore) })}
          </p>
          <div className={styles.actions}>
            {result.passed ? (
              nextStage ? (
                <Button to={stagePath(track.id, nextStage.id)}>
                  {t('nextStage')}
                </Button>
              ) : (
                <Button to="/dashboard">{t('dashboard')}</Button>
              )
            ) : null}
            <Button onClick={retake} variant={result.passed ? 'ghost' : 'primary'}>
              {t('retake')}
            </Button>
            <Button to={roadmapPath(track.id)} variant="secondary">
              {learning('backRoadmap')}
            </Button>
          </div>

          <div className={styles.review}>
            <h3 className={styles.reviewTitle}>{t('review')}</h3>
            {questions.map((question, index) => {
              const chosen = answers[index]
              const key = review.find((item) => item.question_index === index)
              const correct = chosen === key?.answer_index
              return (
                <div key={question.id ?? index} className={styles.reviewItem}>
                  <p className={styles.qText}>
                    <bdi dir="ltr">{index + 1}.</bdi> <bdi lang="en" dir="auto">{question.text}</bdi>
                  </p>
                  <p className={correct ? styles.ok : styles.bad}>
                    <Trans t={t} lng={language} ns="quiz" i18nKey="answer" values={{ answer: question.options[chosen] }} components={{ term: <bdi lang="en" dir="auto" /> }} />
                  </p>
                  {!correct ? (
                    <p className={styles.ok}><Trans t={t} lng={language} ns="quiz" i18nKey="correct" values={{ answer: question.options[key?.answer_index] }} components={{ term: <bdi lang="en" dir="auto" /> }} /></p>
                  ) : null}
                  <p className={styles.explain}><strong>{t('explanation')}</strong>{' '}<bdi lang="en" dir="auto">{key?.explanation}</bdi></p>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          {questions.map((question, index) => (
            <fieldset key={question.id ?? index} className={styles.fieldset}>
              <legend className={styles.legend}>
                <bdi dir="ltr">{index + 1}.</bdi> <bdi lang="en" dir="auto">{question.text}</bdi>
              </legend>
              <div className={styles.options}>
                {question.options.map((option, optionIndex) => {
                  const id = `q${index}-o${optionIndex}`
                  return (
                    <label key={id} className={styles.option} htmlFor={id}>
                      <input
                        id={id}
                        type="radio"
                        name={`q-${index}`}
                        checked={answers[index] === optionIndex}
                        disabled={submitting}
                        onChange={() => {
                          requestId.current = null
                          setAnswers((prev) => ({ ...prev, [index]: optionIndex }))
                        }}
                      />
                      <span lang="en" dir="auto">{option}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
          {!session ? <p><Link to="/auth">{t('signInRequired')}</Link></p> : null}
          {submitError ? <p role="alert">{t('submitError')}</p> : null}
          <Button type="submit" disabled={!allAnswered || !session || submitting}>
            {t('submit')}
          </Button>
        </form>
      )}
    </section>
  )
}
