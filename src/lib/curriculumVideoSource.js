import { parseYoutubeId } from './video.js'

const validId = value => /^[A-Za-z0-9_-]{11}$/.test(value)

// Keep the two structured fields consistent when a complete source is entered.
// Partial edits remain visible so the administrator can finish typing.
export function setLessonYoutubeUrl(lesson, value) {
  lesson.youtubeUrl = value
  const id = parseYoutubeId(value)
  if (validId(id)) lesson.youtubeId = id
}

export function setLessonYoutubeId(lesson, value) {
  lesson.youtubeId = value
  if (validId(value) && lesson.youtubeUrl) lesson.youtubeUrl = `https://www.youtube.com/watch?v=${value}`
}
