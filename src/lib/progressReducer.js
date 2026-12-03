import { approvedSharedLessonId } from './sharedPlacement.js'
import { areVideosComplete, isStageUnlocked, sortedStages } from './progress.js'
import { getSpecializationByRoadmapId } from './trackRoutes.js'

function ensureTrack(progress, track, firstStageId) {
  const existing = progress.tracks[track.id]
  if (existing) return existing
  return {
    ...(track.roadmapVersion && { roadmapVersion: track.roadmapVersion }),
    currentStageId: firstStageId,
    completedStageIds: [],
    stages: {},
  }
}

function ensureStage(trackState, stageId) {
  return (
    trackState.stages[stageId] ?? {
      completedVideoIds: [],
      quiz: { bestScore: 0, passed: false, attempts: 0 },
    }
  )
}

export function progressReducer(state, action) {
  if (action.type === 'retry') return { ...state, ready: false, error: null }
  if (action.type !== 'hydrate' && action.type !== 'fail' && (!state.ready || state.error)) return state

  switch (action.type) {
    case 'hydrate':
      return { ...state, progress: action.progress, ready: true, error: null }
    case 'fail':
      return { ...state, ready: true, error: action.error, reloadRequired: action.reloadRequired }
    case 'start-track': {
      const { track } = action
      if (state.progress.tracks[track.id]) return state
      const firstStageId = sortedStages(track)[0]?.id ?? null
      if (getSpecializationByRoadmapId(track.id) && (!firstStageId || action.stageId !== firstStageId)) return state
      const next = {
        ...state.progress,
        tracks: {
          ...state.progress.tracks,
          [track.id]: ensureTrack(state.progress, track, firstStageId),
        },
      }
      return { ...state, progress: next }
    }
    case 'complete-video': {
      const { track, videoId, stageId } = action
      const specialization = getSpecializationByRoadmapId(track.id)
      const stage = track.stages.find((item) => item.id === stageId)
      const video = stage && [...stage.videos, ...(stage.optionalVideos ?? [])].find((item) => item.id === videoId)
      if (specialization && (!video || !state.progress.tracks[track.id]
        || !isStageUnlocked(track, state.progress, stageId))) return state
      const sharedId = video ? approvedSharedLessonId(track.id, stage, video) : null
      const trackState = ensureTrack(state.progress, track, sortedStages(track)[0]?.id)
      const stageState = ensureStage(trackState, stageId)
      const locallyComplete = stageState.completedVideoIds.includes(videoId)
      if (locallyComplete && (!sharedId || state.progress.sharedLessons?.[sharedId] === true)) return state

      const next = {
        ...state.progress,
        ...(sharedId && { sharedLessons: { ...state.progress.sharedLessons, [sharedId]: true } }),
        tracks: {
          ...state.progress.tracks,
          [track.id]: {
            ...trackState,
            currentStageId: trackState.currentStageId ?? stageId,
            stages: {
              ...trackState.stages,
              [stageId]: {
                ...stageState,
                completedVideoIds: locallyComplete ? stageState.completedVideoIds : [...stageState.completedVideoIds, videoId],
              },
            },
          },
        },
      }
      return { ...state, progress: next }
    }
    case 'submit-quiz': {
      const { track, stageId, score } = action
      const specialization = getSpecializationByRoadmapId(track.id)
      const stages = sortedStages(track)
      const currentIndex = stages.findIndex((stage) => stage.id === stageId)
      const quiz = stages[currentIndex]?.quiz
      if (specialization && (!state.progress.tracks[track.id] || !quiz?.questions?.length
        || !Number.isInteger(score) || score < 0 || score > 100
        || !isStageUnlocked(track, state.progress, stageId)
        || !areVideosComplete(track, state.progress, stageId))) return state
      const passed = specialization ? score >= quiz.passingScore : action.passed
      const trackState = ensureTrack(state.progress, track, stages[0]?.id)
      const stageState = ensureStage(trackState, stageId)
      const completedStageIds = new Set(trackState.completedStageIds)
      if (passed) completedStageIds.add(stageId)

      const nextStage = passed ? stages[currentIndex + 1] : stages[currentIndex]

      const next = {
        ...state.progress,
        tracks: {
          ...state.progress.tracks,
          [track.id]: {
            ...trackState,
            currentStageId: nextStage?.id ?? stageId,
            completedStageIds: [...completedStageIds],
            stages: {
              ...trackState.stages,
              [stageId]: {
                ...stageState,
                quiz: {
                  bestScore: Math.max(stageState.quiz.bestScore, score),
                  passed: stageState.quiz.passed || passed,
                  attempts: stageState.quiz.attempts + 1,
                },
              },
            },
          },
        },
      }
      return { ...state, progress: next }
    }
    default:
      return state
  }
}
