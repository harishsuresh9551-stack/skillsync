import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import deployment from './vercel.json'

const pagesBase = process.env.SKILLSYNC_PAGES_BASE
const headers = Object.fromEntries(deployment.headers[0].headers.map(({ key, value }) => [key, value]))
const pagesCsp = headers['Content-Security-Policy'].split('; ').filter(directive => !directive.startsWith('frame-ancestors ')).join('; ')

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: 'github-pages-content-security-policy',
      apply: 'build',
      transformIndexHtml: () => pagesBase ? [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: pagesCsp }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
      ] : [],
    },
  ],
  base: pagesBase || './',
  build: {
    rollupOptions: { output: { manualChunks: { charts: ['recharts'] } } },
  },
  preview: {
    headers: pagesBase ? undefined : headers,
  },
})
