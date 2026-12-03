import { emptyProgress, isStageComplete, nextOpenStage } from '../lib/progress.js'
import { loadRoadmap } from './roadmaps.js'
import { mainTracks } from '../lib/catalogRuntime.js'

const STORAGE_KEY = 'careerx:progress:v1'
const DISCOVERY_KEY = 'careerx:discovery:v1'
const FRONTEND_MIGRATION_ID = 'frontend-roadmap-seven-stage-v1'
const FRONTEND_MIGRATION_KEY = 'careerx:migration:frontend-roadmap-seven-stage-v1'
const FRONTEND_LEGACY_SNAPSHOT_KEY = 'careerx:progress:frontend-legacy:v1'
const SOFTWARE_ENGINEERING_ROADMAP_VERSION = 'software-engineering-roadmap-ten-stage-v2'
const SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID = 'software-engineering-roadmap-eleven-stage-v1'
const SOFTWARE_ENGINEERING_MIGRATION_KEY = `careerx:migration:${SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID}`
const SOFTWARE_ENGINEERING_LEGACY_SNAPSHOT_KEY = 'careerx:progress:software-engineering-legacy:v1'
const APPROVED_ROADMAP_MIGRATIONS = {
  'ui-ux': 'ui-ux-approved-curriculum-v1',
  'mobile-flutter': 'mobile-flutter-approved-curriculum-v1',
}

let discoveryCache
let progressCache
let progressRequest
let pendingSoftwareEngineeringSnapshot
const pendingRoadmapSnapshots = new Map()

function delay(value) {
  return Promise.resolve(value)
}

export function getTracks() {
  return delay(mainTracks)
}

export const getTrack = loadRoadmap

export async function getDiscoveryQuestions() {
  if (!discoveryCache) {
    discoveryCache = (await import('../data/discovery.json')).default
  }
  return discoveryCache
}

export function getProgress() {
  if (progressRequest) return progressRequest
  if (progressCache) return delay(progressCache)
  progressRequest = hydrateProgress().finally(() => { progressRequest = undefined })
  return progressRequest
}

async function hydrateProgress() {

  const raw = localStorage.getItem(STORAGE_KEY)
  const loaded = raw === null ? emptyProgress() : JSON.parse(raw)
  if (!loaded?.tracks || typeof loaded.tracks !== 'object' || Array.isArray(loaded.tracks)) {
    throw new Error('Saved progress is invalid.')
  }
  const tracks = loaded.tracks
  const frontend = tracks.frontend
  const dependencies = []
  if (frontend && frontend.roadmapVersion !== FRONTEND_MIGRATION_ID
    && localStorage.getItem(FRONTEND_MIGRATION_KEY) !== FRONTEND_MIGRATION_ID) {
    dependencies.push('frontend')
  }
  const software = tracks['software-engineering']
  if (software && software.roadmapVersion !== SOFTWARE_ENGINEERING_ROADMAP_VERSION) {
    dependencies.push('software-engineering')
  }
  for (const [id, version] of Object.entries(APPROVED_ROADMAP_MIGRATIONS)) {
    if (tracks[id] && tracks[id].roadmapVersion !== version) dependencies.push(id)
  }

  // Resolve every dependency before any migration can write a snapshot or progress.
  const roadmaps = new Map(await Promise.all(dependencies.map(async (id) => {
    const roadmap = await loadRoadmap(id)
    if (!roadmap) throw new Error(`Missing migration roadmap: ${id}`)
    return [id, roadmap]
  })))
  // Another tab may have saved progress while the migration chunks were loading.
  if (localStorage.getItem(STORAGE_KEY) !== raw) return hydrateProgress()

  const migrated = migrateFrontendProgress(loaded, roadmaps.get('frontend'))
  const softwareMigrated = migrateSoftwareEngineeringProgress(migrated, roadmaps.get('software-engineering'))
  progressCache = migrateApprovedRoadmaps(softwareMigrated, roadmaps)
  return progressCache
}

function migrateFrontendProgress(progress, frontend) {
  try {
    if (localStorage.getItem(FRONTEND_MIGRATION_KEY) === FRONTEND_MIGRATION_ID) {
      return progress
    }

    const previousFrontend = progress.tracks.frontend
    if (!previousFrontend) {
      localStorage.setItem(FRONTEND_MIGRATION_KEY, FRONTEND_MIGRATION_ID)
      return progress
    }

    // The data marker makes retries safe if writing the separate migration key fails.
    if (previousFrontend.roadmapVersion === FRONTEND_MIGRATION_ID) {
      localStorage.setItem(FRONTEND_MIGRATION_KEY, FRONTEND_MIGRATION_ID)
      return progress
    }

    if (!localStorage.getItem(FRONTEND_LEGACY_SNAPSHOT_KEY)) {
      localStorage.setItem(
        FRONTEND_LEGACY_SNAPSHOT_KEY,
        JSON.stringify({
          migrationId: FRONTEND_MIGRATION_ID,
          savedAt: new Date().toISOString(),
          frontend: previousFrontend,
        }),
      )
    }

    const firstStageId = frontend?.stages?.[0]?.id ?? null
    const migrated = {
      ...progress,
      tracks: {
        ...progress.tracks,
        frontend: {
          roadmapVersion: FRONTEND_MIGRATION_ID,
          currentStageId: firstStageId,
          completedStageIds: [],
          stages: {},
        },
      },
    }

    // Snapshot first, then persist the new state, then mark completion.
    // If interrupted, the snapshot is retained and this transformation can be retried.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
    try {
      localStorage.setItem(FRONTEND_MIGRATION_KEY, FRONTEND_MIGRATION_ID)
    } catch {
      // The roadmapVersion field in the migrated track makes the next retry a no-op.
    }
    return migrated
  } catch {
    // If storage is unavailable or the legacy snapshot cannot be written, keep
    // the existing progress intact and allow a later load to retry migration.
    return progress
  }
}

function migrateSoftwareEngineeringProgress(progress, track) {
  const previous = progress.tracks['software-engineering']
  if (!previous) return progress
  if (previous.roadmapVersion === SOFTWARE_ENGINEERING_ROADMAP_VERSION) {
    markSoftwareEngineeringMigration()
    return progress
  }
  if (previous.roadmapVersion === SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID) {
    const stages = { ...previous.stages }
    delete stages['cs-fundamentals']
    const updated = { ...previous, roadmapVersion: track.roadmapVersion, stages }
    const migrated = {
      ...progress,
      tracks: { ...progress.tracks, [track.id]: updated },
    }
    updated.completedStageIds = track.stages
      .filter(({ id }) => isStageComplete(track, migrated, id))
      .map(({ id }) => id)
    updated.currentStageId = nextOpenStage(track, migrated)?.id ?? null
    saveProgress(migrated)
    return migrated
  }

  pendingSoftwareEngineeringSnapshot = {
    migrationId: SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID,
    savedAt: new Date().toISOString(),
    'software-engineering': previous,
  }
  const migrated = {
    ...progress,
    tracks: {
      ...progress.tracks,
      'software-engineering': {
        roadmapVersion: track.roadmapVersion,
        currentStageId: track.stages[0].id,
        completedStageIds: [],
        stages: {},
      },
    },
  }
  saveProgress(migrated)
  return migrated
}

function migrateApprovedRoadmaps(progress, roadmaps) {
  const tracks = { ...progress.tracks }
  let changed = false

  for (const [trackId, version] of Object.entries(APPROVED_ROADMAP_MIGRATIONS)) {
    const previous = tracks[trackId]
    if (!previous) continue

    if (previous.roadmapVersion === version) {
      markApprovedRoadmapMigration(version)
      continue
    }

    const track = roadmaps.get(trackId)
    if (track?.roadmapVersion !== version) continue

    pendingRoadmapSnapshots.set(trackId, {
      migrationId: version,
      savedAt: new Date().toISOString(),
      [trackId]: previous,
    })

    // The approved catalogs have no canonical video overlap or equivalent assessments.
    tracks[trackId] = {
      roadmapVersion: version,
      currentStageId: nextOpenStage(track, { tracks: {} })?.id ?? null,
      completedStageIds: [],
      stages: {},
    }
    changed = true
  }

  if (!changed) return progress
  const migrated = { ...progress, tracks }
  saveProgress(migrated)
  return migrated
}

function markApprovedRoadmapMigration(version) {
  try {
    const key = `careerx:migration:${version}`
    if (localStorage.getItem(key) !== version) localStorage.setItem(key, version)
  } catch {
    // The embedded version makes it safe to retry only the marker on reload.
  }
}

function markSoftwareEngineeringMigration() {
  try {
    if (localStorage.getItem(SOFTWARE_ENGINEERING_MIGRATION_KEY) !== SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID) {
      localStorage.setItem(SOFTWARE_ENGINEERING_MIGRATION_KEY, SOFTWARE_ENGINEERING_LEGACY_MIGRATION_ID)
    }
  } catch {
    // The persisted roadmap version guards against a repeat migration.
  }
}

export function saveProgress(progress) {
  progressCache = progress
  try {
    const snapshot = pendingSoftwareEngineeringSnapshot
    // If a write fails, keep the snapshot pending so the next save retries it first.
    if (snapshot && !localStorage.getItem(SOFTWARE_ENGINEERING_LEGACY_SNAPSHOT_KEY)) {
      localStorage.setItem(SOFTWARE_ENGINEERING_LEGACY_SNAPSHOT_KEY, JSON.stringify(snapshot))
    }
    for (const [trackId, roadmapSnapshot] of pendingRoadmapSnapshots) {
      const key = `careerx:progress:${trackId}-legacy:v1`
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(roadmapSnapshot))
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
    if (snapshot) {
      pendingSoftwareEngineeringSnapshot = undefined
      markSoftwareEngineeringMigration()
    }
    for (const { migrationId } of pendingRoadmapSnapshots.values()) {
      markApprovedRoadmapMigration(migrationId)
    }
    pendingRoadmapSnapshots.clear()
  } catch {
    // Private mode or quota — keep the in-memory copy.
  }
  return delay(progress)
}

export function saveDiscoveryResult(result) {
  try {
    sessionStorage.setItem(DISCOVERY_KEY, JSON.stringify(result))
  } catch {
    // ignore
  }
  return delay(result)
}

export function getDiscoveryResult() {
  try {
    const raw = sessionStorage.getItem(DISCOVERY_KEY)
    return delay(raw ? JSON.parse(raw) : null)
  } catch {
    return delay(null)
  }
}
