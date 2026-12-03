import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useMessages } from '../../context/LanguageContext.jsx'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import { MfaSettings } from './MfaSettings.jsx'
import { AccountProfile } from './AccountProfile.jsx'
import { AccountAvatar } from './AccountAvatar.jsx'
import { AccountPreferences } from './AccountPreferences.jsx'
import { GuestProgressImport } from './GuestProgressImport.jsx'
import { accountSessionId, getAccountSession } from '../../lib/accountRpc.js'
import { markDeletedSession } from '../../lib/deletedSession.js'
import styles from './AuthPage.module.css'

export default function AuthPage({ reset = false }) {
  const { t } = useMessages('auth')
  const { session, status, event: authEvent } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState(() => new URLSearchParams(location.search).get('mode') === 'signup' ? 'register' : 'login')
  useEffect(() => { setMode(new URLSearchParams(location.search).get('mode') === 'signup' ? 'register' : 'login') }, [location.search])
  useEffect(() => {
    if (!session || !location.hash) return
    const target = document.getElementById(location.hash.slice(1))
    if (target) { target.scrollIntoView(); target.focus({ preventScroll: true }) }
  }, [location.hash, session])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (status === 'ready' && authEvent === 'ACCOUNT_DELETED' && !session) setNotice('accountDeleted')
    else if (authEvent === 'SIGNED_IN' && session) setNotice('')
  }, [status, authEvent, session?.user?.id])
  const [error, setError] = useState(false)
  const [deletionError, setDeletionError] = useState(false)
  const changeMode = (next) => { setMode(next); setNotice(''); setError(false); setPassword(''); if (next !== 'forgot') navigate(next === 'register' ? '/auth?mode=signup' : '/auth') }
  async function submit(event) {
    event.preventDefault()
    setPending(true); setNotice(''); setError(false)
    try {
      const auth = getSupabaseClient().auth
      let result
      if (reset) result = await auth.updateUser({ password })
      else if (mode === 'register') result = await auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth` } })
      else if (mode === 'forgot') result = await auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/reset` })
      else result = await auth.signInWithPassword({ email: email.trim(), password })
      if (result.error) throw result.error
      setPassword('')
      setNotice(reset ? 'passwordUpdated' : mode === 'register' ? 'checkEmail' : mode === 'forgot' ? 'recoverySent' : 'signedIn')
    } catch { setError(true) } finally { setPending(false) }
  }
  async function google() {
    setPending(true); setError(false)
    try {
      const result = await getSupabaseClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth` } })
      if (result.error) throw result.error
    } catch { setError(true); setPending(false) }
  }
  async function logout() {
    setPending(true); setError(false)
    try { const result = await getSupabaseClient().auth.signOut(); if (result.error) throw result.error; setNotice('signedOut') }
    catch { setError(true) } finally { setPending(false) }
  }
  async function logoutOtherDevices() {
    if (!window.confirm(t('logoutOthersConfirm'))) return
    setPending(true); setError(false); setNotice('')
    try {
      const client=getSupabaseClient(), current=await getAccountSession(client,session.user.id,accountSessionId(session.access_token))
      const result=await client.auth.admin.signOut(current.access_token,'others')
      if (result.error) throw result.error
      setNotice('logoutOthersSuccess')
    }
    catch { setError(true) } finally { setPending(false) }
  }
  async function deleteAccount() {
    if (!window.confirm(t('accountDeleteConfirm'))) return
    setPending(true); setDeletionError(false); setNotice('')
    try {
      const client=getSupabaseClient()
      const current=await getAccountSession(client,session.user.id,accountSessionId(session.access_token))
      const result=await client.functions.invoke('delete-account',{headers:{Authorization:`Bearer ${current.access_token}`},body:{requestId:crypto.randomUUID()},timeout:15000})
      if (result.error || result.data?.deleted!==true) throw new Error('Account deletion unavailable')
      // Do not sign out the SDK's current session: another tab may have
      // replaced it while this request was in flight.
      markDeletedSession(current)
    } catch { setDeletionError(true) } finally { setPending(false) }
  }
  const title = reset ? 'resetTitle' : mode === 'register' ? 'registerTitle' : mode === 'forgot' ? 'forgotTitle' : 'loginTitle'
  return <section className={styles.panel}>
    <h1>{t(title)}</h1>
    {status === 'unavailable' ? <p role="alert">{t('unavailable')}</p> : null}
    {status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {notice ? <p role="status" className={styles.success}>{t(notice)}</p> : null}
    {error ? <p role="alert" className={styles.error}>{t('error')}</p> : null}
    {status === 'ready' && !reset && session ? <div className={styles.actions}>
      <p>{t('accountActive')}</p><Button onClick={logout} disabled={pending}>{t('logout')}</Button><Button variant="secondary" onClick={logoutOtherDevices} disabled={pending}>{t('logoutOthers')}</Button><Button to="/dashboard" variant="secondary">{t('dashboard')}</Button>
      <Link to="/admin">{t('adminLink')}</Link>
      <MfaSettings key={session.user.id} />
      <AccountProfile key={session.user.id} userId={session.user.id} />
      {import.meta.env.VITE_AVATAR_STORAGE_ENABLED === 'true' ? <AccountAvatar key={`${session.user.id}:${accountSessionId(session.access_token)}`} userId={session.user.id} sessionId={accountSessionId(session.access_token)} /> : null}
      <AccountPreferences key={session.user.id} userId={session.user.id} />
      <GuestProgressImport key={`${session.user.id}:${accountSessionId(session.access_token)}`} session={session} />
      {import.meta.env.VITE_ACCOUNT_DELETION_ENABLED === 'true' ? <section>
        <h2>{t('accountDeleteTitle')}</h2><p>{t('accountDeleteDescription')}</p>
        {deletionError ? <p role="alert">{t('accountDeleteError')}</p> : null}
        <Button variant="secondary" onClick={deleteAccount} disabled={pending}>{t('accountDeleteAction')}</Button>
      </section> : null}
    </div> : null}
    {status === 'ready' && (!session || reset) ? <>
      {reset && !session ? <p role="alert">{t('resetUnavailable')}</p> : <form onSubmit={submit} className={styles.form}>
        {!reset ? <label>{t('email')}<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label> : null}
        {mode !== 'forgot' || reset ? <label>{t('password')}<input type="password" autoComplete={reset || mode === 'register' ? 'new-password' : 'current-password'} minLength={reset || mode === 'register' ? 8 : undefined} required value={password} onChange={e => setPassword(e.target.value)} /></label> : null}
        <Button type="submit" disabled={pending}>{t(pending ? 'working' : reset ? 'savePassword' : mode === 'register' ? 'register' : mode === 'forgot' ? 'sendRecovery' : 'login')}</Button>
      </form>}
      {!reset && mode === 'login' ? <Button variant="secondary" onClick={google} disabled={pending}>{t('google')}</Button> : null}
      {!reset ? <div className={styles.links}>
        <button type="button" onClick={() => changeMode(mode === 'register' ? 'login' : 'register')}>{t(mode === 'register' ? 'haveAccount' : 'createAccount')}</button>
        <button type="button" onClick={() => changeMode(mode === 'forgot' ? 'login' : 'forgot')}>{t(mode === 'forgot' ? 'backToLogin' : 'forgot')}</button>
      </div> : <Link to="/auth">{t('backToLogin')}</Link>}
    </> : null}
  </section>
}
