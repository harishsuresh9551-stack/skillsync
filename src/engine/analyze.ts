
import { categories, scoreChecks, type Category, type Check, type Resume } from './model'
import { extractSkills } from './skills'

const headings = {
  experience: /^(?:(?:professional|relevant|work|career|employment|industry|clinical|teaching|research)\s+)?(?:experience|employment|work history|career history|employment history)$/i,
  education: /^(?:education(?: and training)?|academic background|academic qualifications)$/i,
  skills: /^(?:(?:technical|professional|core|key|relevant|computer)\s+)?(?:skills|competencies|expertise|core competencies)$/i,
  summary: /^(?:(?:professional|career|executive|personal)\s+)?(?:summary|profile|objective|overview|about me)$/i,
  projects: /^(?:(?:selected|personal|technical|academic|relevant)\s+)?(?:projects|project experience)$/i,
  credentials: /^(?:certifications?|licenses?(?: and certifications)?|credentials|qualifications|training)$/i,
  volunteer: /^(?:volunteer(?: work| experience)?|volunteering|community involvement)$/i,
  other: /^(?:awards(?: and honors)?|honors|languages|publications|interests|references|achievements|activities)$/i,
}
export type Section = keyof typeof headings
function findHeading(value: string) {
  const line = value.trim()
  const delimiter = line.search(/[:：]/)
  const label = delimiter < 0 ? line : line.slice(0, delimiter).trimEnd()
  if (!label.length || label.length > 80) return undefined
  const key = (Object.keys(headings) as Section[]).find(type => headings[type].test(label))
  return key ? { key, label, inline: delimiter < 0 ? '' : line.slice(delimiter + 1).trim() } : undefined
}
export const heading = (value: string) => findHeading(value)?.key
const bullet = /^\s*(?:[•●▪◦∙*–—-]|\d{1,2}[.)])\s+/
const verb = /^(?:achieved|acted|adapted|administered|advised|aligned|analy[sz]ed|applied|assembled|assessed|audited|automated|built|calculated|captured|championed|clarified|closed|coached|collaborated|collected|compiled|completed|conducted|configured|consolidated|coordinated|created|cut|decreased|defined|delivered|deployed|designed|detected|developed|directed|documented|drafted|drove|earned|edited|enabled|engineered|enforced|enhanced|established|evaluated|executed|expanded|facilitated|fixed|forecasted|formed|founded|generated|grew|guided|handled|hired|identified|implemented|improved|increased|initiated|installed|integrated|introduced|investigated|launched|led|maintained|managed|measured|mentored|migrated|modernized|monitored|negotiated|onboarded|operated|optimized|organised|organized|owned|partnered|performed|planned|prepared|presented|prevented|prioritized|processed|produced|programmed|published|raised|recommended|recorded|recruited|redesigned|reduced|refactored|reported|researched|resolved|restored|reviewed|revised|saved|scheduled|secured|shipped|simplified|sold|spearheaded|standardized|streamlined|strengthened|studied|supervised|supported|tested|taught|tracked|trained|transformed|translated|triaged|updated|used|validated|verified|won|wrote)\b/i
const number = /(?:[$€£₹]\s?\d[\d,.]*|\b\d+(?:[.,]\d+)?\s*(?:%|×|x\b|[- ](?:day|hour|minute|month|person|member|week|year)\b)|\b\d[\d,.]*\+?\s+(?:clients|customers|users|patients|students|people|households|participants|engineers|employees|hours|minutes|days|weeks|months|reports|projects|campaigns|orders|tickets|requests|records|accounts|locations|vendors|teams|services|incidents|sites|applications|transactions|documents|samples|subscriptions|interviews)\b|\b(?:teams?|groups?|staff)\s+of\s+\d+\b)/i
const wordsOf = (value: string) => value.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#'-]*/gu) ?? []
const first = (lines: string[], pattern: RegExp) => lines.find(line => pattern.test(line))
const contactEmail = /\b[\w.%+-]+@[\w.-]+\.[a-z]{2,}\b/i
const phone = /(?<!\d)(?:\+?\d{1,3}[- .]?)?(?:\(\d{2,4}\)|\d{2,4})[- .]?\d{3,5}[- .]?\d{4}(?!\d)/
const month = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?'
const year = '(?:19|20)\\d{2}'
const endpoint = '(?:(?:' + month + ')\\.?\\s+' + year + '|(?:0?[1-9]|1[0-2])/' + year + '|' + year + '(?:-(?:0[1-9]|1[0-2])(?!\\d))?)'
const dateRange = new RegExp('\\b(' + endpoint + ')\\s*(?:[-–—]|\\bto\\b)\\s*(' + endpoint + '|present|current|now)\\b', 'gi')
const monthNames = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const responsibility = /^(?:responsible for|duties included|tasked with|worked on|helped with)\b/i
const commonTypos = /\b(?:mangerial|managment|mangement|experiance|expereince|responsiblities|responsibilites|recieved|acheived|achived|succesfully|successfull|developement|develompent|proffessional|profesional|comunication|collabarated|seperate|accomodate|definately|enviroment|analaysis|analitics|techincal|knowlege|maintainance|perfomance|implimented|sucessful|teh|succeded|reponsible|manged|mangaged|languange|resposible|improvment)\b/i
const placeholder = /\b(?:lorem ipsum|insert (?:name|date|company)|your (?:name|company name|email address) here|add details here|placeholder text|TBD|TODO)\b|\[(?:your name|company name|date|insert [^\]]{1,30})\]/i

function employmentDate(value: string) {
  const year = Number(value.match(/(?:19|20)\d{2}/)?.[0])
  const namedMonth = monthNames.indexOf(value.slice(0, 3).toLowerCase()) + 1
  const numericMonth = Number((/^(\d{1,2})\//.exec(value) ?? /^\d{4}-(\d{2})$/.exec(value))?.[1])
  const month = namedMonth || numericMonth || undefined
  const style = namedMonth ? 'month and year' : value.includes('/') ? 'numeric month' : month ? 'ISO month' : 'year only'
  return { year, month, style }
}

export function analyzeResume(resume: Resume) {
  const text = resume.pages.map(page => page.text).join('\n\n')
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  const header = lines.slice(0, 7)
  const wordCount = wordsOf(text).length
  const sections = new Map<Section, string[]>()
  const seenHeadings = new Set<string>()
  const duplicateSections = new Set<string>()
  const instances: { key: Section; label: string; inline: string; original: string; lines: string[] }[] = []
  for (const line of lines) {
    const found = findHeading(line)
    if (found) {
      const identity = found.key === 'other' ? found.label.toLowerCase() : found.key
      if (seenHeadings.has(identity)) duplicateSections.add(found.label)
      seenHeadings.add(identity)
      instances.push({ ...found, original: line, lines: found.inline ? [found.inline] : [] })
    } else {
      instances.at(-1)?.lines.push(line)
    }
  }
  for (const instance of instances) {
    const body = sections.get(instance.key) ?? []
    body.push(...instance.lines)
    sections.set(instance.key, body)
  }
  const work = sections.get('experience') ?? []
  const summary = sections.get('summary') ?? []
  const education = sections.get('education') ?? []
  const skillLines = sections.get('skills') ?? []
  const actionScope = [...work, ...(sections.get('projects') ?? []), ...(sections.get('volunteer') ?? [])]
  const actionLines = actionScope.length ? actionScope : lines
  const bulletLines = lines.filter(line => bullet.test(line))
  const achievements = actionLines.filter(line => bullet.test(line) || verb.test(line) || responsibility.test(line)).map(line => line.replace(bullet, ''))
  const skills = extractSkills(text)
  const quantified = achievements.filter(line => number.test(line))
  const strongBullets = achievements.filter(line => verb.test(line))
  const foundEmail = text.match(contactEmail)?.[0]
  const phones = [...new Set(text.match(new RegExp(phone.source, 'g')) ?? [])]
  const matches = (pattern: RegExp, scope = lines) => first(scope, pattern)
  const snippet = (value?: string) => value ? '“' + value.slice(0, 145) + (value.length > 145 ? '…' : '') + '”' : ''
  const evidence = (value?: string) => value ? 'Found ' + snippet(value) + '.' : 'None found in the extracted text.'
  const dates = work.filter(line => /\b(?:19|20)\d{2}\b/.test(line) && !bullet.test(line))
  const ranges = dates.flatMap(line => [...line.matchAll(dateRange)].map(([, start, end]) => [employmentDate(start), employmentDate(end)]))
  const dateStyles = new Set(ranges.flat().filter(part => Number.isFinite(part.year)).map(part => part.style))
  const emptySections = instances.filter(section => !section.lines.length)
  const inlineHeading = instances.find(section => section.inline)?.original
  const endings = new Set(bulletLines.map(line => /[.!?]$/.test(line)))
  const bulletTypes = new Set(bulletLines.map(line => line.match(bullet)?.[0].replace(/\d+/g, '#').trim()))
  const lowerBullets = achievements.filter(line => /^\p{Ll}/u.test(line))
  const unique = new Set<string>()
  const repeatedBullet = achievements.find(line => {
    const normalized = wordsOf(line.toLowerCase()).join(' ')
    const duplicate = unique.has(normalized)
    unique.add(normalized)
    return duplicate
  })
  const checks: Check[] = []

  function add(category: Category, id: string, title: string, result: boolean | undefined, evidence: string, advice: string, weight = 1) {
    checks.push({ id, category, title, status: result === undefined ? 'skip' : result ? 'pass' : 'review', weight, evidence, advice })
  }

  let group: Category = 'ATS readability'
  const check = (id: string, title: string, result: boolean | undefined, reason: string, advice: string, weight?: number) => add(group, id, title, result, reason, advice, weight)

  check('extractable', 'Selectable text', wordCount >= 25, wordCount + ' words were extracted.', 'Export a text-based PDF or DOCX. Image-only scans need OCR before upload.', 5)
  check('pages-readable', 'Text across PDF pages', resume.format === 'pdf' ? resume.pages.every(page => wordsOf(page.text).length >= 8) : undefined, resume.pages.filter(page => wordsOf(page.text).length >= 8).length + ' of ' + resume.pages.length + ' extracted pages contain at least eight words.', 'Inspect low-text pages for scans or empty pages.', 3)
  check('email', 'Readable email address', Boolean(foundEmail), foundEmail ? 'One or more email addresses were found.' : 'No recognizable email address was found.', 'Add an email address in the contact header.', 4)
  check('email-header', 'Email placement', foundEmail ? header.some(line => contactEmail.test(line)) : undefined, 'Contact header is the first seven nonblank lines.', 'Move your email address into the header.', 2)
  check('phone', 'Readable phone number', phones.length > 0, phones.length + ' distinct phone-like strings found.', 'Add a reachable phone number with a consistent area or country code.', 2)
  check('phone-header', 'Phone placement', phones.length ? header.some(line => phone.test(line)) : undefined, 'Compared the detected phone number with the contact header.', 'Move your phone number into the header.')
  check('email-unique', 'One primary email', foundEmail ? new Set((text.match(new RegExp(contactEmail.source, 'gi')) ?? []).map(mail => mail.toLowerCase())).size === 1 : undefined, 'Counted distinct email addresses in the extracted text.', 'Keep one primary contact address when possible.')
  check('encoding', 'Character encoding', !/[�\u0000-\u0008\u000e-\u001f]/.test(text), 'Checked for replacement characters and unexpected control codes.', 'Export again with embedded fonts or save TXT using UTF-8.', 3)
  check('letter-spacing', 'Letter spacing', !matches(/(?:\b[A-Z]\s+){4,}[A-Z]\b/), evidence(matches(/(?:\b[A-Z]\s+){4,}[A-Z]\b/)), 'Remove manual spaces between heading letters.')
  check('broken-words', 'Wrapped word fragments', !/[a-z]{3,}-\s*\n[a-z]{3,}/.test(text), 'Scanned adjacent lines for words split with hyphens.', 'Disable automatic hyphenation if it breaks text extraction.')
  check('pdf-columns', 'Potential reading-order issues', resume.format === 'pdf' ? !resume.pages.some(page => page.possibleColumns) : undefined, 'Checked for repeated wide gaps between text groups in the middle of a PDF page.', 'Use the extracted preview to verify reading order. A single column is easier to verify.', 3)
  check('direction', 'Mixed text direction', resume.format === 'pdf' ? !resume.pages.some(page => page.mixedDirection) : undefined, 'Looked for mixed left-to-right and right-to-left PDF text runs.', 'Verify that mixed-direction text appears in the intended order.')
  check('parser-warnings', 'Extraction warnings', !resume.warnings.length, resume.warnings.join(' ') || 'The parser returned no warnings.', 'Inspect the extracted text against the original document.', 3)

  group = 'Structure'
  check('name', 'Name or professional header', lines.length > 0 && !contactEmail.test(lines[0]) && !heading(lines[0]) && /^[\p{L}][\p{L}.'’ -]{1,75}$/u.test(lines[0]), 'Inspected the first nonblank line for a name-like heading.', 'Put your name on its own line above contact information.', 2)
  check('experience', 'Experience section', sections.has('experience'), 'Recognizes common headings including Work Experience and Employment History.', 'Add a clearly labeled experience section. Internships and relevant volunteering can provide evidence.', 4)
  check('education', 'Education section', sections.has('education'), 'Scanned for Education or a common equivalent.', 'Label education clearly and include relevant qualifications.', 3)
  check('skills', 'Skills section', sections.has('skills'), 'Scanned for Skills or a common equivalent.', 'Group relevant skills under a standard heading.', 3)
  check('empty-sections', 'Populated sections', sections.size ? emptySections.length === 0 : undefined, emptySections.map(section => section.label).join(', ') || 'No empty recognized sections.', 'Remove unused headings or add relevant information.', 2)
  check('repeated-sections', 'Unique section headings', sections.size ? duplicateSections.size === 0 : undefined, [...duplicateSections].join(', ') || 'No repeated recognized section headings.', 'Consolidate repeated sections while preserving all relevant entries.')
  check('section-divider', 'Standalone section headings', !inlineHeading, evidence(inlineHeading), 'Use a separate line for each section heading.')
  check('summary-position', 'Summary placement', sections.has('summary') ? instances[0]?.key === 'summary' : undefined, 'Compared the summary position with the other recognized sections.', 'Place your summary before detailed sections.')
  check('summary-length', 'Focused summary', summary.length ? wordsOf(summary.join(' ')).length <= 85 : undefined, wordsOf(summary.join(' ')).length + ' summary words.', 'Condense the summary to a few sentences about your relevant strengths and accomplishments.')
  check('experience-dates', 'Employment dates', work.length ? dates.length > 0 : undefined, dates.length + ' work lines contain a year outside a bullet.', 'Include accurate start and end dates for each position.', 3)
  check('date-ranges', 'Interpretable date ranges', dates.length ? ranges.length > 0 : undefined, ranges.length + ' recognizable employment date ranges.', 'Use explicit starting and ending years, for example Jan 2022 – Jun 2024.')
  check('date-order', 'Date range direction', ranges.length ? !ranges.some(([start, end]) => start.year > end.year || (start.year === end.year && Boolean(start.month && end.month && start.month > end.month))) : undefined, 'Compared the years, and months when available, within recognized date ranges.', 'Review entries where the end date precedes the start date.', 2)
  check('education-detail', 'Education detail', education.length ? Boolean(matches(/\b(?:degree|diploma|bachelor|master|B\.?S\.?|B\.?A\.?|M\.?S\.?|M\.?A\.?|MBA|PhD|associate|certificate|university|college|school)\b/i, education)) : undefined, education.length + ' extracted education lines.', 'Give the program or credential and the institution when relevant.')
  check('skill-section-size', 'Scannable skills section', skillLines.length ? wordsOf(skillLines.join(' ')).length <= 120 : undefined, wordsOf(skillLines.join(' ')).length + ' extracted skill-section words.', 'Group a targeted selection of skills and move evidence into relevant experience.')

  group = 'Content & impact'
  check('word-count', 'Sufficient detail', wordCount >= 140, wordCount + ' extracted words.', 'If space permits, add specific contributions, project scope and verified outcomes.', 3)
  check('word-limit', 'Concise document', wordCount <= 1000, wordCount + ' extracted words.', 'Trim older or repetitive details and keep examples relevant to the role.')
  check('contributions', 'Contribution statements', achievements.length >= 3, achievements.length + ' contribution lines or bullets identified.', 'Describe at least three distinct contributions with context and outcomes.', 3)
  check('active-verbs', 'Action-led bullets', achievements.length ? strongBullets.length / achievements.length >= 0.65 : undefined, strongBullets.length + ' of ' + achievements.length + ' contribution lines start with a recognized action verb.', 'Start bullets with a precise action verb that reflects your role.', 3)
  check('impact-number', 'Quantified impact', achievements.length ? quantified.length > 0 : undefined, quantified.length + ' contribution lines contain a recognized measure of scope or impact.', 'Where documented, add an outcome, volume, duration or percentage.', 4)
  check('impact-frequency', 'Distribution of metrics', achievements.length >= 3 ? quantified.length / achievements.length >= 0.25 : undefined, quantified.length + ' of ' + achievements.length + ' contribution lines include a recognized measure.', 'Add verified measures across several accomplishments where useful.', 2)
  check('outcome-language', 'Outcome language', achievements.length ? Boolean(matches(/\b(?:resulting in|leading to|saved|saving|increased|increasing|improved|improving|reduced|reducing|cut|cutting|grew|decreased|raised|prevented|accelerated|generated)\b/i, achievements)) : undefined, 'Looked for verbs and phrases that connect actions to outcomes.', 'Explain what changed as a result of your work.', 2)
  check('specific-tools', 'Recognizable skills', skills.length > 0, skills.length + ' normalized skills recognized in the local vocabulary.', 'Name relevant tools, methods or domain skills explicitly.', 2)
  check('applied-skills', 'Skills supported by work', skills.length ? skills.some(skill => skill.demonstrated) : undefined, skills.filter(skill => skill.demonstrated).length + ' skills appeared in action-oriented statements.', 'Link the skills your target role values to examples of how you used them.', 3)
  check('passive-filler', 'Specific responsibility statements', !matches(responsibility, achievements), evidence(matches(responsibility, achievements)), 'Describe the action you personally took and its scope.')
  check('duplicate-bullets', 'Distinct accomplishments', achievements.length >= 2 ? !repeatedBullet : undefined, repeatedBullet ? evidence(repeatedBullet) : 'No identical normalized contribution lines.', 'Replace repeated bullets with distinct examples or consolidate them.', 2)
  check('cliches', 'Evidence over clichés', !matches(/\b(?:go-getter|dynamic self-starter|results-driven professional|think outside the box|synerg(?:y|istic)|proven track record of excellence|hard worker)\b/i), evidence(matches(/\b(?:go-getter|dynamic self-starter|results-driven professional|think outside the box|synerg(?:y|istic)|proven track record of excellence|hard worker)\b/i)), 'Replace broad claims with a specific contribution or outcome.')
  check('placeholders', 'Template placeholders', !matches(placeholder), evidence(matches(placeholder)), 'Replace or remove any remaining template text.', 4)
  check('references', 'References wording', !matches(/\breferences (?:are )?available (?:up)?on request\b/i), evidence(matches(/\breferences (?:are )?available (?:up)?on request\b/i)), 'Use this space for role-relevant evidence, unless the application requests references.')

  group = 'Writing quality'
  check('spelling', 'Common misspellings', !matches(commonTypos), evidence(matches(commonTypos)), 'Review highlighted spellings in context.', 3)
  check('repeated-word', 'Adjacent duplicate words', !matches(/\b([a-z]+)\s+\1\b/i), evidence(matches(/\b([a-z]+)\s+\1\b/i)), 'Read the excerpt and remove accidental duplicated words.', 2)
  check('pronouns', 'First-person phrasing', !matches(/\b(?:I (?:am|was|have|led|managed|worked|built|created)|me and my|my responsibilities|my role was)\b/i, [...summary, ...actionLines]), evidence(matches(/\b(?:I (?:am|was|have|led|managed|worked|built|created)|me and my|my responsibilities|my role was)\b/i, [...summary, ...actionLines])), 'Use concise action statements where first-person wording adds no information.')
  check('agreement', 'Common agreement errors', !matches(/\b(?:they (?:is|was|has)|we (?:is|was|has)|I (?:is|were|has)|results (?:is|was)|(?:these|those|our|their) reports (?:is|was|has)|data were shows)\b/i), evidence(matches(/\b(?:they (?:is|was|has)|we (?:is|was|has)|I (?:is|were|has)|results (?:is|was)|(?:these|those|our|their) reports (?:is|was|has)|data were shows)\b/i)), 'Check that the subject and verb agree in the excerpt.', 2)
  check('article', 'Common article errors', !matches(/\b(?:an (?:user|university|unique|European|one-time)|a (?:outcome|analysis|hour|interview|achievement|appointment|opportunity|engineer|effective|efficient|experienced|application|implementation|increase|operational|executive|agile|automated))\b/i), evidence(matches(/\b(?:an (?:user|university|unique|European|one-time)|a (?:outcome|analysis|hour|interview|achievement|appointment|opportunity|engineer|effective|efficient|experienced|application|implementation|increase|operational|executive|agile|automated))\b/i)), 'Choose a or an based on the sound that follows.')
  check('punctuation-spacing', 'Punctuation spacing', !matches(/[a-z]\s+[,.;!?](?:\s|$)/), evidence(matches(/[a-z]\s+[,.;!?](?:\s|$)/)), 'Remove accidental spaces before punctuation.')
  check('exclamation', 'Professional punctuation', !matches(/[!?]{2,}/), evidence(matches(/[!?]{2,}/)), 'Replace repeated exclamation or question marks with one punctuation mark.')
  check('capitalization', 'Bullet capitalization', achievements.length ? lowerBullets.length === 0 : undefined, lowerBullets.length + ' contribution lines start with a lowercase letter.', 'Capitalize the start of each bullet, except for stylized product names.')
  check('long-sentences', 'Readable sentence length', !lines.some(line => line.split(/(?<=[.!?])\s+(?=[A-Z])/).some(sentence => wordsOf(sentence).length > 45)), 'Checked extracted lines for sentences above 45 words.', 'Split long sentences into shorter statements with one central action each.')
  check('weak-adverbs', 'Filler adverbs', !matches(/\b(?:very|really|extremely|highly|basically|quite|simply)\s+(?:good|strong|successful|effective|capable|experienced|skilled|organized|well)\b/i), evidence(matches(/\b(?:very|really|extremely|highly|basically|quite|simply)\s+(?:good|strong|successful|effective|capable|experienced|skilled|organized|well)\b/i)), 'Replace intensity words with specific evidence.')
  check('confusables', 'Commonly confused words', !matches(/\b(?:suppose to|could of|should of|would of|in regards to|alot|loose weight|bare with me|lead by example in my previous role)\b/i), evidence(matches(/\b(?:suppose to|could of|should of|would of|in regards to|alot|loose weight|bare with me|lead by example in my previous role)\b/i)), 'Review the excerpt for commonly confused phrases or word forms.', 2)
  check('casual-language', 'Professional register', !matches(/\b(?:gonna|wanna|kinda|sorta|gotta|lol|stuff like that)\b/i), evidence(matches(/\b(?:gonna|wanna|kinda|sorta|gotta|lol|stuff like that)\b/i)), 'Use specific, professional wording.')
  check('verb-repetition', 'Varied action verbs', strongBullets.length >= 4 ? new Set(strongBullets.map(line => line.split(/\s+/)[0].toLowerCase())).size / strongBullets.length >= 0.5 : undefined, new Set(strongBullets.map(line => line.split(/\s+/)[0].toLowerCase())).size + ' distinct starting verbs.', 'Use varied verbs when they describe different contributions accurately.')

  group = 'Formatting'
  check('file-name', 'Professional file name', /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,99}\.(pdf|docx|txt)$/iu.test(resume.name) && !/\b(?:untitled|new document|copy of)\b/i.test(resume.name), 'Checked the file name for common defaults and unusual characters.', 'Use a clear file name such as Firstname_Lastname_Resume.pdf.')
  check('file-size', 'Manageable file size', resume.bytes <= 2 * 1024 ** 2, Math.round(resume.bytes / 1024) + ' KB.', 'Consider compressing large images if the application has a smaller upload limit.')
  check('page-count', 'Concise PDF length', resume.format === 'pdf' ? resume.pages.length <= 3 : undefined, resume.format === 'pdf' ? resume.pages.length + ' PDF pages.' : 'Pagination is unavailable for this format.', 'If the role does not call for a long CV, prioritize recent and relevant experience.')
  check('font-size', 'Potentially small PDF text', resume.format === 'pdf' ? !resume.pages.some(page => page.smallText) : undefined, 'Flagged pages where substantial extracted text renders below about 9 points.', 'Increase small body text where space permits.')
  check('docx-tables', 'DOCX tables', resume.format === 'docx' ? resume.hasTables === false : undefined, resume.hasTables ? 'Tables were detected in the main DOCX document.' : 'No tables were detected in the main DOCX document.', 'If tables contain important experience or contact information, verify the extraction order.', 2)
  check('bullet-format', 'Consistent bullet markers', bulletLines.length >= 2 ? bulletTypes.size <= 1 : undefined, bulletTypes.size + ' extracted bullet styles.', 'Use one consistent bullet marker for items at the same level.')
  check('bullet-ending', 'Consistent bullet punctuation', bulletLines.length >= 2 ? endings.size <= 1 : undefined, endings.size > 1 ? 'Some bullets have ending punctuation and others do not.' : 'Recognized bullets use the same ending style.', 'Use a consistent convention for comparable bullets.')
  check('bullet-length', 'Concise bullet length', bulletLines.length ? bulletLines.every(line => wordsOf(line).length <= 36) : undefined, bulletLines.filter(line => wordsOf(line).length > 36).length + ' bullets exceed 36 words.', 'Shorten long bullets or split them into separate accomplishments.')
  check('date-format', 'Consistent dates', dateStyles.size ? dateStyles.size === 1 : undefined, [...dateStyles].join(', ') || 'No comparable date ranges.', 'Choose one date format for equivalent positions.')
  check('tabs', 'Tab alignment', !/\t/.test(text), 'Looked for tab characters in extracted text.', 'Check that tab-aligned content still reads in the intended order.')
  check('decorative-glyphs', 'Decorative symbols', !matches(/[\p{Extended_Pictographic}\uE000-\uF8FF]/u), evidence(matches(/[\p{Extended_Pictographic}\uE000-\uF8FF]/u)), 'Keep contact labels and meaning available as text if icons are used.')
  check('long-lines', 'Oversized text blocks', !lines.some(line => line.length > 320), lines.filter(line => line.length > 320).length + ' extracted lines exceed 320 characters.', 'Break dense text into attributable lines or verify your export preserved line breaks.')
  check('whitespace', 'Manual whitespace alignment', !matches(/\S {5,}\S/), evidence(matches(/\S {5,}\S/)), 'Replace long runs of spaces with simple layout or line breaks.')
  check('duplicate-page-text', 'Distinct PDF pages', resume.format === 'pdf' && resume.pages.length > 1 ? new Set(resume.pages.map(page => page.text.trim())).size === resume.pages.length : undefined, 'Compared the extracted text of each PDF page.', 'Remove accidentally duplicated pages and blank separator pages.')

  return {
    score: scoreChecks(checks) ?? 0,
    ratings: categories.map(category => ({ category, score: scoreChecks(checks.filter(check => check.category === category)) })),
    checks,
    skills,
    wordCount,
    sectionCount: seenHeadings.size,
    recommendations: checks.filter(check => check.status === 'review').sort((a, b) => b.weight - a.weight).slice(0, 6),
  }
}

export type Analysis = ReturnType<typeof analyzeResume>
