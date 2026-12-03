import { mainTracks } from '../data/catalog.js'
import { specializationEntries } from './trackRoutes.js'
import { parseYoutubeId } from './video.js'

export const activeSpecializations = specializationEntries().filter(({ status }) => status === 'active')

export const curriculumSources = [
  ...mainTracks.map(({ roadmapId, legacyRoadmapId }) => `tracks/${roadmapId ?? legacyRoadmapId}.json`),
  ...activeSpecializations.map(({ roadmapId }) => `specialization-roadmaps/${roadmapId}.json`),
]

export function summarizeCurriculum(roadmaps) {
  const videos = new Map()
  let stages = 0
  let questions = 0
  let projects = 0

  for (const roadmap of roadmaps) {
    for (const stage of roadmap.stages) {
      stages += 1
      questions += stage.quiz?.questions?.length ?? 0
      projects += Number(Boolean(stage.project))

      for (const [index, video] of stage.videos.entries()) {
        const identity = parseYoutubeId(video.youtubeUrl) || parseYoutubeId(video.youtubeId)
          || video.sharedLessonId || `${roadmap.id}/${stage.id}/${video.id ?? index}`
        const seconds = video.durationSeconds ?? (video.durationMin ?? 0) * 60
        videos.set(identity, Math.max(videos.get(identity) ?? 0, seconds))
      }
    }
  }

  const durationSeconds = [...videos.values()].reduce((total, seconds) => total + seconds, 0)
  return { stages, videos: videos.size, questions, projects, durationSeconds }
}
