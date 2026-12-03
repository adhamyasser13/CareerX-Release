import { i18n } from './instance.js'

// Register the resolved response under its requested locale, independent of the UI selection.
const pending = new Map()
const resources = import.meta.glob('./ui/{en,ar}/{landing,catalog,discovery,learning,quiz,dashboard,about,auth,admin}.json', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
})

export function loadRouteNamespace(language, namespace) {
  const url = resources[`./ui/${language}/${namespace}.json`]
  if (!url) return Promise.reject(new Error(`Unknown translation namespace: ${namespace}`))
  return loadNamespace(language, namespace, async () => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Translation resource unavailable: ${namespace}`)
    return response.json()
  })
}

export function loadNamespace(language, namespace, load) {
  if (i18n.hasResourceBundle(language, namespace)) return Promise.resolve()
  const key = JSON.stringify([language, namespace])
  if (pending.has(key)) return pending.get(key)

  const request = Promise.resolve().then(load).then((messages) => {
    i18n.addResourceBundle(language, namespace, messages)
  }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}
