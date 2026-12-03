import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { normalizePath } from 'vite'
import { mainTracks } from '../src/data/catalog.js'
import { supportedLanguages } from '../src/i18n/preference.js'
import { activeSpecializations, curriculumSources, summarizeCurriculum } from '../src/lib/curriculumStatistics.js'

const id = 'virtual:careerx-curriculum-statistics'
const resolvedId = '\0' + id
const sources = curriculumSources.map((path) => normalizePath(fileURLToPath(new URL(`../src/data/${path}`, import.meta.url))))

export function curriculumStatisticsPlugin() {
  return {
    name: 'careerx-curriculum-statistics',
    resolveId(source) {
      if (source === id) return resolvedId
    },
    load(source) {
      if (source !== resolvedId) return
      const roadmaps = sources.map((path) => {
        this.addWatchFile(path)
        return JSON.parse(readFileSync(path, 'utf8'))
      })
      const statistics = {
        tracks: mainTracks.length,
        specializations: activeSpecializations.length,
        ...summarizeCurriculum(roadmaps),
        languages: supportedLanguages.length,
      }
      return `export default ${JSON.stringify(statistics)}`
    },
    handleHotUpdate({ file, modules, server }) {
      if (!sources.includes(file)) return
      const metadata = server.moduleGraph.getModuleById(resolvedId)
      if (metadata) return [...new Set([...modules, metadata])]
    },
  }
}
