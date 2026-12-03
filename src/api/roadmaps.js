import { mainTracks, refreshPublishedCatalog } from '../lib/catalogRuntime.js'
import { getSpecialization, specializationEntries } from '../lib/trackRoutes.js'
import { resolveTrack } from '../lib/video.js'
import { createRoadmapLoader } from './createRoadmapLoader.js'
import publicModules from 'virtual:careerx-roadmaps'

export class RoadmapImportError extends Error {}

function register(id, importer) {
  importers.set(id, async () => {
    try {
      return (await importer()).default
    } catch (cause) {
      throw new RoadmapImportError(`Could not import roadmap: ${id}`, { cause })
    }
  })
}

const standardModules = publicModules
const specializationModules = publicModules
const importers = new Map()

for (const track of mainTracks) {
  const id = track.roadmapId ?? track.legacyRoadmapId
  register(id, standardModules[`../data/tracks/${id}.json`])
}
const localSpecializations = specializationEntries()
for (const { roadmapId } of localSpecializations) {
  register(roadmapId, specializationModules[`../data/specialization-roadmaps/${roadmapId}.json`])
}

const load = createRoadmapLoader(importers, (data, id) => {
  if (data?.id !== id || !Array.isArray(data.stages) || !data.stages.length) {
    throw new Error(`Invalid roadmap: ${id}`)
  }
  const track = resolveTrack(data)
  if (specializationEntries().some(({ roadmapId }) => roadmapId === id)) validateSpecialization(track)
  return track
})

export async function loadRoadmap(id) {
  let specialization = specializationEntries().find(({ roadmapId }) => roadmapId === id)
  let known = mainTracks.some(track => (track.roadmapId ?? track.legacyRoadmapId) === id) || Boolean(specialization)
  // Account progress may hydrate before the database-backed catalog has loaded.
  // Resolve the catalog before treating an unfamiliar enrolled roadmap as missing.
  if (!known && !import.meta.env.SSR && import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
    await refreshPublishedCatalog()
    specialization = specializationEntries().find(({ roadmapId }) => roadmapId === id)
    known = mainTracks.some(track => (track.roadmapId ?? track.legacyRoadmapId) === id) || Boolean(specialization)
  }
  if (specialization && getSpecialization(specialization.parentTrackId, specialization.slug)?.status !== 'active') {
    return null
  }
  if (!known) return null
  if (import.meta.env.SSR || !import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) return load(id)
  return loadPublishedRoadmap(id)
}

async function loadPublishedRoadmap(id) {
  const { getSupabaseClient } = await import('../lib/supabase/client.js')
  const client = getSupabaseClient()
  const { data: { session }, error: authError } = await client.auth.getSession()
  if (authError) throw authError
  const [result, placements] = await Promise.all([
    session
      ? client.rpc('careerx_roadmap_for_user', { p_roadmap: id })
      : client.from('careerx_roadmaps').select('payload').eq('id', id).limit(1),
    client.rpc('careerx_shared_placements', { p_roadmap: id }),
  ])
  if (result.error || placements.error) throw result.error ?? placements.error
  const data = result.data?.[0]?.payload
  if (!data || data.id !== id || !Array.isArray(data.stages) || !data.stages.length) throw new Error('Published roadmap unavailable')
  const track = resolveTrack(data)
  const mappings = new Map(placements.data.map(item => [JSON.stringify([item.stage_id,item.video_id]),item.shared_id]))
  for (const stage of track.stages) for (const video of [...stage.videos, ...(stage.optionalVideos ?? [])]) {
    // Always override content-provided values with the server's revision map.
    video.serverSharedLessonId = mappings.get(JSON.stringify([stage.id,video.id])) ?? null
  }
  if (specializationEntries().some(({ roadmapId }) => roadmapId === id)) validateSpecialization(track)
  return track
}

export function validateSpecialization(track) {
  const stageIds = new Set()
  const orders = new Set()
  for (const stage of track.stages) {
    const lessons = [...stage.videos, ...(stage.optionalVideos ?? [])]
    if (!stage.id || stageIds.has(stage.id) || !Number.isInteger(stage.order)
      || stage.order < 1 || orders.has(stage.order) || !stage.videos.length
      || new Set(lessons.map((video) => video.id)).size !== lessons.length
      || !Number.isInteger(stage.quiz?.passingScore) || stage.quiz.passingScore < 0 || stage.quiz.passingScore > 100
      || !stage.quiz?.questions?.length || !stage.project) {
      throw new Error(`Invalid specialization roadmap: ${track.id}`)
    }
    stageIds.add(stage.id)
    orders.add(stage.order)
  }
}
