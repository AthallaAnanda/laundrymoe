import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '../..')
const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8080'
const customerApiHost = process.env.VITE_CUSTOMER_API_HOST || 'app.localhost'

export default defineConfig({
  root: import.meta.dirname,
  publicDir: resolve(import.meta.dirname, 'public'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@laundrymoe/ui': resolve(repoRoot, 'packages/ui/src'),
      '@laundrymoe/domain': resolve(repoRoot, 'packages/domain/src'),
      '@laundrymoe/api-client': resolve(repoRoot, 'packages/api-client/src/index.ts'),
      '@laundrymoe/fixtures': resolve(repoRoot, 'packages/fixtures'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: false,
        headers: { Host: customerApiHost, Origin: `http://${customerApiHost}` },
      },
      '/dev-r2': {
        target: apiTarget,
        changeOrigin: false,
        headers: { Host: customerApiHost, Origin: `http://${customerApiHost}` },
      },
    },
  },
  build: {
    outDir: resolve(repoRoot, 'dist/customer'),
    emptyOutDir: true,
  },
})
