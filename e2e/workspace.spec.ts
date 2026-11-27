
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { docx, pdf, txt } from './fixtures'

test('landing, checks, local job comparison and report download', async ({ page, baseURL }) => {
  const external: string[] = []
  page.on('request', request => {
    if (request.url().startsWith('http') && !request.url().startsWith(baseURL + '/')) external.push(request.url())
  })
  const response = await page.goto('/')
  expect(response?.headers()['content-security-policy']).toContain("connect-src 'self'")
  await expect(page.getByRole('heading', { level: 1 })).toContainText('really says')
  await page.getByRole('button', { name: 'Try sample resume' }).click()
  await page.getByRole('button', { name: 'All checks' }).click()
  await expect(page.getByText('68 of 68 checks')).toBeVisible()
  await page.getByLabel('Filter by status').selectOption('review')
  await page.getByText('Common misspellings', { exact: true }).click()
  await expect(page.getByText(/Found.*recieved/)).toBeVisible()
  await page.getByRole('button', { name: 'Job match' }).click()
  await page.getByLabel('Job description').fill('Requirements\nSQL and Power BI\nPreferred skills\nTableau')
  await page.getByRole('button', { name: 'Compare skills' }).click()
  await expect(page.getByText('57%')).toBeVisible()
  await expect(page.getByText('Power BI', { exact: true })).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download report' }).click()
  const report = await pending
  expect(report.suggestedFilename()).toBe('SkillSync-Analysis.html')
  expect(await readFile((await report.path())!, 'utf8')).toContain('Weighted skill coverage: 57%')
  expect(external).toEqual([])
})

for (const fixture of [
  { name: 'Synthetic.txt', mime: 'text/plain', buffer: txt },
  { name: 'Synthetic.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docx() },
  { name: 'Synthetic.pdf', mime: 'application/pdf', buffer: pdf() },
]) {
  test('extracts and previews ' + fixture.name, async ({ page, baseURL }) => {
    const failures: string[] = []
    const uploads: string[] = []
    page.on('pageerror', error => failures.push(error.message))
    page.on('request', request => {
      if (request.url().startsWith('http') && (!request.url().startsWith(baseURL + '/') || request.method() !== 'GET')) uploads.push(request.url())
    })
    await page.goto('/')
    await page.getByLabel('Resume file', { exact: true }).setInputFiles({ name: fixture.name, mimeType: fixture.mime, buffer: fixture.buffer })
    await expect(page.getByText(fixture.name)).toBeVisible()
    await page.getByRole('button', { name: 'Resume preview' }).click()
    await page.getByRole('searchbox', { name: 'Search resume text' }).fill('SQL')
    await expect(page.locator('mark').first()).toHaveText('SQL')
    if (fixture.mime === 'application/pdf') {
      await page.getByRole('button', { name: 'Next page' }).click()
      await expect(page.getByText('2 / 2')).toBeVisible()
      await expect(page.getByText('0 matching lines')).toBeVisible()
      await page.getByLabel('Search all pages').check()
      await expect(page.locator('mark').first()).toHaveText('SQL')
    }
    await page.getByRole('button', { name: 'Clear resume' }).click()
    await expect(page.getByText('Morgan_Vale_Resume.txt')).toBeVisible()
    expect(failures).toEqual([])
    expect(uploads).toEqual([])
  })
}

test('recovers from an unreadable PDF and accepts a dropped resume', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Resume file', { exact: true }).setInputFiles({ name: 'Scan.pdf', mimeType: 'application/pdf', buffer: pdf(true) })
  await expect(page.getByRole('alert')).toContainText('No readable text')
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    data.items.add(new File(['Morgan Vale\nExperience\n- Built a system in Java.'], 'Dropped.txt', { type: 'text/plain' }))
    return data
  })
  await page.locator('.dropzone').dispatchEvent('drop', { dataTransfer: transfer })
  await expect(page.getByText('Dropped.txt')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('small screen navigation and dashboard do not overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 850 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Analyzer', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible()
  await page.getByRole('button', { name: 'Job match' }).click()
  await page.getByRole('button', { name: 'Try sample posting' }).click()
  await expect(page.getByText('Weighted skill coverage')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
