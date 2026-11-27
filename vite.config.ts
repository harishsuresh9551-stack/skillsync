import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import deployment from './vercel.json'

export default defineConfig({
  plugins: [react(), tailwind()],
  base: './',
  build: {
    rollupOptions: { output: { manualChunks: { charts: ['recharts'] } } },
  },
  preview: {
    headers: Object.fromEntries(deployment.headers[0].headers.map(({ key, value }) => [key, value])),
  },
})
