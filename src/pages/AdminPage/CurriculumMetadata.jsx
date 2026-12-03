import { useEffect, useRef, useState } from 'react'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import { CurriculumFields } from './CurriculumFields.jsx'
import { AccountRequestError, createAccountRpc } from '../../lib/accountRpc.js'

export function CurriculumMetadata({ t, role, userId, sessionId, onDirtyChange }) {
  const [roadmaps, setRoadmaps] = useState([])
  const [selected, setSelected] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState(false)
  const [revision, setRevision] = useState(0)
  const [draftRevision, setDraftRevision] = useState(0)
  const [history, setHistory] = useState([])
  const [restoreVersion, setRestoreVersion] = useState('')
  const [draft, setDraft] = useState(null)
  const [draftPayload, setDraftPayload] = useState('')
  const [draftKeys, setDraftKeys] = useState('')
  const [draftPlacements, setDraftPlacements] = useState('')
  const [draftDirty, setDraftDirty] = useState(false)
  const draftEditSequence = useRef(0)
  function markDraftDirty() { draftEditSequence.current += 1; setDraftDirty(true) }
  const [drafts, setDrafts] = useState([])
  const [sharedLessons, setSharedLessons] = useState([])
  const [sharedId, setSharedId] = useState('')
  const [sharedYoutube, setSharedYoutube] = useState('')
  const [newId, setNewId] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [orphans, setOrphans] = useState([])
  const rpc=(name,body)=>createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId,sessionId})(name,body)
  useEffect(() => { onDirtyChange(draftDirty); return () => onDirtyChange(false) }, [draftDirty, onDirtyChange])
  function mayDiscardDraft() {
    return !draftDirty || window.confirm(t('curriculumDiscardDraft'))
  }
  useEffect(() => {
    if (role !== 'super_admin') return undefined
    let active = true
    getSupabaseClient().rpc('careerx_orphan_curriculum_drafts').then(result => {
      if (!active) return
      if (result.error) setError(true)
      else setOrphans(result.data)
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [role, revision, draftRevision])
  useEffect(() => {
    let active = true
    setLoading(true)
    const client = getSupabaseClient()
    Promise.all([client.from('careerx_roadmaps').select('id,version,payload').order('id'),client.rpc('careerx_admin_shared_lessons'),client.rpc('careerx_my_unpublished_roadmaps')]).then(([roadmapResult,sharedResult,unpublishedResult]) => {
      if (!active) return
      setLoading(false)
      if (roadmapResult.error || sharedResult.error || unpublishedResult.error) { setError(true); return }
      setRoadmaps([...roadmapResult.data,...unpublishedResult.data.map(item=>({...item,unpublished:true}))]); setSharedLessons(sharedResult.data)
    }).catch(() => { if (active) { setLoading(false); setError(true) } })
    return () => { active = false }
  }, [revision])
  useEffect(() => {
    if (!selected) { setHistory([]); setDrafts([]); return undefined }
    let active = true
    const client = getSupabaseClient()
    Promise.all([client.rpc('careerx_admin_curriculum_history', {p_roadmap:selected}),client.rpc('careerx_my_curriculum_drafts', {p_roadmap:selected})]).then(([historyResult,draftResult]) => {
      if (!active) return
      if (historyResult.error || draftResult.error) { setError(true); return }
      setHistory(historyResult.data); setDrafts(draftResult.data)
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [selected, revision, draftRevision])
  function choose(id) {
    if (id !== selected && !mayDiscardDraft()) return
    const roadmap = roadmaps.find(item => item.id === id)
    setSelected(id); setTitle(roadmap?.payload.title ?? ''); setDescription(roadmap?.payload.description ?? ''); setDraft(null); setDraftDirty(false)
    setError(false); setNotice(false)
  }
  async function publish(event) {
    event.preventDefault()
    if (!mayDiscardDraft()) return
    const roadmap = roadmaps.find(item => item.id === selected)
    if (!roadmap) return
    setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_publish_roadmap_metadata', {p_roadmap:selected,p_expected:roadmap.version,p_title:title,p_description:description,p_request:crypto.randomUUID()})
      setLoading(true); setNotice(true); setSelected(''); setDraft(null); setDraftDirty(false); setRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function restore() {
    if (!mayDiscardDraft()) return
    const roadmap = roadmaps.find(item => item.id === selected)
    if (!roadmap || !restoreVersion) return
    setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_restore_curriculum_revision', {p_roadmap:selected,p_expected:roadmap.version,p_restore:Number(restoreVersion),p_request:crypto.randomUUID()})
      setLoading(true); setNotice(true); setSelected(''); setDraft(null); setDraftDirty(false); setRestoreVersion(''); setRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function openDraft(id) {
    const result = await rpc('careerx_my_curriculum_draft', {p_id:id})
    if (!result?.[0]) throw new Error('Draft unavailable')
    const item = result[0]
    setDraft(item); setDraftPayload(JSON.stringify(item.payload,null,2)); setDraftKeys(JSON.stringify(item.quiz_keys,null,2)); setDraftPlacements(JSON.stringify(item.shared_placements,null,2)); setDraftDirty(false)
  }
  async function createDraft() {
    if (!mayDiscardDraft()) return
    const roadmap = roadmaps.find(item => item.id === selected)
    if (!roadmap) return
    setBusy(true); setError(false); setNotice(false)
    try {
      const created = await rpc('careerx_create_curriculum_draft', {p_roadmap:selected,p_version:roadmap.version,p_request:crypto.randomUUID()})
      await openDraft(created)
      setDraftRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function saveDraft(event) {
    event.preventDefault()
    if (!draft) return
    const savedSequence=draftEditSequence.current
    setBusy(true); setError(false); setNotice(false)
    try {
      const data = await rpc('careerx_save_curriculum_draft', {p_id:draft.id,p_expected:draft.edit_version,p_payload:JSON.parse(draftPayload),p_keys:JSON.parse(draftKeys),p_placements:JSON.parse(draftPlacements),p_request:crypto.randomUUID()})
      setDraft({...draft,edit_version:data}); if (draftEditSequence.current===savedSequence) { setDraftDirty(false); setNotice('draft') }
    } catch { setError('save') } finally { setBusy(false) }
  }
  async function publishDraft() {
    if (!draft || draftDirty) return
    setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_publish_curriculum_draft', {p_id:draft.id,p_expected_edit:draft.edit_version,p_expected_current:draft.base_version,p_request:crypto.randomUUID()})
      setLoading(true); setDraft(null); setSelected(''); setNotice(true); setRevision(value => value + 1)
      window.dispatchEvent(new Event('careerx:roadmap-published'))
    } catch (failure) { setError(failure instanceof AccountRequestError && failure.code==='22023' ? (failure.providerMessage==='A lesson ID cannot identify a different video; create a new lesson' ? 'identity' : 'validation') : true) } finally { setBusy(false) }
  }
  async function deleteDraft() {
    if (!draft || !mayDiscardDraft() || !window.confirm(t('curriculumDeleteConfirm'))) return
    setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_delete_curriculum_draft',{p_id:draft.id,p_expected:draft.edit_version,p_request:crypto.randomUUID()})
      setDraft(null); setDraftDirty(false); setNotice('deleted'); setDraftRevision(value=>value+1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function createRoadmap(event) {
    event.preventDefault(); if (!mayDiscardDraft()) return
    setBusy(true); setError(false); setNotice(false)
    try {
      const created=await rpc('careerx_create_new_roadmap_draft',{p_id:newId,p_title:newTitle,p_description:newDescription,p_request:crypto.randomUUID()})
      const unpublished=await rpc('careerx_my_unpublished_roadmaps',{})
      const item=unpublished.find(value=>value.id===newId)
      if(!item)throw new Error('New roadmap unavailable')
      setRoadmaps(previous=>[...previous.filter(value=>!value.unpublished),...unpublished.map(value=>({...value,unpublished:true}))])
      setSelected(newId); setTitle(item.payload.title); setDescription(item.payload.description)
      await openDraft(created); setDraftRevision(value=>value+1)
      setNewId(''); setNewTitle(''); setNewDescription(''); setNotice('new')
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function createShared(event) {
    event.preventDefault(); setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_create_shared_lesson', {p_id:sharedId,p_youtube_id:sharedYoutube,p_request:crypto.randomUUID()})
      setSharedId(''); setSharedYoutube(''); setNotice('shared'); setRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function recoverOrphan(item) {
    if (!mayDiscardDraft() || !window.confirm(t('curriculumRecoverConfirm'))) return
    setBusy(true); setError(false); setNotice(false)
    try {
      await rpc('careerx_recover_curriculum_draft', {p_roadmap:item.roadmap_id,p_draft:item.draft_id,p_request:crypto.randomUUID()})
      setDraft(null); setDraftDirty(false); setSelected(''); setLoading(true)
      setNotice('recovered'); setRevision(value => value + 1)
    } catch { setError(true) } finally { setBusy(false) }
  }
  return <section>
    <h2>{t('curriculumTitle')}</h2>
    {role === 'super_admin' ? <div><h3>{t('curriculumOrphans')}</h3>
      {orphans.length ? <ul>{orphans.map(item => <li key={item.draft_id ?? item.roadmap_id}>
        <span>{item.roadmap_id}{item.draft_id ? ` · ${item.draft_id}` : ''}</span>{' '}
        <Button variant="secondary" disabled={busy} onClick={() => recoverOrphan(item)}>{t('curriculumRecover')}</Button>
      </li>)}</ul> : <p>{t('curriculumOrphansEmpty')}</p>}
    </div> : null}
    <form onSubmit={createRoadmap}>
      <h3>{t('newRoadmapTitle')}</h3>
      <label>{t('newRoadmapId')} <input name="new-roadmap-id" required pattern="[a-z0-9][a-z0-9-]{0,119}" maxLength={120} value={newId} onChange={event=>setNewId(event.target.value)} /></label>
      <label>{t('curriculumName')} <input name="new-roadmap-title" required maxLength={200} value={newTitle} onChange={event=>setNewTitle(event.target.value)} /></label>
      <label>{t('curriculumDescription')} <textarea name="new-roadmap-description" required maxLength={2000} value={newDescription} onChange={event=>setNewDescription(event.target.value)} /></label>
      <Button type="submit" disabled={busy}>{t('newRoadmapCreate')}</Button>
    </form>
    <form onSubmit={createShared}>
      <h3>{t('sharedCreate')}</h3>
      <label>{t('sharedIdentity')} <input required pattern="[a-z0-9][a-z0-9-]{0,119}" maxLength={120} value={sharedId} onChange={event => setSharedId(event.target.value)} /></label>
      <label>{t('structuredVideoId')} <input required pattern="[A-Za-z0-9_-]{11}" maxLength={11} value={sharedYoutube} onChange={event => setSharedYoutube(event.target.value)} /></label>
      <p>{t('sharedImmutable')}</p><Button type="submit" disabled={busy}>{t('sharedCreate')}</Button>
    </form>
    {loading ? <p role="status">{t('loading')}</p> : <>
      <label>{t('curriculumSelect')} <select name="curriculum-roadmap" disabled={busy} value={selected} onChange={event => choose(event.target.value)}><option value="">{t('curriculumChoose')}</option>{roadmaps.map(item => <option key={item.id} value={item.id}>{item.payload.title} ({item.id})</option>)}</select></label>
      {selected && !roadmaps.find(item=>item.id===selected)?.unpublished ? <form onSubmit={publish}>
        <label>{t('curriculumName')} <input name="roadmap-title" required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label>{t('curriculumDescription')} <textarea name="roadmap-description" required maxLength={2000} value={description} onChange={event => setDescription(event.target.value)} /></label>
        <p>{t('curriculumRevisionNotice')}</p>
        <Button type="submit" disabled={busy}>{t('curriculumPublish')}</Button>
      </form> : null}
      {selected && !roadmaps.find(item=>item.id===selected)?.unpublished ? <div><label>{t('curriculumHistory')} <select value={restoreVersion} onChange={event => setRestoreVersion(event.target.value)}><option value="">{t('curriculumChooseRevision')}</option>{history.map(item => <option key={item.version} value={item.version}>{item.version} — {item.title}</option>)}</select></label> <Button variant="secondary" disabled={busy || !restoreVersion} onClick={restore}>{t('curriculumRestore')}</Button></div> : null}
      {selected ? <div><Button variant="secondary" disabled={busy} onClick={createDraft}>{t('curriculumCreateDraft')}</Button>
        {drafts.length ? <label>{t('curriculumOpenDraft')} <select disabled={busy} value={draft?.id ?? ''} onChange={async event => { if (!event.target.value || event.target.value === draft?.id || !mayDiscardDraft()) return; setBusy(true); setError(false); try { await openDraft(event.target.value) } catch { setError(true) } finally { setBusy(false) } }}><option value="">{t('curriculumChooseDraft')}</option>{drafts.map(item => <option key={item.id} value={item.id}>{item.id} · {item.base_version}</option>)}</select></label> : null}
        {draft ? <form onSubmit={saveDraft}>
          <p>{t('curriculumDraftNotice')}</p>
          <fieldset disabled={busy} aria-label={t('structuredTitle')} style={{border:0,margin:0,padding:0,minWidth:0}}>
          <CurriculumFields payloadText={draftPayload} keysText={draftKeys} placementsText={draftPlacements} sharedLessons={sharedLessons} onPayload={value => { setDraftPayload(value); markDraftDirty() }} onKeys={value => { setDraftKeys(value); markDraftDirty() }} onPlacements={value => { setDraftPlacements(value); markDraftDirty() }} t={t} />
          <label>{t('curriculumDraftContent')} <textarea required rows={12} value={draftPayload} onChange={event => { setDraftPayload(event.target.value); markDraftDirty() }} /></label>
          <label>{t('curriculumDraftKeys')} <textarea required rows={8} value={draftKeys} onChange={event => { setDraftKeys(event.target.value); markDraftDirty() }} /></label>
          <label>{t('curriculumDraftMappings')} <textarea required rows={6} value={draftPlacements} onChange={event => { setDraftPlacements(event.target.value); markDraftDirty() }} /></label>
          </fieldset>
          <Button type="submit" disabled={busy}>{t('curriculumSaveDraft')}</Button>
          <Button variant="secondary" disabled={busy || draftDirty} onClick={publishDraft}>{t('curriculumPublishDraft')}</Button>
          {import.meta.env.VITE_CURRICULUM_DRAFT_DELETION === 'true' ? <Button variant="secondary" disabled={busy} onClick={deleteDraft}>{t('curriculumDeleteDraft')}</Button> : null}
        </form> : null}
      </div> : null}
    </>}
    {error ? <p role="alert">{t(error==='validation'?'curriculumValidationError':error==='identity'?'curriculumIdentityError':error==='save'?'curriculumSaveError':'curriculumError')}</p> : null}
    {notice ? <p role="status">{t(notice === 'draft' ? 'curriculumDraftSaved' : notice === 'shared' ? 'sharedSaved' : notice === 'new' ? 'newRoadmapCreated' : notice === 'recovered' ? 'curriculumRecovered' : notice === 'deleted' ? 'curriculumDraftDeleted' : 'curriculumSaved')}</p> : null}
  </section>
}
