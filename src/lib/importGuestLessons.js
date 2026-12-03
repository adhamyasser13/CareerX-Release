import { AccountRequestError } from './accountRpc.js'
import { parseYoutubeId } from './video.js'
export { AccountSessionError as GuestImportSessionError, createAccountRpc as createGuestImportRpc } from './accountRpc.js'

// Copy only recognized lesson completions. Local quiz results are never trusted.
// Callers supply account-bound RPC functions; the original snapshot is untouched.

export async function importGuestLessons(snapshot, readRoadmap, completeVideo) {
  if (!snapshot || typeof snapshot.tracks !== 'object' || !snapshot.tracks || Array.isArray(snapshot.tracks)) throw new Error('Invalid guest progress')
  let imported = 0, skipped = 0, processed = 0
  const entries = Object.entries(snapshot.tracks)
  if (entries.length > 100) throw new Error('Guest progress exceeds limits')
  for (const [id, saved] of entries) {
    if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(id) || !saved?.stages || typeof saved.stages !== 'object' || Array.isArray(saved.stages)) { skipped++; continue }
    const track = await readRoadmap(id)
    if (!track || track.id !== id || !Array.isArray(track.stages)) { skipped++; continue }
    for (const stage of [...track.stages].sort((a,b) => a.order-b.order)) {
      const ids = saved.stages[stage.id]?.completedVideoIds
      if (!Array.isArray(ids)) continue
      const selected = new Set(ids.filter(value => typeof value === 'string'))
      const videos = [...(stage.videos ?? []),...(stage.optionalVideos ?? [])]
      const effectiveYoutubeId = video => parseYoutubeId(video.youtubeUrl) || parseYoutubeId(video.youtubeId)
      const youtubeCounts = new Map()
      for (const video of videos) { const id=effectiveYoutubeId(video); if (id) youtubeCounts.set(id,(youtubeCounts.get(id) ?? 0)+1) }
      for (const video of videos) {
        // A legacy YouTube ID is safe only when it identifies one lesson in
        // this stage. Use the same URL-first identity as the player.
        const youtubeId=effectiveYoutubeId(video)
        if (!selected.has(video.id) && !(youtubeId && youtubeCounts.get(youtubeId)===1 && selected.has(youtubeId))) continue
        if (++processed > 5000) throw new Error('Guest progress exceeds limits')
        try { await completeVideo(id,stage.id,video.id); imported++ } catch (error) {
          // Only the server's explicit progression or stale-lesson denial is
          // skippable. Authorization and transient failures must be retried.
          if (!(error instanceof AccountRequestError && error.status === 403 && error.code === '42501' && ['Stage unavailable','Lesson unavailable'].includes(error.providerMessage))) throw error
          skipped++
        }
      }
    }
  }
  return { imported, skipped }
}
