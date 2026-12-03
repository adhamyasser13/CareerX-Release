import { mainTracks } from './catalogRuntime.js'

export const specializationRoute = '/tracks/:parentTrackId/specializations/:specializationSlug'

export function getMainTrack(id) {
  return mainTracks.find((track) => track.id === id)
}

export function getSpecialization(parentTrackId, slug) {
  return getMainTrack(parentTrackId)?.specializations?.find((item) => item.slug === slug)
}

export function specializationEntries() {
  return mainTracks.flatMap((track) => (track.specializations ?? []).map((specialization) => ({
    parentTrackId: track.id,
    ...specialization,
  })))
}

export function getSpecializationByRoadmapId(id) {
  return specializationEntries().find(({ roadmapId }) => roadmapId === id)
}

export function startedSpecializations(progress) {
  return specializationEntries().filter((item) =>
    item.status === 'active' && Object.hasOwn(progress.tracks, item.roadmapId),
  )
}

export function trackPath(trackId) {
  return `/tracks/${trackId}`
}

export function roadmapPath(roadmapId) {
  const specialization = getSpecializationByRoadmapId(roadmapId)
  if (specialization) return specializationPath(specialization.parentTrackId, specialization.slug)
  const legacy = mainTracks.find((track) => track.legacyRoadmapId === roadmapId)
  return legacy ? `${trackPath(legacy.id)}/legacy` : trackPath(roadmapId)
}

export function stagePath(roadmapId, stageId) {
  const base = getSpecializationByRoadmapId(roadmapId) ? roadmapPath(roadmapId) : trackPath(roadmapId)
  return `${base}/stages/${stageId}`
}

export function specializationPath(parentTrackId, slug) {
  return `${trackPath(parentTrackId)}/specializations/${slug}`
}
