import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'


const prefix = 'virtual:careerx-roadmap/'
const manifest = 'virtual:careerx-roadmaps'
const root = fileURLToPath(new URL('../src/data/', import.meta.url))
const sources = new Map()
for (const directory of ['tracks', 'specialization-roadmaps']) {
  for (const name of readdirSync(`${root}/${directory}`)) {
    if (name.endsWith('.json')) sources.set(`${directory}/${name}`, `${root}/${directory}/${name}`)
  }
}

// Only the sanitized projection is returned to Vite. Canonical files stay on disk
// for trusted import and parity checks and are denied through the dev server.
export function publicCurriculumPlugin() {
  return {
    name: 'careerx-public-curriculum',
    resolveId(id) {
      if (id === manifest || (id.startsWith(prefix) && id.endsWith('.js') && sources.has(id.slice(prefix.length, -3)))) return `\0${id}`
    },
    load(id) {
      if (id === `\0${manifest}`) {
        const entries = [...sources.keys()].map((path) => `${JSON.stringify(`../data/${path}`)}: () => import(${JSON.stringify(prefix + path + '.js')})`)
        return `export default {${entries.join(',')}}`
      }
      if (!id.startsWith(`\0${prefix}`)) return
      const path = sources.get(id.slice(prefix.length + 1, -3))
      if (!path) return
      this.addWatchFile(path)
      const publicRoadmap = JSON.parse(readFileSync(path, 'utf8'))
      return `export default ${JSON.stringify(publicRoadmap)}`
    },
  }
}
