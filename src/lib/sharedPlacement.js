import { approvedSharedLessonId as localSharedLessonId } from '../data/sharedLessons.js'

// Server-loaded roadmaps carry the exact revision mapping; the checked-in
// registry remains the fallback for unconfigured guest/offline browsing.
export function approvedSharedLessonId(roadmapId, stage, video) {
  if (Object.hasOwn(video, 'serverSharedLessonId')) return video.serverSharedLessonId
  return localSharedLessonId(roadmapId, stage, video)
}
