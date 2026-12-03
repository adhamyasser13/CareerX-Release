import { getSpecialization } from '../lib/trackRoutes.js'
import { loadRoadmap } from './roadmaps.js'

export async function resolveSpecializationRoadmap({ parentTrackId, specializationSlug, stageId }) {
  const specialization = getSpecialization(parentTrackId, specializationSlug)
  if (!specialization) return { status: 'not-found' }
  if (specialization.status !== 'active') return { status: 'unavailable' }

  try {
    const track = await loadRoadmap(specialization.roadmapId)
    if (!track) return { status: 'unavailable' }
    const stage = stageId ? track.stages.find((item) => item.id === stageId) : null
    if (stageId && !stage) return { status: 'not-found' }
    return { status: 'ready', track, stage }
  } catch {
    return { status: 'unavailable' }
  }
}
