
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch(process.env.SKILLSYNC_CHROMIUM ? { executablePath: process.env.SKILLSYNC_CHROMIUM } : {})
await mkdir('docs/screenshots', { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:4173/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/screenshots/landing.png' })
  await page.locator('#analysis').screenshot({ path: 'docs/screenshots/dashboard.png' })
  await page.setViewportSize({ width: 390, height: 900 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: 'docs/screenshots/mobile.png' })
} finally {
  await browser.close()
}
