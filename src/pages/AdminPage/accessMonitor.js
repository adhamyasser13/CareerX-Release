// A timed-out or superseded check must never restore administrative access.
export function createAccessMonitor({ check, onResult, timeoutMs = 10000 }) {
  let active = true
  let pending = false
  let generation = 0
  let timeout

  async function run() {
    if (!active || pending) return
    pending = true
    const current = ++generation
    try {
      const result = await Promise.race([
        Promise.resolve().then(check),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Authorization check timed out')), timeoutMs) }),
      ])
      if (active && current === generation) onResult(result)
    } catch {
      if (active && current === generation) onResult({ state: 'error' })
    } finally {
      if (current === generation) {
        clearTimeout(timeout)
        pending = false
      }
    }
  }

  function dispose() {
    active = false
    generation += 1
    clearTimeout(timeout)
  }
  return { run, dispose }
}

export async function checkAdminAccess(client) {
  const [role, level, assurance] = await Promise.all([
    client.rpc('careerx_my_access'),
    client.auth.mfa.getAuthenticatorAssuranceLevel(),
    client.rpc('careerx_admin_assurance'),
  ])
  if (role.error || level.error || assurance.error) return { state: 'error' }
  const current = role.data?.[0]?.role
  if (!['admin', 'super_admin'].includes(current)) return { state: 'denied' }
  return { state: level.data?.currentLevel === 'aal2' && assurance.data === true ? 'ready' : 'mfa', role: current }
}
