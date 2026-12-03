import { useEffect, useRef, useState } from 'react'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { refreshPublishedCatalog } from '../../lib/catalogRuntime.js'
import { Button } from '../../components/Button/Button.jsx'
import { createAccountRpc } from '../../lib/accountRpc.js'
import { catalogParentChoices } from '../../lib/catalogHierarchy.js'

export function CatalogEditor({ t, userId, sessionId, role, onDirtyChange }) {
  const [catalog,setCatalog] = useState(null)
  const [version,setVersion] = useState(null)
  const [available,setAvailable] = useState([])
  const [newRoadmap,setNewRoadmap] = useState('')
  const [newKind,setNewKind] = useState('roadmap')
  const [newSpec,setNewSpec] = useState({})
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(false)
  const [notice,setNotice] = useState(false)
  const [attempt,setAttempt] = useState(0)
  const [history,setHistory] = useState([])
  const [historyError,setHistoryError] = useState(false)
  const [restoreVersion,setRestoreVersion] = useState('')
  const [savedDraft,setSavedDraft] = useState(null)
  const [draftReady,setDraftReady] = useState(false)
  const [draftError,setDraftError] = useState(false)
  const [orphans,setOrphans] = useState([])
  const draftsEnabled = import.meta.env.VITE_CATALOG_DRAFTS_ENABLED === 'true'
  const nestingEnabled = import.meta.env.VITE_CATALOG_NESTING_ENABLED === 'true'
  const historyEnabled = import.meta.env.VITE_CURRICULUM_CATALOG_HISTORY === 'true'
  const dirty = useRef(false)
  const editSequence = useRef(0)
  const rpc=(name,body)=>createAccountRpc({client:getSupabaseClient(),origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,userId,sessionId})(name,body)
  useEffect(() => {
    const refresh=()=>setAttempt(value=>value+1)
    window.addEventListener('careerx:roadmap-published',refresh)
    return ()=>window.removeEventListener('careerx:roadmap-published',refresh)
  },[])
  useEffect(() => {
    let active=true
    const client=getSupabaseClient()
    Promise.all([client.from('careerx_content_documents').select('version,payload').eq('id','catalog').single(),client.from('careerx_roadmaps').select('id,payload').order('id')]).then(([document,roadmaps]) => {
      if(!active)return
      if(document.error || roadmaps.error){setError(true);return}
      // A roadmap publication refreshes available choices, but must not replace
      // catalog edits the administrator has not published yet.
      if (!dirty.current) { setVersion(document.data.version);setCatalog(document.data.payload) }
      setAvailable(roadmaps.data)
    }).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[attempt])
  useEffect(() => {
    if (!historyEnabled) return undefined
    let active=true
    getSupabaseClient().rpc('careerx_admin_catalog_history').then(result=>{
      if (!active) return
      if (result.error) {setHistoryError(true);return}
      setHistory(result.data);setHistoryError(false)
    }).catch(()=>{if(active)setHistoryError(true)})
    return ()=>{active=false}
  },[attempt,historyEnabled])
  useEffect(() => {
    if (!draftsEnabled) return undefined
    let active=true
    setDraftReady(false)
    Promise.all([rpc('careerx_my_catalog_draft',{}), role==='super_admin' ? rpc('careerx_orphan_catalog_drafts',{}) : Promise.resolve([])]).then(([drafts,items])=>{
      if (!active) return
      setSavedDraft(drafts[0] ?? null);setOrphans(items);setDraftReady(true)
    }).catch(()=>{if(active){setDraftError(true);setDraftReady(false)}})
    return ()=>{active=false}
  },[attempt,draftsEnabled,userId,sessionId,role])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])
  function change(update) { dirty.current=true;onDirtyChange(true);editSequence.current+=1;setCatalog(previous=>{const next=structuredClone(previous);update(next);return next});setNotice(false) }
  const used=new Set((catalog ?? []).flatMap(track=>[track.roadmapId ?? track.legacyRoadmapId,...(track.specializations ?? []).map(spec=>spec.roadmapId)]))
  const unused=available.filter(roadmap=>!used.has(roadmap.id))
  function addTrack() {
    const source=unused.find(item=>item.id===newRoadmap)
    if(!source)return
    change(next=>next.push({id:source.id,title:source.payload.title,description:source.payload.description,level:source.payload.level ?? 'beginner',kind:newKind,...(newKind==='category'?{legacyRoadmapId:source.id,specializations:[]}:{roadmapId:source.id}),stageCount:source.payload.stages.length}))
    setNewRoadmap('')
  }
  function addSpec(index) {
    const trackId=catalog[index].id
    const selection=newSpec[trackId] ?? {},source=unused.find(item=>item.id===selection.roadmapId)
    if(!source || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(selection.slug ?? ''))return
    change(next=>next[index].specializations.push({roadmapId:source.id,slug:selection.slug,title:source.payload.title,status:'active'}))
    setNewSpec(value=>({...value,[trackId]:{}}))
  }
  async function publish() {
    if(!catalog || busy)return
    const publishedSequence=editSequence.current
    setBusy(true);setError(false);setNotice(false)
    try {
      const publishedVersion=await rpc('careerx_publish_catalog',{p_expected:version,p_catalog:catalog,p_request:crypto.randomUUID()})
      setVersion(publishedVersion)
      if (editSequence.current===publishedSequence) { dirty.current=false;onDirtyChange(false) }
      setNotice(true);setAttempt(value=>value+1)
      await refreshPublishedCatalog(true)
    } catch {setError(true)} finally {setBusy(false)}
  }
  async function restore() {
    if (!restoreVersion || busy || (dirty.current && !window.confirm(t('curriculumDiscardDraft'))) || !window.confirm(t('catalogRestoreConfirm'))) return
    const sequence=editSequence.current
    setBusy(true);setError(false);setNotice(false)
    try {
      const data=await rpc('careerx_restore_catalog',{p_expected:version,p_restore:Number(restoreVersion),p_request:crypto.randomUUID()})
      setVersion(data);setRestoreVersion('')
      if(editSequence.current===sequence){dirty.current=false;onDirtyChange(false);setCatalog(null)}
      setNotice(true);setAttempt(value=>value+1)
      await refreshPublishedCatalog(true)
    } catch {setError(true)} finally {setBusy(false)}
  }
  async function saveDraft() {
    if (!catalog || busy || !draftReady) return
    const snapshot=structuredClone(catalog), expected=savedDraft?.edit_version ?? 0
    setBusy(true);setDraftError(false)
    try {
      const editVersion=await rpc('careerx_save_catalog_draft',{p_expected:expected,p_base:version,p_catalog:snapshot,p_request:crypto.randomUUID()})
      setSavedDraft({base_version:version,edit_version:editVersion,payload:snapshot})
    } catch {setDraftError(true);setAttempt(value=>value+1)} finally {setBusy(false)}
  }
  function loadDraft() {
    if (!savedDraft || busy || (dirty.current && !window.confirm(t('curriculumDiscardDraft')))) return
    if (savedDraft.base_version!==version && !window.confirm(t('catalogDraftRebaseConfirm'))) return
    setCatalog(structuredClone(savedDraft.payload));dirty.current=true;onDirtyChange(true);editSequence.current+=1;setNotice(false)
  }
  async function deleteDraft() {
    if (!savedDraft || busy || !window.confirm(t('catalogDraftDeleteConfirm'))) return
    setBusy(true);setDraftError(false)
    try {await rpc('careerx_delete_catalog_draft',{p_expected:savedDraft.edit_version,p_request:crypto.randomUUID()});setSavedDraft(null)}
    catch {setDraftError(true);setAttempt(value=>value+1)} finally {setBusy(false)}
  }
  async function recoverDraft(item) {
    if (busy || savedDraft || !window.confirm(t('catalogDraftRecoverConfirm'))) return
    setBusy(true);setDraftError(false)
    try {await rpc('careerx_recover_catalog_draft',{p_id:item.id,p_expected:item.edit_version,p_request:crypto.randomUUID()});setAttempt(value=>value+1)}
    catch {setDraftError(true);setAttempt(value=>value+1)} finally {setBusy(false)}
  }
  return <section>
    <h2>{t('catalogEditorTitle')}</h2><p>{t('catalogEditorDescription')}</p>
    {error?<p role="alert">{t('catalogEditorError')}</p>:null}{notice?<p role="status">{t('catalogEditorSaved')}</p>:null}
    {!catalog?<Button onClick={()=>setAttempt(value=>value+1)}>{t('retry')}</Button>:<>
      {catalog.map((track,index)=><fieldset key={track.id}><legend>{track.id}</legend>
        <label>{t('curriculumName')} <input maxLength={200} value={track.title} onChange={event=>change(next=>{next[index].title=event.target.value})} /></label>
        <label>{t('curriculumDescription')} <textarea maxLength={2000} value={track.description} onChange={event=>change(next=>{next[index].description=event.target.value})} /></label>
        <label>{t('catalogLevel')} <select value={track.level} onChange={event=>change(next=>{next[index].level=event.target.value})}><option value="beginner">{t('catalogLevels.beginner')}</option><option value="intermediate">{t('catalogLevels.intermediate')}</option><option value="advanced">{t('catalogLevels.advanced')}</option></select></label>
        <Button variant="secondary" disabled={index===0 || busy} onClick={()=>change(next=>{[next[index-1],next[index]]=[next[index],next[index-1]]})}>{t('catalogMoveUp')}</Button>
        <Button variant="secondary" disabled={index===catalog.length-1 || busy} onClick={()=>change(next=>{[next[index+1],next[index]]=[next[index],next[index+1]]})}>{t('catalogMoveDown')}</Button>
        {track.kind==='category'?<>
          <h3>{t('catalogSpecializations')}</h3>
          {track.specializations.map((spec,specIndex)=><fieldset key={spec.slug}><legend>{spec.slug} · {spec.roadmapId}</legend>
            {nestingEnabled ? <label>{t('catalogParent')} <select name={`catalog-parent-${spec.slug}`} value={spec.parentSlug ?? ''} onChange={event=>change(next=>{const item=next[index].specializations[specIndex];if(event.target.value)item.parentSlug=event.target.value;else delete item.parentSlug})}><option value="">{t('catalogParentTrack')}</option>{catalogParentChoices(track.specializations,spec.slug).map(item=><option key={item.slug} value={item.slug}>{item.title}</option>)}</select></label> : null}
            <label>{t('curriculumName')} <input maxLength={200} value={spec.title} onChange={event=>change(next=>{next[index].specializations[specIndex].title=event.target.value})} /></label>
            <label>{t('curriculumDescription')} <textarea maxLength={2000} value={spec.description ?? ''} onChange={event=>change(next=>{next[index].specializations[specIndex].description=event.target.value})} /></label>
            <label>{t('catalogStatus')} <select value={spec.status} onChange={event=>change(next=>{next[index].specializations[specIndex].status=event.target.value})}><option value="active">{t('catalogActive')}</option><option value="inactive">{t('catalogInactive')}</option></select></label>
            <Button variant="secondary" disabled={specIndex===0 || busy} onClick={()=>change(next=>{const specs=next[index].specializations;[specs[specIndex-1],specs[specIndex]]=[specs[specIndex],specs[specIndex-1]]})}>{t('catalogSpecEarlier')}</Button>
            <Button variant="secondary" disabled={specIndex===track.specializations.length-1 || busy} onClick={()=>change(next=>{const specs=next[index].specializations;[specs[specIndex+1],specs[specIndex]]=[specs[specIndex],specs[specIndex+1]]})}>{t('catalogSpecLater')}</Button>
          </fieldset>)}
          <label>{t('catalogNewSpecialization')} <select value={newSpec[track.id]?.roadmapId ?? ''} onChange={event=>setNewSpec(value=>({...value,[track.id]:{...value[track.id],roadmapId:event.target.value}}))}><option value="">{t('curriculumChoose')}</option>{unused.map(item=><option key={item.id} value={item.id}>{item.id}</option>)}</select></label>
          <label>{t('catalogSlug')} <input value={newSpec[track.id]?.slug ?? ''} pattern="[a-z0-9][a-z0-9-]{0,119}" onChange={event=>setNewSpec(value=>({...value,[track.id]:{...value[track.id],slug:event.target.value}}))} /></label>
          <Button variant="secondary" disabled={busy || !newSpec[track.id]?.roadmapId} onClick={()=>addSpec(index)}>{t('catalogAddSpecialization')}</Button>
        </>:null}
      </fieldset>)}
      <h3>{t('catalogAddTrack')}</h3>
      <label>{t('catalogRoadmap')} <select name="catalog-new-roadmap" value={newRoadmap} onChange={event=>setNewRoadmap(event.target.value)}><option value="">{t('curriculumChoose')}</option>{unused.map(item=><option key={item.id} value={item.id}>{item.id}</option>)}</select></label>
      <label>{t('catalogType')} <select value={newKind} onChange={event=>setNewKind(event.target.value)}><option value="roadmap">{t('catalogTypeRoadmap')}</option><option value="category">{t('catalogTypeCategory')}</option></select></label>
      <Button variant="secondary" disabled={busy || !newRoadmap} onClick={addTrack}>{t('catalogAddTrack')}</Button>
      <Button disabled={busy} onClick={publish}>{t('catalogPublish')}</Button>
      {draftsEnabled ? <div>
        <h3>{t('catalogDraftTitle')}</h3><p>{t('catalogDraftDescription')}</p>
        {draftError ? <p role="alert">{t('catalogDraftError')}</p> : null}
        {!draftReady ? <Button variant="secondary" onClick={()=>{setDraftError(false);setAttempt(value=>value+1)}}>{t('retry')}</Button> : <>
          <Button variant="secondary" disabled={busy} onClick={saveDraft}>{t('catalogDraftSave')}</Button>
          {savedDraft ? <><Button variant="secondary" disabled={busy} onClick={loadDraft}>{t('catalogDraftLoad')}</Button><Button variant="secondary" disabled={busy} onClick={deleteDraft}>{t('catalogDraftDelete')}</Button></> : null}
          {orphans.map(item=><div key={item.id}><span>{item.id} · {item.base_version}</span> <Button variant="secondary" disabled={busy || !!savedDraft} onClick={()=>recoverDraft(item)}>{t('catalogDraftRecover')}</Button></div>)}
        </>}
      </div> : null}
      {historyEnabled ? <div>
        <h3>{t('catalogHistory')}</h3>
        {historyError ? <p role="alert">{t('catalogHistoryError')}</p> : null}
        <label>{t('catalogChooseRevision')} <select name="catalog-history-version" value={restoreVersion} onChange={event=>setRestoreVersion(event.target.value)}><option value="">{t('curriculumChooseRevision')}</option>{history.map(item=><option key={item.version} value={item.version}>{item.version}</option>)}</select></label>
        <Button variant="secondary" disabled={busy || !restoreVersion} onClick={restore}>{t('catalogRestore')}</Button>
      </div> : null}
    </>}
  </section>
}
