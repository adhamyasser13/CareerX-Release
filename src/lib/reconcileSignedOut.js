import { accountSessionId } from './accountRpc.js'
import { isDeletedSession } from './deletedSession.js'

// A stale cross-tab SIGNED_OUT event must not discard a newer session. Treat
// storage as untrusted and confirm its exact session is still active server-side.
export async function reconcileSignedOut({ client, origin, key, fetchRequest = fetch, timeoutMs = 1000 }) {
  const controller=new AbortController()
  let timer
  try {
    return await Promise.race([
      (async () => {
        const first=await client.auth.getSession(), session=first.data?.session
        const sessionId=accountSessionId(session?.access_token ?? '')
        if (first.error || !session?.user?.id || !sessionId || isDeletedSession(session)) return null
        const response=await fetchRequest(new URL('/rest/v1/rpc/careerx_my_access',origin),{method:'POST',headers:{apikey:key,Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},body:'{}',signal:controller.signal})
        if (!response.ok) return null
        const rows=await response.json()
        if (!Array.isArray(rows) || rows.length!==1 || rows[0]?.status!=='active' || !['student','admin','super_admin'].includes(rows[0]?.role)) return null
        const latest=await client.auth.getSession(), current=latest.data?.session
        if (latest.error || current?.user?.id!==session.user.id || accountSessionId(current?.access_token ?? '')!==sessionId || isDeletedSession(current)) return null
        return current
      })(),
      new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null)},timeoutMs)}),
    ])
  } catch { return null } finally { clearTimeout(timer) }
}
