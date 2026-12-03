import { sortedStages, specializationResume } from './progress.js'
import { roadmapPath, stagePath } from './trackRoutes.js'

export function specializationAction(track, progress) {
  if (!track.stages.length) return null
  if (!Object.hasOwn(progress.tracks, track.id)) {
    return { to: stagePath(track.id, sortedStages(track)[0].id), label: 'Start learning' }
  }
  const target = specializationResume(track, progress)
  if (target.kind === 'review') return { to: roadmapPath(track.id), label: 'Review Roadmap' }
  const path = stagePath(track.id, target.stageId)
  return target.kind === 'quiz'
    ? { to: `${path}/quiz`, label: 'Resume quiz' }
    : { to: path, label: 'Continue learning' }
}
