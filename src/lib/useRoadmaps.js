import { useEffect, useState } from 'react'
import { loadRoadmap, RoadmapImportError } from '../api/roadmaps.js'
import { useAuth } from '../context/AuthContext.jsx'

export function useRoadmaps(ids) {
  const { session, status } = useAuth()
  const account = status === 'loading' ? 'loading' : session?.user?.id ?? 'guest'
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!ids || account === 'loading') return
    let current = true
    Promise.all(ids.split(',').map(loadRoadmap)).then(
      (tracks) => { if (current) setResult({ ids, attempt, account, tracks }) },
      (error) => { if (current) setResult({ ids, attempt, account, error }) },
    )
    return () => { current = false }
  }, [ids, attempt, account])

  const matching = result?.ids === ids && result.attempt === attempt && result.account === account ? result : null
  const retry = () => {
    // Browsers can cache a failed module import for the lifetime of the page.
    if (matching?.error instanceof RoadmapImportError) window.location.reload()
    else setAttempt((previous) => previous + 1)
  }
  return { tracks: ids ? matching?.tracks : [], error: matching?.error, retry }
}
