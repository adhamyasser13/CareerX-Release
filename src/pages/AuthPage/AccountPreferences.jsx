import { useEffect, useState } from 'react'
import { useLanguage, useMessages } from '../../context/LanguageContext.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { Button } from '../../components/Button/Button.jsx'
import styles from './AuthPage.module.css'

const notificationFields = ['email', 'product_updates', 'learning_reminders']
const learningFields = ['autoplay', 'captions']
const columns = 'locale,theme,notifications,learning'

export function AccountPreferences({ userId }) {
  const { t } = useMessages('auth')
  const { setLanguage } = useLanguage()
  const { setPreference } = useTheme()
  const [settings, setSettings] = useState(null)
  const [state, setState] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setState('loading')
    getSupabaseClient().from('careerx_settings').select(columns).eq('user_id',userId).maybeSingle()
      .then(({data,error}) => {
        if (!active) return
        if (error || !data) { setState('error'); return }
        setSettings(data); setLanguage(data.locale); setPreference(data.theme); setState('ready')
      }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [userId,attempt,setLanguage,setPreference])
  async function save(event) {
    event.preventDefault(); setState('saving')
    try {
      const {data,error} = await getSupabaseClient().from('careerx_settings').update(settings).eq('user_id',userId).select(columns).maybeSingle()
      if (error || !data) throw new Error('Settings update failed')
      setSettings(data); setLanguage(data.locale); setPreference(data.theme); setState('saved')
    } catch { setState('saveError') }
  }
  function toggle(group, field, value) {
    setSettings(current => ({...current,[group]:{...current[group],[field]:value}}))
  }
  return <section className={styles.mfa}>
    <h2>{t('preferencesTitle')}</h2>
    {state === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {state === 'error' ? <><p role="alert">{t('preferencesLoadError')}</p><Button variant="secondary" onClick={() => setAttempt(value => value + 1)}>{t('profileRetry')}</Button></> : null}
    {state === 'saved' ? <p role="status" className={styles.success}>{t('preferencesSaved')}</p> : null}
    {state === 'saveError' ? <p role="alert" className={styles.error}>{t('preferencesSaveError')}</p> : null}
    {settings && state !== 'loading' && state !== 'error' ? <form className={styles.form} onSubmit={save}>
      <label>{t('preferenceLanguage')}<select name="account-locale" value={settings.locale} onChange={event => setSettings(current => ({...current,locale:event.target.value}))}><option value="en">{t('languageEnglish')}</option><option value="ar">{t('languageArabic')}</option></select></label>
      <label>{t('preferenceTheme')}<select name="account-theme" value={settings.theme} onChange={event => setSettings(current => ({...current,theme:event.target.value}))}><option value="light">{t('themeLight')}</option><option value="dark">{t('themeDark')}</option><option value="system">{t('themeSystem')}</option></select></label>
      {notificationFields.map(field => <label className={styles.check} key={field}><input type="checkbox" checked={settings.notifications?.[field] === true} onChange={event => toggle('notifications',field,event.target.checked)} />{t(`notificationFields.${field}`)}</label>)}
      {learningFields.map(field => <label className={styles.check} key={field}><input type="checkbox" checked={settings.learning?.[field] === true} onChange={event => toggle('learning',field,event.target.checked)} />{t(`learningFields.${field}`)}</label>)}
      <Button type="submit" disabled={state === 'saving'}>{t(state === 'saving' ? 'working' : 'preferencesSave')}</Button>
    </form> : null}
  </section>
}
