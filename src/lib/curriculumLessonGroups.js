// Move the existing object so its identity, metadata and shared placement remain intact.
export function moveLessonGroup(stage, source, index) {
  if (!['videos','optionalVideos'].includes(source)) return false
  const lessons=stage?.[source]
  if (!Array.isArray(lessons) || !Number.isInteger(index) || index<0 || index>=lessons.length) return false
  if (source==='videos' && lessons.length<=1) return false
  const destination=source==='videos'?'optionalVideos':'videos'
  if (stage[destination] != null && !Array.isArray(stage[destination])) return false
  stage[destination] ??= []
  stage[destination].push(lessons.splice(index,1)[0])
  return true
}
