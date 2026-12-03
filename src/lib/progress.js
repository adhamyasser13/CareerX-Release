import { isVideoComplete } from './video.js'
import { approvedSharedLessonId } from './sharedPlacement.js'
import { getSpecializationByRoadmapId } from './trackRoutes.js'

export function emptyProgress() {
  return { tracks: {} }
}

export function sortedStages(track) {
  return [...track.stages].sort((a, b) => a.order - b.order)
}

export function getTrackProgress(progress, trackId) {
  return progress.tracks[trackId] ?? {
    currentStageId: null,
    completedStageIds: [],
    stages: {},
  }
}

export function getStageProgress(progress, trackId, stageId) {
  return getTrackProgress(progress, trackId).stages[stageId] ?? {
    completedVideoIds: [],
    quiz: { bestScore: 0, passed: false, attempts: 0 },
  }
}

export function isStageComplete(track, progress, stageId) {
  const stage = track.stages.find((item) => item.id === stageId)
  if (!stage) return false
  const stageProgress = getStageProgress(progress, track.id, stageId)
  return areVideosComplete(track, progress, stageId) && Boolean(stageProgress.quiz.passed)
}

export function isLessonComplete(track, progress, stage, video) {
  const local = getStageProgress(progress, track.id, stage.id)
  const sharedId = approvedSharedLessonId(track.id, stage, video)
  return isVideoComplete(local, video)
    || Boolean(sharedId && progress.sharedLessons?.[sharedId] === true)
}

export function isStageUnlocked(track, progress, stageId) {
  const stages = sortedStages(track)
  const index = stages.findIndex((stage) => stage.id === stageId)
  if (getSpecializationByRoadmapId(track.id)) {
    return index >= 0 && stages.slice(0, index).every((stage) => isStageComplete(track, progress, stage.id))
  }
  if (index <= 0) return true
  return isStageComplete(track, progress, stages[index - 1].id)
}

export function areVideosComplete(track, progress, stageId) {
  const stage = track.stages.find((item) => item.id === stageId)
  if (!stage) return false
  if (getSpecializationByRoadmapId(track.id) && !stage.videos.length) return false
  return stage.videos.every((video) => isLessonComplete(track, progress, stage, video))
}

export function trackPercent(track, progress) {
  if (!track.stages.length) return 0
  const done = track.stages.filter((stage) =>
    isStageComplete(track, progress, stage.id),
  ).length
  return Math.round((done / track.stages.length) * 100)
}

export function nextOpenStage(track, progress) {
  const stages = sortedStages(track)
  return (
    stages.find((stage) => !isStageComplete(track, progress, stage.id) && isStageUnlocked(track, progress, stage.id)) ??
    stages[stages.length - 1]
  )
}

export function stageStatus(track, progress, stageId) {
  if (getSpecializationByRoadmapId(track.id) && !isStageUnlocked(track, progress, stageId)) return 'locked'
  if (isStageComplete(track, progress, stageId)) return 'completed'
  if (isStageUnlocked(track, progress, stageId)) return 'in-progress'
  return 'locked'
}

export function specializationResume(track, progress) {
  const stage = sortedStages(track).find((item) => !isStageComplete(track, progress, item.id))
  if (!stage) return { kind: track.stages.length ? 'review' : 'unavailable' }
  const video = stage.videos.find((item) => !isLessonComplete(track, progress, stage, item))
  return video ? { kind: 'video', stageId: stage.id, videoId: video.id }
    : { kind: 'quiz', stageId: stage.id }
}

export function quizResult(correct, total, passingScore) {
  const score = Math.round((correct / total) * 100)
  return { score, passed: score >= passingScore, correct }
}
