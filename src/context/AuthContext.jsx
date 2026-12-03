import { createContext, useContext, useEffect, useState } from 'react'
import { deletedSessionEvent, deletedSessionPrefix, isDeletedSession } from '../lib/deletedSession.js'
import { reconcileSignedOut } from '../lib/reconcileSignedOut.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', session: null })
  useEffect(() => {
    let active = true
    let generation = 0
    let subscription
    const filterDeleted = () => setState(previous => isDeletedSession(previous.session) ? { status:'ready',session:null,event:'ACCOUNT_DELETED' } : previous)
    const onStorage = event => { if (event.key?.startsWith(deletedSessionPrefix)) filterDeleted() }
    window.addEventListener(deletedSessionEvent,filterDeleted)
    window.addEventListener('storage',onStorage)
    import('../lib/supabase/client.js').then(({ getSupabaseClient }) => {
      if (!active) return
      const client=getSupabaseClient()
      subscription = client.auth.onAuthStateChange((event, session) => {
        const current=++generation
        if (event==='SIGNED_OUT') {
          // A delayed cross-tab sign-out notification can arrive after a new
          // session was stored. Read it outside the SDK callback and fail
          // closed if the check does not finish promptly.
          setTimeout(async () => {
            try {
              const latest=await reconcileSignedOut({client,origin:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY})
              if (!active || current!==generation) return
              setState(isDeletedSession(latest) ? { status:'ready',session:null,event:'ACCOUNT_DELETED' } : { status:'ready',session:latest,event:latest?'SESSION_RECONCILED':'SIGNED_OUT' })
            } catch { if (active && current===generation) setState({status:'ready',session:null,event:'SIGNED_OUT'}) }
          },0)
          return
        }
        if (active) setState(isDeletedSession(session) ? { status:'ready',session:null,event:'ACCOUNT_DELETED' } : { status: 'ready', session, event })
      }).data.subscription
    }).catch(() => { if (active) setState({ status: 'unavailable', session: null }) })
    return () => { active = false; subscription?.unsubscribe(); window.removeEventListener(deletedSessionEvent,filterDeleted); window.removeEventListener('storage',onStorage) }
  }, [])
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth requires AuthProvider')
  return value
}
