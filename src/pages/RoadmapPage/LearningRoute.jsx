import { useParams } from 'react-router-dom'
import { Button } from '../../components/Button/Button.jsx'
import { StateMessage } from '../../components/StateMessage/StateMessage.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import { getMainTrack } from '../../lib/trackRoutes.js'
import { useRoadmaps } from '../../lib/useRoadmaps.js'
import { NotFoundPage } from '../NotFoundPage/NotFoundPage.jsx'
import { QuizPage } from '../QuizPage/QuizPage.jsx'
import { RoadmapPage } from '../RoadmapPage/RoadmapPage.jsx'
import { StagePage } from '../StagePage/StagePage.jsx'

const pages = { roadmap: RoadmapPage, stage: StagePage, quiz: QuizPage }
const titles = { roadmap: 'Roadmap', stage: 'Stage', quiz: 'Quiz' }

export function StandardRoadmapRoute({ view }) {
  const { trackId } = useParams()
  if (!getMainTrack(trackId)) return <NotFoundPage />
  return <LearningRoute roadmapId={trackId} view={view} />
}

export function LearningRoute({ roadmapId, specialization, view = 'roadmap' }) {
  const { t } = useMessages('learning')
  const { t: common } = useMessages('common')
  const { stageId } = useParams()
  const { tracks, error, retry } = useRoadmaps(roadmapId)
  const { meta } = useProgress()
  const title = titles[view]

  if (error || meta.error) {
    return (
      <StateMessage
        title={t(`unavailable${title}`)}
        body={meta.error ? common('savedProgressError') : t('loadError')}
        action={<Button onClick={meta.error ? meta.retry : retry}>{common('retry')}</Button>}
      />
    )
  }
  if (!tracks || !meta.ready) {
    return <StateMessage title={t(`loading${specialization ? 'Specialization' : title}`)} />
  }

  const [track] = tracks
  if (!track || (specialization && stageId && !track.stages.some(({ id }) => id === stageId))) {
    return <NotFoundPage />
  }

  const Page = pages[view]
  return <Page key={JSON.stringify([roadmapId, stageId, view])} track={track} stageId={stageId} specialization={specialization} />
}
