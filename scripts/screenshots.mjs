
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch(process.env.SKILLSYNC_CHROMIUM ? { executablePath: process.env.SKILLSYNC_CHROMIUM } : {})
try {
  await mkdir('docs/screenshots', { recursive: true })
  const url = process.env.SKILLSYNC_TEST_URL ??
    new URL(process.env.SKILLSYNC_PAGES_BASE || '/', 'http://127.0.0.1:4173').href
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const response = await page.goto(url)
  if (!response?.ok()) throw new Error('The screenshot target did not return a successful response.')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'docs/screenshots/landing.png' })

  await page.getByRole('button', { name: 'Try sample resume' }).click()
  await page.getByRole('heading', { name: 'Resume analysis' }).waitFor()
  const analysisTop = () => page.locator('#analysis').evaluate(section => {
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - 10)
  })
  await analysisTop()
  await page.screenshot({ path: 'docs/screenshots/dashboard.png' })

  await page.getByRole('button', { name: 'Job match' }).click()
  await page.getByRole('button', { name: 'Try sample posting' }).click()
  await page.getByText('Weighted skill coverage', { exact: true }).waitFor()
  await page.getByText('SQL', { exact: true }).click()
  await page.getByText('Power BI', { exact: true }).click()
  await page.setViewportSize({ width: 1440, height: 1180 })
  await analysisTop()
  await page.screenshot({ path: 'docs/screenshots/job-match.png' })

  await page.setViewportSize({ width: 390, height: 900 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: 'docs/screenshots/mobile.png' })
} finally {
  await browser.close()
}
