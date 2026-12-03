import { useParams } from 'react-router-dom'
import { Button } from '../../components/Button/Button.jsx'
import { Card } from '../../components/Card/Card.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { getMainTrack, getSpecialization, roadmapPath, specializationPath, trackPath } from '../../lib/trackRoutes.js'
import { NotFoundPage } from '../NotFoundPage/NotFoundPage.jsx'
import { LearningRoute } from '../RoadmapPage/LearningRoute.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import styles from '../TracksPage/TracksPage.module.css'

function SpecializationCards({ track, parentSlug, t }) {
  const children=track.specializations.filter(item=>(item.parentSlug ?? null)===(parentSlug ?? null))
  if (!children.length) return null
  return <section aria-label={t('heading')}><h2>{t('heading')}</h2><div className={styles.grid}>
    {children.map(item=><Card key={item.roadmapId} className={styles.card}>
      <h3 className={styles.cardTitle} lang="en" dir="auto">{item.title}</h3>
      {item.description && <p className={styles.desc} lang="en" dir="auto">{item.description}</p>}
      {item.status==='active' || track.specializations.some(child=>child.parentSlug===item.slug) ? <Button to={specializationPath(track.id,item.slug)}>{t('open')}</Button> : <p className={styles.desc}>{t('soon')}</p>}
    </Card>)}
  </div></section>
}

export function MainTrackPage() {
  const { t } = useMessages('catalog')
  const { trackId } = useParams()
  const track = getMainTrack(trackId)
  if (!track) return <NotFoundPage />
  if (track.kind !== 'category') return <LearningRoute roadmapId={trackId} />

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title} lang="en" dir="auto">{track.title}</h1>
        <p className={styles.lead} lang="en" dir="auto">{track.description}</p>
        <div>
          <Button to={roadmapPath(track.legacyRoadmapId)} variant="secondary">
            {t('legacy')}
          </Button>
        </div>
      </header>
      <SpecializationCards track={track} t={t} />
    </section>
  )
}

export function LegacyRoadmapPage() {
  const { trackId } = useParams()
  return getMainTrack(trackId)?.kind === 'category' ? <LearningRoute roadmapId={trackId} /> : <NotFoundPage />
}

export function SpecializationRoute({ view = 'roadmap' }) {
  const { t } = useMessages('catalog')
  const { parentTrackId, specializationSlug } = useParams()
  const specialization = getSpecialization(parentTrackId, specializationSlug)
  if (!specialization) return <NotFoundPage />
  if (specialization.status === 'active') {
    return <><LearningRoute roadmapId={specialization.roadmapId} specialization view={view} />{view==='roadmap' ? <SpecializationCards track={getMainTrack(parentTrackId)} parentSlug={specializationSlug} t={t} /> : null}</>
  }

  return <>
    <StateMessage
      title={<bdi lang="en" dir="auto">{specialization.title}</bdi>}
      body={t('inactive')}
      action={<Button to={trackPath(parentTrackId)}>{t('back')}</Button>}
    />
    {view==='roadmap' ? <SpecializationCards track={getMainTrack(parentTrackId)} parentSlug={specializationSlug} t={t} /> : null}
  </>
}
