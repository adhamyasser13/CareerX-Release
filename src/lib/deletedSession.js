import { accountSessionId } from './accountRpc.js'

export const deletedSessionPrefix = 'careerx:deleted-session:'
export const deletedSessionEvent = 'careerx:deleted-session'
const memory = new Set()

function markerKey(session) {
  const userId=session?.user?.id, sessionId=accountSessionId(session?.access_token ?? '')
  if (typeof userId!=='string' || !userId || !sessionId) return null
  return `${deletedSessionPrefix}${encodeURIComponent(userId)}:${encodeURIComponent(sessionId)}`
}

// The marker contains no token. It filters UI state only; server authorization
// remains responsible for rejecting the deleted account's revoked session.
export function isDeletedSession(session) {
  const key=markerKey(session)
  if (!key) return false
  if (memory.has(key)) return true
  try { return globalThis.localStorage?.getItem(key)==='1' } catch { return false }
}

export function markDeletedSession(session) {
  const key=markerKey(session)
  if (!key) throw new Error('Missing deleted-session identity')
  memory.add(key)
  try { globalThis.localStorage?.setItem(key,'1') } catch { /* In-memory filtering still applies in this tab. */ }
  if (typeof window!=='undefined') window.dispatchEvent(new Event(deletedSessionEvent))
}
