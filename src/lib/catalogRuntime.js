import { useEffect, useSyncExternalStore } from 'react'
import { mainTracks as approvedCatalog } from '../data/catalog.js'
import { validCatalogHierarchy } from './catalogHierarchy.js'

// Keep the checked-in approved catalog available when the backend is absent.
export let mainTracks = approvedCatalog
let revision = 0
let request
const listeners = new Set()
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
const snapshot = () => revision

export function validatePublishedCatalog(items) {
  if (!Array.isArray(items) || !items.length || items.length > 100) return false
  const tracks = new Set(), roadmaps = new Set()
  for (const track of items) {
    if (!track || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(track.id) || tracks.has(track.id) || typeof track.title !== 'string' || typeof track.description !== 'string' || !Number.isInteger(track.stageCount)) return false
    tracks.add(track.id)
    const id = track.kind === 'roadmap' ? track.roadmapId : track.kind === 'category' ? track.legacyRoadmapId : null
    if (id !== track.id || roadmaps.has(id)) return false
    roadmaps.add(id)
    if (track.kind === 'category') {
      if (!Array.isArray(track.specializations)) return false
      const slugs = new Set()
      for (const item of track.specializations) {
        if (!item || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(item.slug) || slugs.has(item.slug) || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(item.roadmapId) || roadmaps.has(item.roadmapId) || typeof item.title !== 'string' || !['active','inactive'].includes(item.status)) return false
        slugs.add(item.slug); roadmaps.add(item.roadmapId)
      }
      if (!validCatalogHierarchy(track.specializations)) return false
    }
  }
  return true
}

export async function refreshPublishedCatalog(force = false) {
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) return
  if (request && !force) return request
  if (request) await request.catch(() => {})
  request = (async () => {
    const { getSupabaseClient } = await import('./supabase/client.js')
    const { data,error } = await getSupabaseClient().from('careerx_content_documents').select('payload').eq('id','catalog').single()
    if (error || !validatePublishedCatalog(data?.payload)) throw new Error('Published catalog unavailable')
    mainTracks = data.payload; revision++
    for (const listener of listeners) listener()
  })().finally(() => { request = undefined })
  return request
}

export function usePublishedCatalog() {
  useSyncExternalStore(subscribe,snapshot,snapshot)
  useEffect(() => { void refreshPublishedCatalog().catch(() => {}) }, [])
  return mainTracks
}
