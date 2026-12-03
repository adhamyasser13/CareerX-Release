import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDiscoveryQuestions, saveDiscoveryResult } from '../../api/api.js'
import { Button } from '../../components/Button/Button.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import styles from './DiscoveryPage.module.css'

function scoreAnswers(questions, answers) {
  const totals = {}

  questions.forEach((question) => {
    const optionId = answers[question.id]
    const option = question.options.find((item) => item.id === optionId)
    if (!option) return
    Object.entries(option.scores).forEach(([trackId, points]) => {
      totals[trackId] = (totals[trackId] ?? 0) + points
    })
  })

  const sum = Object.values(totals).reduce((acc, value) => acc + value, 0) || 1
  return Object.entries(totals)
    .map(([trackId, points]) => ({
      trackId,
      points,
      percent: Math.round((points / sum) * 100),
    }))
    .sort((a, b) => b.points - a.points)
}

export function DiscoveryPage() {
  const { t } = useMessages('discovery')
  const { t: common } = useMessages('common')
  const navigate = useNavigate()
  const [pack, setPack] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})

  useEffect(() => {
    let cancelled = false
    getDiscoveryQuestions()
      .then((data) => {
        if (!cancelled) setPack(data)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  if (error) {
    return <StateMessage title={t('unavailable')} body={t('loadError')} action={
      <Button onClick={() => { setError(null); setAttempt((value) => value + 1) }}>{common('retry')}</Button>
    } />
  }

  if (!pack) {
    return <StateMessage title={t('loading')} body={t('preparing')} />
  }

  const question = pack.questions[index]
  const selected = answers[question.id]
  const progress = Math.round((index / pack.questions.length) * 100)

  function choose(optionId) {
    setAnswers((prev) => ({ ...prev, [question.id]: optionId }))
  }

  function next() {
    if (!selected) return
    if (index < pack.questions.length - 1) {
      setIndex((value) => value + 1)
      return
    }

    const ranked = scoreAnswers(pack.questions, { ...answers, [question.id]: selected })
    const top = ranked.slice(0, 3)
    const topSum = top.reduce((sum, item) => sum + item.points, 0) || 1
    const rankedTop = top.map((item) => ({
      ...item,
      percent: Math.round((item.points / topSum) * 100),
    }))
    saveDiscoveryResult({ ranked: rankedTop, answeredAt: Date.now() }).then(() => {
      navigate('/discover/result')
    })
  }

  function back() {
    if (index === 0) return
    setIndex((value) => value - 1)
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title} lang="en" dir="auto">{pack.title}</h1>
        <p className={styles.lead} lang="en" dir="auto">{pack.description}</p>
        <ProgressBar value={progress} label={t('position', { current: index + 1, total: pack.questions.length })} />
      </header>

      <div className={styles.panel}>
        <h2 id="discovery-question" className={styles.question} lang="en" dir="auto">{question.text}</h2>
        <div className={styles.options} role="radiogroup" aria-labelledby="discovery-question">
          {question.options.map((option, optionIndex) => {
            const active = selected === option.id
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active || (!selected && optionIndex === 0) ? 0 : -1}
                className={`${styles.option} ${active ? styles.selected : ''}`.trim()}
                onClick={() => choose(option.id)}
                onKeyDown={(event) => {
                  const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
                  if (!direction) return
                  event.preventDefault()
                  const nextIndex = (optionIndex + direction + question.options.length) % question.options.length
                  choose(question.options[nextIndex].id)
                  event.currentTarget.parentElement.children[nextIndex].focus()
                }}
              >
                <span lang="en" dir="auto">{option.label}</span>
              </button>
            )
          })}
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={back} disabled={index === 0}>
            {t('back')}
          </Button>
          <Button onClick={next} disabled={!selected}>
            {t(index === pack.questions.length - 1 ? 'see' : 'next')}
          </Button>
        </div>
      </div>
    </section>
  )
}
