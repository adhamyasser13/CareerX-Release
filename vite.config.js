import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { curriculumStatisticsPlugin } from './scripts/curriculumStatisticsPlugin.js'
import { publicCurriculumPlugin } from './scripts/publicCurriculumPlugin.js'

export default defineConfig({
  plugins: [react(), curriculumStatisticsPlugin(), publicCurriculumPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    watch: { ignored: ['**/.rollback/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/src/data/tracks/**', '**/src/data/specialization-roadmaps/**', '**/.rollback/**', `${fileURLToPath(new URL('./supabase/', import.meta.url)).replaceAll('\\', '/')}**`] },
  },
})
