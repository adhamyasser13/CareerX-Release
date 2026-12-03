import { createContext, use, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { getProgress, getTrack, saveProgress } from '../api/api.js'
import { RoadmapImportError } from '../api/roadmaps.js'
import { emptyProgress, getStageProgress, getTrackProgress } from '../lib/progress.js'
import { progressReducer } from '../lib/progressReducer.js'
import { accountSessionId, createAccountRpc } from '../lib/accountRpc.js'
import { createHydrationGate } from '../lib/hydrationGate.js'
import { useAuth } from './AuthContext.jsx'

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const { session, status } = useAuth()
  const accountId = session?.user?.id
  const sessionId = session ? accountSessionId(session.access_token) : null
  const [state, dispatch] = useReducer(progressReducer, {
    progress: emptyProgress(),
    ready: false,
    error: null,
  })

  const [attempt, setAttempt] = useState(0)
  const hydrationGate = useRef(createHydrationGate())
  const stateRef = useRef(state)
  stateRef.current = state
  const refresh = useCallback(() => {
    hydrationGate.current.invalidate()
    dispatch({ type: 'retry' })
    setAttempt(previous => previous + 1)
  }, [])
  const retry = useCallback(() => {
    if (state.reloadRequired) {
      window.location.reload()
      return
    }
    refresh()
  }, [state.reloadRequired, refresh])

  useEffect(() => {
    let cancelled = false
    if (status === 'loading') return () => { cancelled = true }
    const generation=hydrationGate.current.start()
    const load = async () => {
      if (!session) return getProgress()
      const { getSupabaseClient } = await import('../lib/supabase/client.js')
      const client = getSupabaseClient()
      const [enrollments, shared] = await Promise.all([
        client.rpc('careerx_my_enrollments'), client.rpc('careerx_my_shared_lessons'),
      ])
      if (enrollments.error || shared.error) throw new Error('Progress unavailable')
      const progress = { tracks: {}, sharedLessons: Object.fromEntries(shared.data.map(({ shared_id }) => [shared_id, true])) }
      await Promise.all(enrollments.data.map(async ({ roadmap_id }) => {
        const [track, response] = await Promise.all([getTrack(roadmap_id), client.rpc('careerx_my_progress', { p_roadmap: roadmap_id })])
        if (!track || response.error) throw new Error('Progress unavailable')
        const stages = Object.fromEntries(response.data.map((row) => [row.stage_id, {
          completedVideoIds: row.completed_video_ids,
          quiz: { bestScore: row.best_score, passed: row.passed, attempts: Number(row.attempts) },
        }]))
        const completedStageIds = response.data.filter((row) => row.passed).map((row) => row.stage_id)
        const currentStageId = track.stages.find((stage) => !completedStageIds.includes(stage.id))?.id ?? track.stages.at(-1)?.id
        progress.tracks[roadmap_id] = { roadmapVersion: track.roadmapVersion, currentStageId, completedStageIds, stages }
      }))
      return progress
    }
    load().then((progress) => {
      if (!cancelled && hydrationGate.current.finish(generation)) dispatch({ type: 'hydrate', progress })
    }).catch((error) => {
      if (!cancelled && hydrationGate.current.finish(generation)) dispatch({ type: 'fail', error: 'saved-progress-unavailable', reloadRequired: error instanceof RoadmapImportError })
    })
    return () => {
      cancelled = true
    }
  }, [attempt, accountId, sessionId, status])

  useEffect(() => {
    if (!state.ready || state.error || session) return
    saveProgress(state.progress)
  }, [state.progress, state.ready, state.error, session])

  const actions = useMemo(
    () => {
      const accountRpc=async (name,body) => {
        const {getSupabaseClient}=await import('../lib/supabase/client.js')
        return createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:accountId,sessionId})(name,body)
      }
      const refreshIfLoading = () => {
        if (session && (hydrationGate.current.isPending() || !stateRef.current.ready || stateRef.current.error)) { refresh(); return true }
        return false
      }
      return ({
      async startTrack(track, stageId) {
        if (session) {
          try { await accountRpc('careerx_start_roadmap', { p_roadmap: track.id, p_stage: stageId }) }
          catch { dispatch({ type: 'fail', error: 'saved-progress-unavailable' }); return }
        }
        if (refreshIfLoading()) return
        dispatch({ type: 'start-track', track, stageId })
      },
      async completeVideo({ track, stageId, videoId }) {
        if (session) {
          try { await accountRpc('careerx_complete_video', { p_roadmap: track.id, p_stage: stageId, p_video: videoId }) }
          catch { dispatch({ type: 'fail', error: 'saved-progress-unavailable' }); return false }
        }
        if (refreshIfLoading()) return true
        dispatch({ type: 'complete-video', track, stageId, videoId })
        return true
      },
      async submitQuiz({ track, stageId, score, passed }) {
        if (refreshIfLoading()) return
        dispatch({ type: 'submit-quiz', track, stageId, score, passed })
      },
      async loadTrack(trackId) {
        return getTrack(trackId)
      },
    })},
    [accountId, sessionId, refresh],
  )

  const value = useMemo(
    () => ({
      state: {
        progress: state.progress,
        getTrackProgress: (trackId) => getTrackProgress(state.progress, trackId),
        getStageProgress: (trackId, stageId) => getStageProgress(state.progress, trackId, stageId),
      },
      actions,
      meta: { ready: state.ready, error: state.error, retry },
    }),
    [actions, retry, state],
  )

  return <ProgressContext value={value}>{children}</ProgressContext>
}

export function useProgress() {
  const value = use(ProgressContext)
  if (!value) {
    throw new Error('useProgress must be used inside ProgressProvider')
  }
  return value
}
