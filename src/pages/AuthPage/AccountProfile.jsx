import { useEffect, useState } from 'react'
import { useMessages } from '../../context/LanguageContext.jsx'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import styles from './AuthPage.module.css'

const fields = ['full_name', 'university', 'faculty', 'department', 'graduation_year', 'bio']
const columns = fields.join(',')

export function AccountProfile({ userId }) {
  const { t } = useMessages('auth')
  const [profile, setProfile] = useState(null)
  const [state, setState] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setState('loading')
    getSupabaseClient().from('careerx_profiles').select(columns).eq('user_id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error || !data) { setState('error'); return }
        setProfile(Object.fromEntries(fields.map(field => [field, String(data[field] ?? '')])))
        setState('ready')
      }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [userId, attempt])
  async function save(event) {
    event.preventDefault(); setState('saving')
    try {
      const values = Object.fromEntries(fields.map(field => {
        const value = profile[field].trim()
        return [field, value ? field === 'graduation_year' ? Number(value) : value : null]
      }))
      const { data, error } = await getSupabaseClient().from('careerx_profiles').update(values).eq('user_id', userId).select(columns).maybeSingle()
      if (error || !data) throw new Error('Profile update failed')
      setProfile(Object.fromEntries(fields.map(field => [field, String(data[field] ?? '')])))
      setState('saved')
    } catch { setState('saveError') }
  }
  return <section id="profile-settings" tabIndex={-1} className={styles.mfa}>
    <h2>{t('profileTitle')}</h2>
    {state === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {state === 'error' ? <><p role="alert">{t('profileLoadError')}</p><Button variant="secondary" onClick={() => setAttempt(value => value + 1)}>{t('profileRetry')}</Button></> : null}
    {state === 'saved' ? <p role="status" className={styles.success}>{t('profileSaved')}</p> : null}
    {state === 'saveError' ? <p role="alert" className={styles.error}>{t('profileSaveError')}</p> : null}
    {profile && state !== 'error' && state !== 'loading' ? <form className={styles.form} onSubmit={save}>
      {fields.map(field => <label key={field}>{t(`profileFields.${field}`)}<input name={field} type={field === 'graduation_year' ? 'number' : 'text'} min={field === 'graduation_year' ? 1900 : undefined} max={field === 'graduation_year' ? 2200 : undefined} value={profile[field]} maxLength={field === 'bio' ? 1000 : field === 'full_name' ? 120 : 150} onChange={event => setProfile(current => ({ ...current, [field]: event.target.value }))} /></label>)}
      <Button type="submit" disabled={state === 'saving'}>{t(state === 'saving' ? 'working' : 'profileSave')}</Button>
    </form> : null}
  </section>
}
