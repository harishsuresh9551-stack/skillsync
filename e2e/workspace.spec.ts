
import { expect, test as base, type BrowserContext } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { body, docx, pdf, projects, txt } from './fixtures'

const test = base.extend<{ browserErrors: void }>({
  browserErrors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.location().url + ' ' + message.text())
    })
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})

function watchUnexpectedRequests(context: BrowserContext, baseURL: string) {
  const unexpected: string[] = []
  const site = new URL(baseURL)
  context.on('request', request => {
    const url = new URL(request.url())
    if (!['http:', 'https:'].includes(url.protocol)) return
    const relativePath = url.pathname.startsWith(site.pathname) ? url.pathname.slice(site.pathname.length) : null
    const staticAsset = relativePath !== null && /^(?:assets\/|pdfjs\/|favicon\.png$)/.test(relativePath)
    if (url.origin !== site.origin || url.search || request.method() !== 'GET' || (relativePath !== '' && !staticAsset)) {
      unexpected.push(request.method() + ' ' + url.pathname)
    }
  })
  return unexpected
}

test('landing, checks, local job comparison and report download', async ({ page, context, baseURL }) => {
  const unexpected = watchUnexpectedRequests(context, baseURL!)
  const response = await page.goto('./')
  expect(response?.ok()).toBe(true)
  const csp = response?.headers()['content-security-policy'] ??
    await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(csp).toContain("connect-src 'self'")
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
  await page.getByText('Power BI', { exact: true }).click()
  await expect(page.getByText('If you have this skill', { exact: false })).toBeVisible()
  const tableau = page.locator('.skill').filter({ has: page.getByText('Tableau', { exact: true }) })
  await tableau.locator('summary').click()
  await expect(tableau.getByText(/Resume.*Built SQL dashboards/)).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download report' }).click()
  const report = await pending
  expect(report.suggestedFilename()).toBe('SkillSync-Analysis.html')
  const html = await readFile((await report.path())!, 'utf8')
  expect(html).toContain('Weighted skill coverage: 57%')
  expect(html).toContain("default-src 'none'")
  expect(html.match(/<article>/g)).toHaveLength(68)
  expect(unexpected).toEqual([])
})

for (const fixture of [
  { name: 'Synthetic.txt', mime: 'text/plain', buffer: txt },
  { name: 'Synthetic.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: docx() },
  { name: 'Synthetic.pdf', mime: 'application/pdf', buffer: pdf() },
]) {
  test('extracts and previews ' + fixture.name, async ({ page, context, baseURL }) => {
    const unexpected = watchUnexpectedRequests(context, baseURL!)
    await page.goto('./')
    await page.getByLabel('Resume file', { exact: true }).setInputFiles({ name: fixture.name, mimeType: fixture.mime, buffer: fixture.buffer })
    await expect(page.getByText(fixture.name)).toBeVisible()
    await expect(page.getByRole('img', { name: /^Resume quality score \d+ out of 100$/ })).toBeVisible()
    await page.getByRole('button', { name: 'Resume preview' }).click()
    const preview = page.getByLabel('Extracted text', { exact: true })
    expect((await preview.innerText()).split('\n').map(line => line.trim()).filter(Boolean)).toEqual(body)
    await page.getByRole('searchbox', { name: 'Search resume text' }).fill('SQL')
    await expect(page.locator('mark').first()).toHaveText('SQL')
    if (fixture.mime === 'application/pdf') {
      await page.getByRole('button', { name: 'Next page' }).click()
      await expect(page.getByText('2 / 2')).toBeVisible()
      expect((await preview.innerText()).split('\n').map(line => line.trim()).filter(Boolean)).toEqual(projects)
      await expect(page.getByText('0 matching lines')).toBeVisible()
      await page.getByLabel('Search all pages').check()
      await expect(page.locator('mark').first()).toHaveText('SQL')
    }
    await page.getByRole('button', { name: 'Clear resume' }).click()
    await expect(page.getByText('Morgan_Vale_Resume.txt')).toBeVisible()
    expect(unexpected).toEqual([])
  })
}

test('recovers from an unreadable PDF and accepts a dropped resume', async ({ page }) => {
  await page.goto('./')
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

test('an uploaded TXT resume can be scored, compared and exported offline', async ({ page, context }) => {
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Choose resume' })).toBeEnabled()
  await context.setOffline(true)
  await page.getByLabel('Resume file', { exact: true }).setInputFiles({ name: 'Offline.txt', mimeType: 'text/plain', buffer: txt })
  await expect(page.getByText('Offline.txt')).toBeVisible()
  await expect(page.getByRole('img', { name: /^Resume quality score \d+ out of 100$/ })).toBeVisible()
  await page.getByRole('button', { name: 'Job match' }).click()
  await page.getByLabel('Job description').fill('Requirements\nSQL and Power BI\nPreferred skills\nExcel')
  await page.getByRole('button', { name: 'Compare skills' }).click()
  await expect(page.getByText('57%')).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download report' }).click()
  const report = await pending
  expect(await readFile((await report.path())!, 'utf8')).toContain('Weighted skill coverage: 57%')
  const storage = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
  }))
  expect(storage).toEqual({ local: 0, session: 0, databases: 0 })
  await context.setOffline(false)
  await page.reload()
  await expect(page.getByText('Morgan_Vale_Resume.txt')).toBeVisible()
})

test('small screen navigation and dashboard do not overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 850 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused()
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Analyzer', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible()
  await page.getByRole('button', { name: 'Job match' }).click()
  await page.getByRole('button', { name: 'Try sample posting' }).click()
  await expect(page.getByText('Weighted skill coverage')).toBeVisible()
  for (const width of [320, 375, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('header navigation, score explanation, categories and all findings are usable', async ({ page }) => {
  await page.goto('./')
  for (const [name, id] of [['How it works', 'method'], ['Privacy', 'privacy'], ['Analyzer', 'analysis']]) {
    await page.getByRole('link', { name, exact: true }).click()
    expect(new URL(page.url()).hash).toBe('#' + id)
  }
  await page.getByRole('link', { name: 'SkillSync home' }).click()
  expect(new URL(page.url()).hash).toBe('#top')
  await page.getByRole('button', { name: 'Check my resume' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Choose resume' })).toBeFocused()
  await page.getByRole('button', { name: 'Overview' }).click()
  await page.getByText('How scoring works', { exact: true }).click()
  await expect(page.getByText(/percentage of applicable points/)).toBeVisible()
  await page.getByRole('button', { name: /^ATS readability/ }).click()
  await expect(page.getByLabel('Filter by category')).toHaveValue('ATS readability')
  await page.getByLabel('Filter by category').selectOption('all')
  await expect(page.getByText('68 of 68 checks')).toBeVisible()
  const findings = page.locator('.findings details')
  await expect(findings).toHaveCount(68)
  for (const finding of await findings.all()) {
    await finding.locator('summary').press('Enter')
    await expect(finding.locator('.finding-detail p').first()).toBeVisible()
    await finding.locator('summary').press('Enter')
  }
  await page.getByRole('button', { name: 'Overview' }).click()
  await page.getByRole('button', { name: 'View findings' }).click()
  await expect(page.getByLabel('Filter by status')).toHaveValue('review')
})

test('shows loading and recovers from unsupported, empty, oversized and corrupt files', async ({ page }) => {
  await page.goto('./')
  const input = page.getByLabel('Resume file', { exact: true })
  const errors = [
    ['Resume.png', Buffer.from('image'), 'Choose a PDF, DOCX, or TXT'],
    ['Empty.txt', Buffer.alloc(0), 'The file is empty'],
    ['Oversized.txt', Buffer.alloc(10 * 1024 ** 2 + 1, 65), 'exceeds the 10 MB limit'],
    ['Corrupt.docx', Buffer.from('invalid zip'), 'This DOCX could not be opened'],
    ['Bad-archive.docx', docx({ '../unsafe.xml': Buffer.from('<sample/>') }), 'invalid archive path'],
    ['Broken.pdf', Buffer.from('invalid pdf'), 'does not contain a PDF header'],
  ] as const
  for (const [name, buffer, message] of errors) {
    await input.setInputFiles({ name, mimeType: 'application/octet-stream', buffer })
    await expect(page.getByRole('alert')).toContainText(message)
    await expect(page.getByRole('button', { name: 'Choose resume' })).toBeEnabled()
  }
  let proceed!: () => void
  const gate = new Promise<void>(resolve => { proceed = resolve })
  await page.context().route('**/docx.worker-*.js', async route => { await gate; await route.continue() })
  try {
    await input.setInputFiles({ name: 'Recover.docx', mimeType: 'application/octet-stream', buffer: docx() })
    await expect(page.getByRole('button', { name: 'Analyzing locally…' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Try sample resume' })).toBeDisabled()
    await expect(page.getByRole('alert')).toHaveCount(0)
  } finally {
    proceed()
  }
  await expect(page.getByText('Recover.docx')).toBeVisible()
})

test('job matching handles an unsupported posting and clears outdated results', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Job match' }).click()
  const compare = page.getByRole('button', { name: 'Compare skills' })
  const posting = page.getByLabel('Job description')
  await expect(compare).toBeDisabled()
  await posting.fill('A new position with an unspecified role')
  await compare.click()
  await expect(page.getByText('No skills from the supported vocabulary were found.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Try sample posting' }).click()
  await expect(page.getByText('Weighted skill coverage', { exact: true })).toBeVisible()
  await posting.fill('SQL required, Power BI preferred.')
  await expect(page.getByText('Weighted skill coverage', { exact: true })).toHaveCount(0)
  await compare.click()
  await expect(page.getByText('75%')).toBeVisible()
})
