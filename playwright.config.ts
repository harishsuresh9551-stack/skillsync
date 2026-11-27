
import { defineConfig, devices } from '@playwright/test'

const deployedUrl = process.env.SKILLSYNC_TEST_URL
const localUrl = new URL(process.env.SKILLSYNC_PAGES_BASE || '/', 'http://127.0.0.1:4173').href
const liveUrl = deployedUrl && new URL(deployedUrl)
if (liveUrl && !liveUrl.pathname.endsWith('/')) liveUrl.pathname += '/'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  use: {
    ...devices['Desktop Chrome'],
    reducedMotion: 'reduce',
    baseURL: liveUrl ? liveUrl.href : localUrl,
    launchOptions: process.env.SKILLSYNC_CHROMIUM ? { executablePath: process.env.SKILLSYNC_CHROMIUM } : {},
  },
  webServer: deployedUrl ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: localUrl,
    reuseExistingServer: !process.env.CI,
  },
})
