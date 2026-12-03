export function createRoadmapLoader(importers, resolve) {
  const loaded = new Map()
  const pending = new Map()

  return function loadRoadmap(id) {
    if (!importers.has(id)) return Promise.resolve(null)
    if (loaded.has(id)) return Promise.resolve(loaded.get(id))
    if (pending.has(id)) return pending.get(id)

    const request = Promise.resolve()
      .then(() => importers.get(id)())
      .then((data) => {
        const roadmap = resolve(data, id)
        loaded.set(id, roadmap)
        return roadmap
      })
      .finally(() => pending.delete(id))
    pending.set(id, request)
    return request
  }
}
