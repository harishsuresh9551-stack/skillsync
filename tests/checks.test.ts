
import { expect, it } from 'vitest'
import { analyzeResume } from '../src/engine/analyze'
import type { Resume } from '../src/engine/model'

const intro = 'Avery Rowan\navery.rowan@example.com | (202) 555-0164\n\nSummary\nOperations specialist with a background in service delivery, analysis, and cross-team reporting.'
const employment = 'Experience\nOperations Lead at Example Studio\nJan 2020 – Mar 2024'
const work = [
  '- Built SQL reports for 32 clients and reduced weekly reconciliation time by 18%.',
  '- Managed onboarding for 17 accounts and worked with regional coordinators to document intake decisions.',
  '- Created an internal guide describing handoffs, expected response times, and service ownership across teams.',
  '- Prepared weekly service briefs for operations managers and documented recurring delivery issues for future planning.',
  '- Trained colleagues to maintain shared dashboards, validate source data, and prepare monthly operating reviews.',
  '- Revised operating procedures after collecting feedback from regional service managers and quality reviewers.',
].join('\n')
const secondPage = 'Education\nBachelor of Science, Example University\nSkills\nSQL, Excel, Tableau'
const firstPage = [intro, employment, work].join('\n\n')
const baseline: Resume = { format: 'pdf', name: 'Avery_Rowan_Resume.pdf', bytes: 2500, pages: [{ text: firstPage }, { text: secondPage }], warnings: [] }
const change = (from: string, to: string): Resume => ({ ...baseline, pages: baseline.pages.map(page => ({ text: page.text.replace(from, to) })) })
const append = (text: string, first = firstPage): Resume => ({ ...baseline, pages: [{ text: first }, { text: secondPage + '\n' + text }] })
const replaceWork = (text: string) => change(work, text)
const prose = (count: number) => 'procedure '.repeat(count).trim()
type Case = [id: string, failing: Resume, passing?: Resume]
const cases: Case[] = [
  ['extractable', { ...baseline, pages: [{ text: 'Avery Rowan' }] }],
  ['pages-readable', { ...baseline, pages: [{ text: firstPage }, { text: '' }] }],
  ['email', change('avery.rowan@example.com', '')],
  ['email-header', append('avery.rowan@example.com', firstPage.replace('avery.rowan@example.com', ''))],
  ['phone', change('(202) 555-0164', '')],
  ['phone-header', append('(202) 555-0164', firstPage.replace('(202) 555-0164', ''))],
  ['email-unique', append('avery.operations@example.com')],
  ['encoding', append('Corrupted � text')],
  ['letter-spacing', append('S K I L L S')],
  ['broken-words', append('Improved docu-\nmentation')],
  ['pdf-columns', { ...baseline, pages: [{ text: firstPage, possibleColumns: true }] }],
  ['direction', { ...baseline, pages: [{ text: firstPage, mixedDirection: true }] }],
  ['parser-warnings', { ...baseline, warnings: ['Unsupported embedded element.'] }],
  ['name', change('Avery Rowan', 'avery.rowan@example.com')],
  ['experience', change('Experience\n', '')],
  ['education', change('Education\n', '')],
  ['skills', change('Skills\n', '')],
  ['empty-sections', append('Projects')],
  ['repeated-sections', append('Work History\nA previous role')],
  ['section-divider', change('Education\nBachelor', 'Education: Bachelor')],
  ['summary-position', append('Summary\nOne more introduction', firstPage.replace('\n\nSummary', ''))],
  ['summary-length', change('Operations specialist', prose(86) + ' Operations specialist')],
  ['experience-dates', change('Jan 2020 – Mar 2024', 'Earlier role')],
  ['date-ranges', change('Jan 2020 – Mar 2024', '2024')],
  ['date-order', change('Jan 2020 – Mar 2024', '09/2024 – 02/2024')],
  ['education-detail', change('Bachelor of Science, Example University', 'Evening classes')],
  ['skill-section-size', append(prose(121))],
  ['word-count', replaceWork('- Built SQL reports.'), append(prose(25))],
  ['word-limit', append(prose(1001))],
  ['contributions', replaceWork('- Built SQL reports for 12 clients.')],
  ['active-verbs', replaceWork('- Weekly reporting for managers.\n- Monthly notes for colleagues.')],
  ['impact-number', replaceWork('- Built SQL reports for the team.')],
  ['impact-frequency', replaceWork(['- Built 2 reports.', '- Created a guide.', '- Led a meeting.', '- Trained colleagues.', '- Prepared a handoff.'].join('\n'))],
  ['outcome-language', replaceWork('- Built SQL reports for the team.')],
  ['specific-tools', { ...baseline, pages: [{ text: firstPage.replace(work, '- Built internal reports.') }, { text: secondPage.replace('SQL, Excel, Tableau', 'Presentation notes') }] }],
  ['applied-skills', replaceWork('- Wrote short briefs about the handoff.')],
  ['passive-filler', replaceWork('Responsible for weekly meetings.\n- Built SQL reports.')],
  ['duplicate-bullets', replaceWork('- Built SQL reports.\n- Built SQL reports.')],
  ['cliches', append('A go-getter')],
  ['placeholders', append('[insert employer]')],
  ['references', append('References are available on request.')],
  ['spelling', append('Recieved feedback.')],
  ['repeated-word', append('Created a a checklist.')],
  ['pronouns', replaceWork('- I led the initiative.')],
  ['agreement', append('They has the records.')],
  ['article', append('Documented a outcome.')],
  ['punctuation-spacing', append('Delivered reports , briefs, and guides.')],
  ['exclamation', append('Improved output!!')],
  ['capitalization', replaceWork('- built SQL reports.')],
  ['long-sentences', append(prose(50))],
  ['weak-adverbs', append('Reported very strong results.')],
  ['confusables', append('I could of done that.')],
  ['casual-language', append('I gotta finish it.')],
  ['verb-repetition', replaceWork('- Built a report.\n- Built an intake guide.\n- Built a spreadsheet.\n- Built a checklist.')],
  ['file-name', { ...baseline, name: 'Untitled!.pdf' }],
  ['file-size', { ...baseline, bytes: 3 * 1024 ** 2 }],
  ['page-count', { ...baseline, pages: [...baseline.pages, { text: 'Third page' }, { text: 'Fourth page' }] }],
  ['font-size', { ...baseline, pages: [{ text: firstPage, smallText: true }] }],
  ['docx-tables', { ...baseline, format: 'docx', hasTables: true }, { ...baseline, format: 'docx', hasTables: false }],
  ['bullet-format', replaceWork('- Built reports.\n• Created guides.')],
  ['bullet-ending', replaceWork('- Built reports.\n- Created guides')],
  ['bullet-length', replaceWork('- Built ' + prose(37))],
  ['date-format', change('Jan 2020 – Mar 2024', 'Jan 2020 – 03/2024')],
  ['tabs', append('One\tTwo')],
  ['decorative-glyphs', append('🏆 Award')],
  ['long-lines', append('x'.repeat(321))],
  ['whitespace', append('Analyst     Coordinator')],
  ['duplicate-page-text', { ...baseline, pages: [{ text: firstPage }, { text: firstPage }] }],
]

const reference = analyzeResume(baseline)
it('covers every implemented diagnostic rule exactly once', () => {
  expect(cases.map(([id]) => id).sort()).toEqual(reference.checks.map(check => check.id).sort())
})

it.each(cases)('%s distinguishes a passing document from a finding', (id, failing, passing) => {
  const passingCheck = (passing ? analyzeResume(passing) : reference).checks.find(check => check.id === id)
  const finding = analyzeResume(failing).checks.find(check => check.id === id)
  expect(passingCheck?.status).toBe('pass')
  expect(finding).toMatchObject({ status: 'review', evidence: expect.any(String), advice: expect.any(String) })
  expect(finding?.evidence.trim()).toBeTruthy()
  expect(finding?.advice.trim()).toBeTruthy()
})

it('handles repeated and inline headings without hiding empty sections', () => {
  const resume = { ...baseline, pages: [{ text: 'Avery Rowan\nExperience\nWork History: Analyst\nProjects: Internal handbook\nEducation: Example University\nLanguages: English\nAwards: Example Award' }] }
  const result = analyzeResume(resume)
  expect(result.checks.filter(check => check.status === 'review').map(check => check.id)).toEqual(expect.arrayContaining(['empty-sections', 'repeated-sections', 'section-divider']))
  expect(result.checks.find(check => check.id === 'education')?.status).toBe('pass')
  expect(result.checks.find(check => check.id === 'repeated-sections')?.evidence).not.toContain('other')
})

it('keeps format-specific rules out of unrelated document scores', () => {
  const checks = analyzeResume({ ...baseline, format: 'txt', name: 'Avery_Rowan_Resume.txt' }).checks
  const formatChecks = ['pages-readable', 'pdf-columns', 'direction', 'page-count', 'font-size', 'docx-tables', 'duplicate-page-text']
  expect(checks.filter(check => formatChecks.includes(check.id)).map(check => check.status)).toEqual(formatChecks.map(() => 'skip'))
})
