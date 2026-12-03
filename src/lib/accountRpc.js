export class AccountSessionError extends Error {}
export class AccountRequestError extends Error {
  constructor(status, code, message) {
    super('Account request failed')
    this.status = status
    this.code = code
    this.providerMessage = message
  }
}

// This parsed value is only a continuity check; server authorization verifies JWTs.
export function accountSessionId(token) {
  try {
    const payload=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
    const value=JSON.parse(atob(payload)).session_id
    return typeof value==='string' && value ? value : null
  } catch { return null }
}

export async function getAccountSession(client, userId, sessionId) {
  const { data, error } = await client.auth.getSession()
  const session=data?.session
  if (error || !session?.access_token || session.user?.id !== userId || !sessionId || accountSessionId(session.access_token)!==sessionId) throw new AccountSessionError('Account session changed')
  return session
}

// Bind every request to the verified current account and its latest token.
export function createAccountRpc({ client, origin, key, userId, sessionId, fetchRequest = fetch }) {
  return async (name, body) => {
    const session = await getAccountSession(client,userId,sessionId)
    const response = await fetchRequest(new URL(`/rest/v1/rpc/${name}`, origin), { method:'POST', headers:{apikey:key,Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'}, body:JSON.stringify(body) })
    if (response.status === 401) throw new AccountSessionError('Account session expired')
    if (!response.ok) {
      const details = await Promise.resolve().then(() => response.json()).catch(() => null)
      throw new AccountRequestError(response.status, details?.code, details?.message)
    }
    return response.status === 204 ? null : response.json()
  }
}
