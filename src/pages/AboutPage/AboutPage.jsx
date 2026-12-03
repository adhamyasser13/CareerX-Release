import { useEffect, useRef } from 'react'
import statistics from 'virtual:careerx-curriculum-statistics'
import { Button } from '../../components/Button/Button.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatDuration, formatNumber } from '../../i18n/format.js'
import { AboutTeam } from './AboutTeam.jsx'
import styles from './AboutPage.module.css'

const sequence = [1, 2, 3, 4, 5]
const metrics = ['tracks', 'specializations', 'videos', 'projects', 'questions', 'durationSeconds']

function UniversityChapter() {
  const { t } = useMessages('about')
  const thoughts = useRef(null)

  useEffect(() => {
    if (!window.IntersectionObserver) return
    const element = thoughts.current
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      element.dataset.revealed = 'true'
      observer.disconnect()
    }, { threshold: 0.15 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <section className={styles.university} aria-labelledby="about-university">
      <div className={styles.prose}>
        <h2 id="about-university">{t('university')}</h2>
        <p>{t('universityStart')}</p>
        <p>{t('universityShift')}</p>
        <p className={styles.tracks}>{t('universityTracks')}</p>
        <p>{t('universityAdvice')}</p>
        <p>{t('universitySearch')}</p>
      </div>
      <div className={styles.thoughts} ref={thoughts}>
        <ul className={styles.bubbles}>
          {sequence.map((index) => <li key={index}>{t(`thoughts.item${index}`)}</li>)}
        </ul>
        <p className={styles.familiar}><strong>{t('familiar')}</strong> <span>{t('beenThere')}</span></p>
      </div>
    </section>
  )
}

function Statistics() {
  const { t } = useMessages('about')
  const { language } = useLanguage()
  const totalMinutes = Math.round(statistics.durationSeconds / 60)
  const duration = t('duration', {
    hours: formatDuration(language, Math.floor(totalMinutes / 60), 'hour'),
    minutes: formatDuration(language, totalMinutes % 60, 'minute'),
  })

  return (
    <section className={styles.numbers} aria-labelledby="about-numbers">
      <h2 id="about-numbers">{t('numbers')}</h2>
      <p>{t('numbersIntro')}</p>
      <dl className={styles.stats}>
        {metrics.map((key) => (
          <div key={key}>
            <dt>{t(`stats.${key}`)}</dt>
            <dd>{key === 'durationSeconds' ? duration : formatNumber(language, statistics[key])}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.numbersClose}><strong>{t('numbersClose')}</strong></p>
    </section>
  )
}

export default function AboutPage() {
  const { t } = useMessages('about')

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="about-title">
        <p className={styles.eyebrow}>{t('eyebrow')}</p>
        <h1 id="about-title">{t('hero')}</h1>
        <div className={styles.opening}>
          <p>{t('opening')}</p>
          <p className={styles.openingQuestion}><strong>{t('openingQuestion')}</strong></p>
          <p>{t('openingClose')}</p>
        </div>
      </section>

      <UniversityChapter />

      <section className={styles.turn} aria-labelledby="about-turn">
        <div className={styles.turnQuestion}>
          <p>{t('turnLead')}</p>
          <h2 id="about-turn">{t('turnQuestion')}</h2>
        </div>
        <div className={styles.prose}>
          <p>{t('turnStart')}</p>
          <p>{t('turnBody')}</p>
          <ol className={styles.journey}>
            {sequence.map((index) => <li key={index}>{t(`journey.item${index}`)}</li>)}
          </ol>
          <p>{t('turnCourses')} <strong>{t('turnFuture')}</strong></p>
        </div>
      </section>

      <Statistics />
      <AboutTeam />

      <section className={styles.cta} aria-labelledby="about-cta">
        <div className={styles.prose}>
          <h2 id="about-cta">{t('cta')}</h2>
          <p>{t('ctaBody')}</p>
          <p>{t('ctaNext')}</p>
          <Button to="/discover">{t('start')}</Button>
          <p className={styles.signature}>{t('signature')}</p>
        </div>
      </section>
    </div>
  )
}
