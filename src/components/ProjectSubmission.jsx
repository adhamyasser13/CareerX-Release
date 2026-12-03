import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useMessages } from '../context/LanguageContext.jsx'
import { Button } from './Button/Button.jsx'
import { accountSessionId, createAccountRpc } from '../lib/accountRpc.js'

export function ProjectSubmission({ trackId, stageId }) {
  const { session } = useAuth()
  return <ProjectForm key={session?.user?.id ?? 'guest'} session={session} trackId={trackId} stageId={stageId} />
}

function ProjectForm({ session, trackId, stageId }) {
  const { t } = useMessages('learning')
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [project, setProject] = useState(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const sessionId=session ? accountSessionId(session.access_token) : null
  useEffect(() => {
    if (!session) return undefined
    let active = true
    setLoading(true)
    setError(false)
    import('../lib/supabase/client.js').then(({ getSupabaseClient }) => createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId})('careerx_my_project', { p_roadmap: trackId, p_stage: stageId })).then(data => {
      if (!active) return
      setLoading(false)
      const item = data?.[0] ?? null
      setProject(item); setUrl(item?.project_url ?? ''); setNotes(item?.notes ?? '')
    }).catch(() => { if (active) { setLoading(false); setError(true) } })
    return () => { active = false }
  }, [session?.user?.id, sessionId, trackId, stageId, revision])
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(false)
    try {
      const { getSupabaseClient } = await import('../lib/supabase/client.js')
      const rpc=createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId})
      await rpc('careerx_submit_project', { p_roadmap: trackId, p_stage: stageId, p_url: url.trim(), p_notes: notes })
      setRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  if (!session) return <p><Link to="/auth">{t('projectSignIn')}</Link></p>
  if (loading) return <p role="status">{t('loadingStage')}</p>
  return <>
    {project ? <p role="status">{t(`projectStatuses.${project.status}`)}{project.feedback ? ` — ${project.feedback}` : ''}</p> : null}
    <form onSubmit={submit}>
      <label>{t('projectUrl')} <input type="url" required maxLength={2048} value={url} onChange={event => setUrl(event.target.value)} /></label>
      <label>{t('projectNotes')} <textarea maxLength={5000} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      {error ? <p role="alert">{t('projectError')}</p> : null}
      <Button type="submit" disabled={busy}>{t('projectSubmit')}</Button>
    </form>
  </>
}
