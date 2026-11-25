import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { cacheVersion, precacheList } from './src/offline/precache.ts'

/** F-075: after a build, write sw.js with the list of built files for offline play. */
function offline(): Plugin {
  let outDir = 'dist'
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(name => statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)])
  return {
    name: 'bricks-offline',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const files = precacheList(walk(outDir).map(file => relative(outDir, file).split('\\').join('/')))
      const source = readFileSync(resolve(__dirname, 'src/offline/sw-source.js'), 'utf8')
      const version = cacheVersion(files, readFileSync(join(outDir, 'index.html'), 'utf8'))
      writeFileSync(join(outDir, 'sw.js'), `self.BRICKS_OFFLINE = ${JSON.stringify({ version, files })}\n${source}`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs let the same build run under /bricks/ on GitHub Pages.
  base: './',
  plugins: [react(), offline()],
})
