import { useEffect, useState } from 'react'
import { getDiscoveryResult } from '../../api/api.js'
import { getMainTrack, trackPath } from '../../lib/trackRoutes.js'
import { Button } from '../../components/Button/Button.jsx'
import { Card } from '../../components/Card/Card.jsx'
import { ProgressBar } from '../../components/ProgressBar/ProgressBar.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import styles from './DiscoveryResultPage.module.css'

export function DiscoveryResultPage() {
  const { t } = useMessages('discovery')
  const [result, setResult] = useState(undefined)

  useEffect(() => {
    let cancelled = false
    getDiscoveryResult().then((discovery) => {
      if (cancelled) return
      setResult(discovery)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (result === undefined) {
    return <StateMessage title={t('loadingResults')} />
  }

  if (!result?.ranked?.length) {
    return (
      <StateMessage
        title={t('empty')}
        body={t('emptyDescription')}
        action={<Button to="/discover">{t('take')}</Button>}
      />
    )
  }

  const matches = result.ranked
    .map((item) => {
      const track = getMainTrack(item.trackId)
      return track ? { ...item, track } : null
    })
    .filter(Boolean)

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('results')}</h1>
        <p className={styles.lead}>
          {t('explanation')}
        </p>
      </header>

      <div className={styles.list}>
        {matches.map((match, index) => (
          <Card key={match.trackId} className={styles.card}>
            <p className={styles.rank}>{t('match', { rank: index + 1 })}</p>
            <h2 className={styles.cardTitle} lang="en" dir="auto">{match.track.title}</h2>
            <p className={styles.desc} lang="en" dir="auto">{match.track.description}</p>
            <ProgressBar value={match.percent} label={t('fit')} />
            <Button to={trackPath(match.track.id)}>
              {t(match.track.kind === 'category' ? 'view' : 'open')}
            </Button>
          </Card>
        ))}
      </div>

      <div className={styles.footer}>
        <Button to="/discover" variant="secondary">
          {t('retake')}
        </Button>
        <Button to="/tracks" variant="ghost">
          {t('browse')}
        </Button>
      </div>
    </section>
  )
}
