import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import { useProgress } from '../../context/ProgressContext.jsx'
import { createGuestImportRpc, importGuestLessons } from '../../lib/importGuestLessons.js'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { accountSessionId } from '../../lib/accountRpc.js'

export function GuestProgressImport({ session }) {
  const { t } = useMessages('auth')
  const { meta } = useProgress()
  const [busy,setBusy] = useState(false)
  const [result,setResult] = useState(null)
  const [error,setError] = useState(false)
  const active=useRef(false)
  useEffect(()=>{active.current=true;return ()=>{active.current=false}},[])
  async function run() {
    setBusy(true);setError(false);setResult(null)
    try {
      const raw=localStorage.getItem('careerx:progress:v1')
      if (raw && raw.length>5000000) throw new Error('Guest progress exceeds limits')
      const snapshot=raw ? JSON.parse(raw) : {tracks:{}}
      const origin=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
      if (!origin || !key || !session.user?.id) throw new Error('Account unavailable')
      const rpc=createGuestImportRpc({client:getSupabaseClient(),origin,key,userId:session.user.id,sessionId:accountSessionId(session.access_token)})
      const summary=await importGuestLessons(snapshot,
        async id => (await rpc('careerx_roadmap_for_user',{p_roadmap:id}))?.[0]?.payload,
        async (id,stage,video) => rpc('careerx_complete_video',{p_roadmap:id,p_stage:stage,p_video:video}))
      if (active.current) {setResult(summary);meta.retry()}
    } catch {if(active.current)setError(true)} finally {if(active.current)setBusy(false)}
  }
  return <section>
    <h2>{t('guestImportTitle')}</h2><p>{t('guestImportDescription')}</p>
    <Button variant="secondary" onClick={run} disabled={busy}>{t(busy?'working':'guestImportAction')}</Button>
    {result ? <p role="status">{t('guestImportResult',{imported:result.imported,skipped:result.skipped})}</p> : null}
    {error ? <p role="alert">{t('guestImportError')}</p> : null}
  </section>
}
