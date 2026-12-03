import { useEffect, useState } from 'react'
import { useMessages } from '../../context/LanguageContext.jsx'
import { getSupabaseClient } from '../../lib/supabase/client.js'
import { getAccountSession } from '../../lib/accountRpc.js'
import { isMissingAvatar } from '../../lib/avatarResponse.js'
import { Button } from '../../components/Button/Button.jsx'
import styles from './AuthPage.module.css'

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxSize = 2 * 1024 * 1024

export function AccountAvatar({ userId, sessionId }) {
  const { t } = useMessages('auth')
  const [picture, setPicture] = useState(null)
  const [file, setFile] = useState(null)
  const [state, setState] = useState('ready')
  const [loadState, setLoadState] = useState('loading')
  const [version, setVersion] = useState(0)
  const client = getSupabaseClient()
  const origin = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const path = `/storage/v1/object/careerx-avatars/${encodeURIComponent(userId)}/avatar`

  useEffect(() => {
    let active = true, url
    async function load() {
      setLoadState('loading')
      try {
        const session = await getAccountSession(client, userId, sessionId)
        const response = await fetch(new URL(path.replace('/object/', '/object/authenticated/'), origin), { headers: { apikey: key, Authorization: `Bearer ${session.access_token}` }, cache: 'no-store' })
        const missing = await isMissingAvatar(response)
        if (missing) { if (active) { setPicture(null); setLoadState('ready') }; return }
        if (!response.ok) throw new Error('Avatar unavailable')
        const blob = await response.blob()
        if (!allowed.has(blob.type) || blob.size > maxSize) throw new Error('Invalid avatar')
        url = URL.createObjectURL(blob)
        if (active) { setPicture(url); setLoadState('ready') }
        else URL.revokeObjectURL(url)
      } catch { if (active) { setPicture(null); setLoadState('error') } }
    }
    load()
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [client, key, origin, path, sessionId, userId, version])

  async function upload(event) {
    event.preventDefault()
    if (!file || !allowed.has(file.type) || file.size === 0 || file.size > maxSize) { setState('invalid'); return }
    setState('saving')
    try {
      const session = await getAccountSession(client, userId, sessionId)
      const response = await fetch(new URL(path, origin), { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, 'Content-Type': file.type, 'x-upsert': 'true' }, body: file })
      if (!response.ok) throw new Error('Avatar upload failed')
      setFile(null); event.target.reset(); setState('saved'); setVersion(value => value + 1)
    } catch { setState('error') }
  }
  async function remove() {
    setState('saving')
    try {
      const session = await getAccountSession(client, userId, sessionId)
      const response = await fetch(new URL('/storage/v1/object/careerx-avatars', origin), { method: 'DELETE', headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [`${userId}/avatar`] }) })
      if (!response.ok) throw new Error('Avatar removal failed')
      setState('saved'); setVersion(value => value + 1)
    } catch { setState('error') }
  }
  return <section className={styles.mfa}>
    <h2>{t('avatarTitle')}</h2>
    {loadState === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {loadState === 'error' ? <><p role="alert" className={styles.error}>{t('avatarLoadError')}</p><Button type="button" variant="secondary" onClick={() => setVersion(value => value + 1)}>{t('profileRetry')}</Button></> : null}
    {picture ? <img src={picture} alt={t('avatarAlt')} width="96" height="96" style={{ borderRadius: '50%', objectFit: 'cover' }} /> : null}
    <p>{t('avatarInstructions')}</p>
    {state === 'invalid' || state === 'error' ? <p role="alert" className={styles.error}>{t(state === 'invalid' ? 'avatarInvalid' : 'avatarError')}</p> : null}
    {state === 'saved' ? <p role="status" className={styles.success}>{t('avatarSaved')}</p> : null}
    <form className={styles.form} onSubmit={upload}>
      <label>{t('avatarChoose')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0] ?? null)} /></label>
      <Button type="submit" disabled={state === 'saving'}>{t('avatarUpload')}</Button>
      {picture ? <Button type="button" variant="secondary" onClick={remove} disabled={state === 'saving'}>{t('avatarRemove')}</Button> : null}
    </form>
  </section>
}
