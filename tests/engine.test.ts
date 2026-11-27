
import { describe, expect, it } from 'vitest'
import { analyzeResume } from '../src/engine/analyze'
import { extractResume, MAX_BYTES, pdfPage, validateFile } from '../src/engine/document'
import { buildReport } from '../src/engine/report'
import { extractSkills, matchJob } from '../src/engine/skills'
import { sampleJob, sampleResume } from '../src/sample'

describe('resume diagnostics', () => {
  it('produces 68 distinct explained checks with weighted applicable scoring', () => {
    const analysis = analyzeResume(sampleResume)
    expect(analysis.checks).toHaveLength(68)
    expect(new Set(analysis.checks.map(check => check.id)).size).toBe(68)
    expect(analysis.checks.every(check => check.evidence && check.advice)).toBe(true)
    const applicable = analysis.checks.filter(check => check.status !== 'skip')
    expect(analysis.score).toBe(Math.round(applicable.filter(check => check.status === 'pass').reduce((sum, check) => sum + check.weight, 0) / applicable.reduce((sum, check) => sum + check.weight, 0) * 100))
    expect(analysis.checks.find(check => check.id === 'pages-readable')?.status).toBe('skip')
    expect(analysis.recommendations.map(check => check.id)).toContain('spelling')
  })

  it('detects structural and writing problems in free text', () => {
    const result = analyzeResume({ ...sampleResume, pages: [{ text: 'Morgan Vale\nEducation\nSkills\nSQL\nExperience\n- They has recieved the the reports.\n- I was on the team.\nExperience\n2026 - 2024' }] })
    const issues = result.checks.filter(check => check.status === 'review').map(check => check.id)
    expect(issues).toEqual(expect.arrayContaining(['email', 'empty-sections', 'repeated-sections', 'date-order', 'agreement', 'repeated-word', 'spelling', 'pronouns']))
  })
})

describe('job matching', () => {
  it('normalizes aliases and rejects ambiguous or negated mentions', () => {
    const skills = extractSkills('Go to the office. R&D. No experience in Python.\nBuilt REST APIs with Postgres and Node.js.\nSkills: R, Javascript, C++, C#')
    expect(skills.map(skill => skill.name)).toEqual(['C#', 'C++', 'JavaScript', 'Node.js', 'PostgreSQL', 'R', 'REST APIs'])
    expect(skills.find(skill => skill.name === 'PostgreSQL')).toMatchObject({ demonstrated: true, evidence: expect.stringContaining('Postgres') })
  })

  it('uses distinct required, preferred and mentioned weights', () => {
    const skills = extractSkills('Produced SQL reports and maintained Python scripts.')
    const result = matchJob(skills, 'Requirements\nSQL and Docker\nPreferred qualifications\nPython\nResponsibilities\nUse Excel')
    expect(result).toMatchObject({ score: 44, requiredMatched: 1, requiredCount: 2 })
    expect(result.missing.map(pair => pair.job.name)).toEqual(['Docker', 'Microsoft Excel'])
    expect(matchJob(skills, 'An unrecognized role').score).toBeNull()
  })

  it('matches the sample and gives absence-of-evidence suggestions', () => {
    const result = matchJob(analyzeResume(sampleResume).skills, sampleJob)
    expect(result.score).toBeGreaterThan(0)
    expect(result.missing.some(pair => pair.job.name === 'Power BI')).toBe(true)
  })
})

describe('document boundaries and reports', () => {
  it('rejects unsupported, empty and oversized files', () => {
    expect(() => validateFile({ name: 'test.png', size: 10 })).toThrow('PDF, DOCX, or TXT')
    expect(() => validateFile({ name: 'test.txt', size: 0 })).toThrow('empty')
    expect(() => validateFile({ name: 'test.txt', size: MAX_BYTES + 1 })).toThrow('10 MB')
    expect(validateFile({ name: 'test.PDF', size: MAX_BYTES })).toBe('pdf')
  })

  it('reads local TXT data and normalizes line endings', async () => {
    const result = await extractResume(new File(['\uFEFFMorgan Vale\r\nExperience\r\n- Built SQL reports.'], 'test.txt'))
    expect(result.pages[0].text).toBe('Morgan Vale\nExperience\n- Built SQL reports.')
    const utf16 = new Uint8Array([255, 254, 65, 0, 66, 0])
    expect((await extractResume(new File([utf16], 'utf16.txt'))).pages[0].text).toBe('AB')
    await expect(extractResume(new File([new Uint8Array([0, 0, 65, 66])], 'bad.txt'))).rejects.toThrow('No readable text')
  })

  it('detects repeated wide gaps and small text in positioned PDF text', () => {
    const runs = Array.from({ length: 5 }, (_, i) => [
      { str: 'One', width: 18, dir: 'ltr', transform: [8, 0, 0, 8, 50, 700 - i * 20] },
      { str: 'Two', width: 18, dir: 'rtl', transform: [8, 0, 0, 8, 350, 700 - i * 20] },
    ]).flat()
    expect(pdfPage(runs, 600)).toMatchObject({ possibleColumns: true, smallText: true, mixedDirection: true })
  })

  it('escapes document excerpts in standalone reports', () => {
    const resume = { ...sampleResume, pages: [{ text: 'Skills\nSQL <script>danger</script>\nExperience\n- Insert company <img src=x>' }] }
    const analysis = analyzeResume(resume)
    const job = matchJob(analysis.skills, 'SQL required <script>')
    const html = buildReport('<script>alert(1)</script>', analysis, job)
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x>')
    expect(html).toContain('&lt;img src=x&gt;')
    expect(html).toContain('Job comparison')
  })
})
