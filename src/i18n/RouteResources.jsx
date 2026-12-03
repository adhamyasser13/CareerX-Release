import { useEffect, useState } from 'react'
import { Button } from '../components/Button/Button.jsx'
import { StateMessage } from '../components/StateMessage/StateMessage.jsx'
import { useMessages } from '../context/LanguageContext.jsx'
import { i18n } from './instance.js'
import { loadRouteNamespace } from './resources.js'

// Load both locales for this route before its first mount. A language change then
// updates text in place without suspending an active player, quiz, or form.
export function RouteResources({ namespaces, children }) {
  const { t } = useMessages('common')
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(false)
  const [, setRevision] = useState(0)
  const ready = namespaces.every((name) => ['en', 'ar'].every((language) => i18n.hasResourceBundle(language, name)))
  const names = namespaces.join(',')

  useEffect(() => {
    if (ready) return undefined
    let active = true
    Promise.all(names.split(',').flatMap((name) => ['en', 'ar'].map((language) => loadRouteNamespace(language, name))))
      .then(() => { if (active) setRevision((value) => value + 1) })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [names, ready, attempt])

  if (!ready) {
    return <StateMessage title={t(error ? 'resourceError' : 'loading')} action={error
      ? <Button onClick={() => { setError(false); setAttempt((value) => value + 1) }}>{t('retry')}</Button>
      : null} />
  }
  return children
}
