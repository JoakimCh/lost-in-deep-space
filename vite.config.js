import { defineConfig } from 'vite'
import { execSync } from 'node:child_process'
// The number on the title screen: the Pages workflow run that built it. 0 means a local build.
const git = c => { try { return execSync('git ' + c).toString().trim() } catch { return '' } }
const build = { n: +(process.env.GITHUB_RUN_NUMBER || 0), sha: git('rev-parse --short HEAD'), date: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC' }
export default defineConfig({
  base: './', build: { target: 'esnext', chunkSizeWarningLimit: 3000, rollupOptions: { input: ['index.html', 'blueprint.html', 'models.html', 'v2renderer/index.html'] } }, worker: { format: 'es' }, server: { host: true }, define: { __BUILD__: JSON.stringify(build) },
  plugins: [{ name: 'version', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(build) }) } }]
})
