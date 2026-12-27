import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        landing: 'index.html',
        app: 'app/index.html',
        brandGuideline: 'brand guideline/index.html',
        brandComponents: 'brand guideline/components.html',
      },
    },
  },
})
