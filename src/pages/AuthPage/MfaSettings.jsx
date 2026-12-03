import { useCallback, useEffect, useState } from 'react'
import { useMessages } from '../../context/LanguageContext.jsx'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import styles from './AuthPage.module.css'

export function MfaSettings() {
  const { t } = useMessages('auth')
  const [view, setView] = useState({ status: 'loading' })
  const [enrollment, setEnrollment] = useState(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const refresh = useCallback(async () => {
    try {
      const mfa = getSupabaseClient().auth.mfa
      const [factors, assurance] = await Promise.all([mfa.listFactors(), mfa.getAuthenticatorAssuranceLevel()])
      if (factors.error || assurance.error) throw new Error('MFA unavailable')
      const factor = factors.data.totp.find(item => item.status === 'verified')
      setView({ status: 'ready', factor, assurance: assurance.data.currentLevel })
    } catch { setView({ status: 'error' }) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  async function enroll() {
    setBusy(true); setError(false)
    try {
      const mfa = getSupabaseClient().auth.mfa
      const factors = await mfa.listFactors()
      if (factors.error) throw factors.error
      // A restarted setup cannot recover its secret. Remove only unfinished
      // TOTP factors; verified factors and other factor types remain intact.
      for (const factor of factors.data.all.filter(item => item.factor_type === 'totp' && item.status === 'unverified')) {
        const removed = await mfa.unenroll({ factorId: factor.id })
        if (removed.error) throw removed.error
      }
      const result = await mfa.enroll({ factorType: 'totp' })
      if (result.error) throw result.error
      setEnrollment({ id: result.data.id, secret: result.data.totp.secret, qrCode: result.data.totp.qr_code })
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function cancel() {
    setBusy(true); setError(false)
    try {
      const result = await getSupabaseClient().auth.mfa.unenroll({ factorId: enrollment.id })
      if (result.error) throw result.error
      setEnrollment(null); setCode('')
    } catch { setError(true) } finally { setBusy(false) }
  }
  async function verify(event) {
    event.preventDefault(); setBusy(true); setError(false)
    try {
      const result = await getSupabaseClient().auth.mfa.challengeAndVerify({ factorId: enrollment?.id ?? view.factor.id, code })
      if (result.error) throw result.error
      setEnrollment(null); setCode(''); await refresh()
    } catch { setError(true) } finally { setBusy(false) }
  }
  return <section id="account-security" tabIndex={-1} className={styles.mfa}>
    <h2>{t('mfaTitle')}</h2>
    {view.status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {view.status === 'error' ? <p role="alert">{t('mfaLoadError')}</p> : null}
    {error ? <p role="alert" className={styles.error}>{t('mfaError')}</p> : null}
    {view.status === 'ready' && !view.factor && !enrollment ? <><p>{t('mfaSetupDescription')}</p><Button variant="secondary" onClick={enroll} disabled={busy}>{t('mfaStart')}</Button></> : null}
    {view.status === 'ready' && view.factor && view.assurance === 'aal2' && !enrollment ? <p role="status">{t('mfaVerified')}</p> : null}
    {view.status === 'ready' && (enrollment || (view.factor && view.assurance !== 'aal2')) ? <>
      {enrollment ? <><p>{t('mfaEnterSecret')}</p>{enrollment.qrCode ? <img className={styles.qrCode} src={enrollment.qrCode} alt={t('mfaQrAlt')} /> : null}<code className={styles.secret} data-testid="mfa-secret" dir="ltr">{enrollment.secret}</code></> : <p>{t('mfaChallengeDescription')}</p>}
      <form className={styles.form} onSubmit={verify}>
        <label>{t('mfaCode')}<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value)} /></label>
        <Button type="submit" disabled={busy}>{t(busy ? 'working' : 'mfaVerify')}</Button>
        {enrollment ? <Button variant="secondary" onClick={cancel} disabled={busy}>{t('mfaCancel')}</Button> : null}
      </form>
    </> : null}
  </section>
}
