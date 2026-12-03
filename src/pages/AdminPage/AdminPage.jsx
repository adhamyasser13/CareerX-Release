import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { formatDate, formatNumber } from '../../i18n/format.js'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import { CurriculumMetadata } from './CurriculumMetadata.jsx'
import { RoadmapReport } from './RoadmapReport.jsx'
import { CatalogEditor } from './CatalogEditor.jsx'
import { checkAdminAccess, createAccessMonitor } from './accessMonitor.js'
import { accountSessionId, createAccountRpc } from '../../lib/accountRpc.js'
import styles from './AdminPage.module.css'

export default function AdminPage() {
  const { status, session, event } = useAuth()
  const identity=session ? `${session.user.id}:${accountSessionId(session.access_token) ?? 'invalid'}` : 'anonymous'
  return <AdminDashboard key={identity} status={status} session={session} event={event} />
}

function AdminDashboard({ status, session, event }) {
  const { t } = useMessages('admin')
  const { language } = useLanguage()
  const sessionId=session ? accountSessionId(session.access_token) : null
  const [access, setAccess] = useState({ state:'loading' })
  const [accounts,setAccounts] = useState([])
  const [events,setEvents] = useState([])
  const [totals,setTotals] = useState(null)
  const [learningTotals,setLearningTotals] = useState(null)
  const [projects,setProjects] = useState([])
  const [projectFeedback,setProjectFeedback] = useState({})
  const [projectOffset,setProjectOffset] = useState(0)
  const [offset,setOffset] = useState(0)
  const [selection,setSelection] = useState({})
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(false)
  const [notice,setNotice] = useState(false)
  const [revision,setRevision] = useState(0)
  const [dataLoading,setDataLoading] = useState(true)
  const [curriculumDirty,setCurriculumDirty] = useState(false)
  const [catalogDirty,setCatalogDirty] = useState(false)
  const hasUnsavedChanges = curriculumDirty || catalogDirty
  const blocker = useBlocker(hasUnsavedChanges)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t('curriculumDiscardDraft'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, t])
  useEffect(() => {
    if (!hasUnsavedChanges) return undefined
    const warn = event => { event.preventDefault(); event.returnValue = '' }
    const confirmSignOut = event => { if (!window.confirm(t('curriculumDiscardDraft'))) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('careerx:before-signout', confirmSignOut)
    return () => { window.removeEventListener('beforeunload', warn); window.removeEventListener('careerx:before-signout', confirmSignOut) }
  }, [hasUnsavedChanges, t])
  const requestSequence = useRef(0)
  const currentToken = useRef(session?.access_token)
  currentToken.current = session?.access_token
  useEffect(() => {
    if (status !== 'ready' || !session) { setAccess({state:status === 'loading' ? 'loading' : 'denied'}); return undefined }
    // A refresh rechecks live server authorization without destroying an open draft.
    // All other auth transitions fail closed while their access is checked.
    if (event !== 'TOKEN_REFRESHED' && event !== 'SESSION_RECONCILED') setAccess({state:'loading'})
    const client=getSupabaseClient()
    const token = session.access_token
    const monitor = createAccessMonitor({ check: () => checkAdminAccess(client), onResult: result => { if (currentToken.current === token) setAccess(result) } })
    const checkAccess = () => { void monitor.run() }
    checkAccess()
    const timer = window.setInterval(checkAccess, 30000)
    const onVisibility = () => { if (document.visibilityState === 'visible') checkAccess() }
    document.addEventListener('visibilitychange', onVisibility)
    return ()=>{monitor.dispose();window.clearInterval(timer);document.removeEventListener('visibilitychange', onVisibility)}
  },[status,session?.user?.id,session?.access_token,event,revision])
  const load = useCallback(async () => {
    if (access.state !== 'ready') return
    const request = ++requestSequence.current
    setError(false);setDataLoading(true)
    try {
      const client=getSupabaseClient()
      const requests=[client.rpc('careerx_admin_accounts',{p_limit:50,p_offset:offset}),client.rpc('careerx_admin_account_totals'),client.rpc('careerx_admin_projects',{p_limit:50,p_offset:projectOffset}),client.rpc('careerx_admin_learning_totals')]
      if(access.role==='super_admin') requests.push(client.rpc('careerx_audit_events',{p_limit:50,p_offset:0}))
      const results=await Promise.all(requests)
      if(results.some(result=>result.error))throw new Error('Admin data unavailable')
      if (request === requestSequence.current) {setAccounts(results[0].data);setTotals(results[1].data?.[0] ?? null);setProjects(results[2].data);setLearningTotals(results[3].data?.[0] ?? null);setEvents(results[4]?.data ?? [])}
    } catch {if(request === requestSequence.current)setError(true)} finally {if(request === requestSequence.current)setDataLoading(false)}
  },[access.state,access.role,offset,projectOffset])
  useEffect(()=>{void load();return ()=>{requestSequence.current += 1}},[load])
  async function changeStatus(account) {
    const next=account.status==='suspended'?'active':'suspended'
    if(!window.confirm(t(next==='suspended'?'confirmSuspend':'confirmReactivate')))return
    setBusy(true);setError(false);setNotice(false)
    try {
      await createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId})('careerx_set_student_status',{p_target:account.user_id,p_status:next,p_request:crypto.randomUUID()})
      setNotice(true);await load()
    } catch {setError(true)} finally {setBusy(false)}
  }
  async function changeRole(account) {
    const next=selection[account.user_id] ?? account.role
    if(next===account.role || !window.confirm(t('confirmRole')))return
    setBusy(true);setError(false);setNotice(false)
    try {
      await createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId})('careerx_set_account_role',{p_target:account.user_id,p_role:next,p_request:crypto.randomUUID()})
      setNotice(true);setSelection({});await load()
    } catch {setError(true)} finally {setBusy(false)}
  }
  async function reviewProject(project, status) {
    setBusy(true);setError(false);setNotice(false)
    try {
      await createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId:session.user.id,sessionId})('careerx_review_project',{p_id:project.id,p_status:status,p_feedback:projectFeedback[project.id] ?? '',p_expected:project.submitted_at,p_request:crypto.randomUUID()})
      setNotice(true);setProjectFeedback({});await load()
    } catch {setError(true)} finally {setBusy(false)}
  }
  return <section className={styles.page}>
    <h1>{t('title')}</h1>
    {access.state==='loading'?<p role="status">{t('loading')}</p>:null}
    {access.state==='error'?<><p role="alert">{t('loadError')}</p><Button onClick={()=>setRevision(value=>value+1)}>{t('retry')}</Button></>:null}
    {access.state==='denied'?<><p>{t('denied')}</p><Link to="/auth">{t('accountLink')}</Link></>:null}
    {access.state==='mfa'?<><p>{t('mfaRequired')}</p><Link to="/auth">{t('accountLink')}</Link></>:null}
    {access.state==='ready'?<>
      <p>{t('description')}</p>
      {error?<><p role="alert" className={styles.error}>{t('operationError')}</p><Button variant="secondary" onClick={()=>void load()}>{t('retry')}</Button></>:null}
      {notice?<p role="status" className={styles.success}>{t('operationSuccess')}</p>:null}
      {totals?<><h2>{t('overview')}</h2><dl className={styles.metrics}>
        <div><dt>{t('totalStudents')}</dt><dd>{formatNumber(language,totals.total_students)}</dd></div>
        <div><dt>{t('activeAccounts')}</dt><dd>{formatNumber(language,totals.active_students)}</dd></div>
        <div><dt>{t('suspendedAccounts')}</dt><dd>{formatNumber(language,totals.suspended_students)}</dd></div>
      </dl></>:null}
      {learningTotals?<><h2>{t('learningOverview')}</h2><dl className={styles.metrics}>
        {['enrollments','video_completions','quiz_attempts','passed_attempts','completed_stages','project_submissions'].map(key=><div key={key}><dt>{t(`learningMetrics.${key}`)}</dt><dd>{formatNumber(language,learningTotals[key])}</dd></div>)}
      </dl></>:null}
      <RoadmapReport t={t} language={language} />
      <CatalogEditor t={t} userId={session.user.id} sessionId={sessionId} role={access.role} onDirtyChange={setCatalogDirty} />
      <CurriculumMetadata t={t} userId={session.user.id} sessionId={sessionId} role={access.role} onDirtyChange={setCurriculumDirty} />
      <h2>{t('projects')}</h2>
      {dataLoading?<p role="status">{t('loading')}</p>:error?null:!projects.length?<p>{t('projectsEmpty')}</p>:<ul className={styles.list}>{projects.map(project=><li className={styles.card} key={project.id}>
        <strong>{project.roadmap_id} · {project.stage_id}</strong><code dir="ltr">{project.user_id}</code>
        <a href={project.project_url} target="_blank" rel="noopener noreferrer">{t('openProject')}</a><p>{project.notes}</p>
        <span>{t(`projectStatuses.${project.status}`)}</span><p>{project.feedback}</p>
        <label>{t('projectFeedback')}<textarea maxLength={5000} value={projectFeedback[project.id] ?? ''} onChange={event=>setProjectFeedback(value=>({...value,[project.id]:event.target.value}))} /></label>
        <Button disabled={busy || project.user_id===session.user.id} onClick={()=>reviewProject(project,'approved')}>{t('approveProject')}</Button>
        <Button variant="secondary" disabled={busy || project.user_id===session.user.id} onClick={()=>reviewProject(project,'needs_changes')}>{t('requestChanges')}</Button>
      </li>)}</ul>}
      <div className={styles.pagination}><Button variant="secondary" disabled={projectOffset===0 || busy} onClick={()=>setProjectOffset(value=>Math.max(0,value-50))}>{t('previous')}</Button><Button variant="secondary" disabled={projects.length<50 || busy} onClick={()=>setProjectOffset(value=>value+50)}>{t('next')}</Button></div>
      <h2>{t('accounts')}</h2>
      {dataLoading?<p role="status">{t('loading')}</p>:error?null:!accounts.length?<p>{t('empty')}</p>:<ul className={styles.list}>{accounts.map(account=><li className={styles.card} key={account.user_id}>
        <strong>{account.full_name || t('unnamed')}</strong><code dir="ltr">{account.user_id}</code>
        <span>{t(`roles.${account.role}`)} · {t(`statuses.${account.status}`)}</span>
        {account.role==='student' && account.status!=='deleting'?<Button variant="secondary" disabled={busy} onClick={()=>changeStatus(account)}>{t(account.status==='suspended'?'reactivate':'suspend')}</Button>:null}
        {access.role==='super_admin' && account.user_id!==session.user.id?<div className={styles.roleControl}>
          <label>{t('changeRole')}<select value={selection[account.user_id] ?? account.role} onChange={event=>setSelection(value=>({...value,[account.user_id]:event.target.value}))}><option value="student">{t('roles.student')}</option><option value="admin">{t('roles.admin')}</option><option value="super_admin">{t('roles.super_admin')}</option></select></label>
          <Button disabled={busy} onClick={()=>changeRole(account)}>{t('applyRole')}</Button>
        </div>:null}
      </li>)}</ul>}
      <div className={styles.pagination}><Button variant="secondary" disabled={offset===0 || busy} onClick={()=>setOffset(value=>Math.max(0,value-50))}>{t('previous')}</Button><Button variant="secondary" disabled={accounts.length<50 || busy} onClick={()=>setOffset(value=>value+50)}>{t('next')}</Button></div>
      {access.role==='super_admin'?<><h2>{t('audit')}</h2>{events.length?<ul className={styles.list}>{events.map(event=><li className={styles.card} key={event.request_id}><strong>{t(`actions.${event.action}`)}</strong><time dateTime={event.created_at}>{formatDate(language,new Date(event.created_at),{dateStyle:'medium',timeStyle:'short'})}</time><code dir="ltr">{event.target_id ?? t('deletedAccount')}</code></li>)}</ul>:<p>{t('auditEmpty')}</p>}</>:null}
    </>:null}
  </section>
}
