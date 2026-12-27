import { defineConfig } from 'vite'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  root: import.meta.dirname,
  publicDir: resolve(import.meta.dirname, 'public'),
  resolve: {
    alias: {
      '@laundrymoe/ui': resolve(repoRoot, 'packages/ui/src'),
      '/@ui': resolve(repoRoot, 'packages/ui/src'),
    },
  },
  build: {
    outDir: resolve(repoRoot, 'dist/landing'),
    emptyOutDir: true,
  },
})
