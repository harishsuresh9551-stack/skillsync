
const vocabulary = {
  Technology: 'JavaScript|JS;TypeScript|TS;Python;Java;C++;C#|C sharp;.NET|dotnet;Go|Golang;Rust;Ruby;PHP;Swift;Kotlin;R;SQL;HTML|HTML5;CSS|CSS3;React|React.js|ReactJS;Vue|Vue.js|VueJS;Angular;Next.js|NextJS;Node.js|NodeJS|Node JS;Express.js|ExpressJS;Django;Flask;FastAPI;Spring Boot;Tailwind CSS|TailwindCSS;GraphQL;REST APIs|REST API|RESTful APIs|RESTful API;PostgreSQL|Postgres;MySQL;MongoDB;Redis;SQLite;Docker;Kubernetes|K8s;Terraform;Linux;Git;GitHub Actions;Jenkins;CI/CD|continuous integration and delivery|continuous integration;AWS|Amazon Web Services;Azure|Microsoft Azure;Google Cloud|GCP|Google Cloud Platform;Apache Kafka|Kafka;Apache Spark|Spark;Airflow|Apache Airflow;Selenium;Playwright;Jest;pytest;Cypress;Unit Testing|unit tests;Accessibility|WCAG;Figma;Cybersecurity|information security;Network Administration;DevOps',
  'Data & operations': 'Microsoft Excel|Excel;Google Sheets;Power BI|PowerBI;Tableau;Looker;Pandas;NumPy;SPSS|IBM SPSS;scikit-learn|sklearn;PyTorch;TensorFlow;Machine Learning|ML;Natural Language Processing|NLP;Data Analysis|data analytics;Data Visualization|data visualisation;Data Modeling|data modelling;Data Engineering;ETL|extract transform load;Forecasting;Statistical Analysis;A/B Testing|AB testing|split testing;Inventory Management;Supply Chain Management|supply chain;Procurement;Logistics;Quality Assurance|QA;Process Improvement|continuous improvement;Six Sigma;Lean Manufacturing;SAP;Salesforce;HubSpot;CRM|customer relationship management;ERP|enterprise resource planning',
  Business: 'Project Management;Product Management;Program Management|programme management;Stakeholder Management|stakeholder engagement;Budget Management|budgeting;Financial Modeling|financial modelling;Financial Reporting;Bookkeeping;Accounts Payable;Accounts Receivable;QuickBooks;GAAP;Risk Assessment|risk analysis;Business Analysis;Market Research;Sales Enablement;Lead Generation;Account Management;Contract Negotiation;Customer Service|customer support;Customer Success;Talent Acquisition|recruiting|recruitment;Employee Relations;Payroll;Scrum;Agile;Jira;OKRs|objectives and key results;Microsoft Office|MS Office',
  'Design & marketing': 'UX Design|user experience design;UI Design|user interface design;User Research|UX research;Usability Testing;Wireframing;Prototyping;Design Systems;Adobe Photoshop|Photoshop;Adobe Illustrator|Illustrator;Adobe InDesign|InDesign;Content Strategy;Copywriting;Search Engine Optimization|SEO|search engine optimisation;Search Engine Marketing|SEM;Email Marketing;Social Media Marketing;Google Analytics|GA4;Google Ads;Brand Strategy;Conversion Rate Optimization|CRO;Content Management|CMS;WordPress',
  'Care & people': 'Patient Care;Electronic Health Records|EHR|EMR;CPR|cardiopulmonary resuscitation;Basic Life Support|BLS;HIPAA;Clinical Documentation;Medication Administration;Infection Control;Curriculum Development;Classroom Management;Lesson Planning;Instructional Design;Communication|communication skills;Team Leadership|team management;Cross-functional Collaboration|cross functional collaboration;Public Speaking;Conflict Resolution;Mentoring|mentorship;Time Management;Problem Solving|problem-solving;Technical Writing;Training and Development|learning and development',
}

const escape = (text: string) => text.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')
const aliasNames = new Set(Object.values(vocabulary).join(';').toLowerCase().split(/[;|]/))
const special = new Set(['Go', 'R'])
const skills = Object.entries(vocabulary).flatMap(([group, entries]) =>
  entries.split(';').map(entry => {
    const aliases = entry.split('|')
    const name = aliases[0]
    const patterns = aliases.map(alias => {
      const extra = alias === 'Java' ? '(?![.-]script)' : /^(?:JS|TS|React|Vue|NodeJS|NextJS)$/i.test(alias) ? '(?!\\.[a-z])' : ''
      return new RegExp('(?<![\\p{L}\\p{N}_])' + escape(alias) + extra + '(?![\\p{L}\\p{N}_+#])', 'gu' + (special.has(alias) ? '' : 'i'))
    })
    return { name, group, patterns }
  }),
)

export interface SkillHit {
  name: string
  group: string
  evidence: string
  level: 'required' | 'preferred' | 'mentioned'
  demonstrated: boolean
  mentions: number
}

const preferred = /\b(?:preferred|nice[- ]to[- ]have|bonus|desirable|a plus|advantageous|optional|ideally)\b/i
const required = /\b(?:required|must(?: have)?|essential|mandatory|minimum|proficien(?:t|cy)|qualifications)\b/i
const action = /\b(?:built|created|developed|implemented|launched|increased|reduced|used|managed|designed|delivered|automated|deployed|led|maintained|improved|analyzed|analysed|coordinated|supported|tested|reported|processed|trained|optimized|conducted|wrote|integrated)\b/i
const negation = /\b(?:(?:do|does|did) not need|no need|never used|never worked with|lack of|without|lacks|no|not)\b/gi

function isNegated(before: string) {
  const cue = [...before.matchAll(negation)].at(-1)
  if (!cue) return false
  const tail = before.slice(cue.index + cue[0].length).trimStart()
    .replace(/^(?:(?:to|know|experience|knowledge|skills|familiarity|with|in|of|using|any|prior|previous)\s+)*/i, '')
  if (!tail.trim()) return true
  if (!/(?:[,/]|\b(?:and|or))\s*$/i.test(tail)) return false
  const list = tail.replace(/(?:[,/]|\b(?:and|or))\s*$/i, '').replace(/[,/]\s*$/, '')
  return list.split(/\s*(?:[,/]\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+)\s*/i)
    .every(part => aliasNames.has(part.trim().toLowerCase()))
}

function jobPriority(line: string, start: number, length: number, section: SkillHit['level']): SkillHit['level'] {
  const fragment = line.slice(0, start).split(',').at(-1) + ' ' + line.slice(start + length).split(',')[0]
  for (const text of [fragment, line]) {
    if (preferred.test(text)) return 'preferred'
    if (required.test(text)) return 'required'
  }
  return section
}

export function extractSkills(text: string, mode: 'resume' | 'job' = 'resume') {
  const hits = new Map<string, SkillHit>()
  let section: SkillHit['level'] = 'mentioned'
  const lines = text.split(/\n|;\s*|(?<=[.!?])\s+(?=[A-Z•])|\s+\b(?:but|whereas)\b\s+/i)

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (mode === 'job' && /^(?:required(?: (?:skills|qualifications))?|(?:minimum|basic) qualifications|requirements|must[- ]haves?|preferred(?: (?:skills|qualifications))?|nice[- ]to[- ]haves?|bonus(?: skills)?|about (?:you|us|the role)|responsibilities|what you(?:’|')ll do)\s*:?$/i.test(line)) {
      section = preferred.test(line) ? 'preferred' : required.test(line) || /requirements/i.test(line) ? 'required' : 'mentioned'
      continue
    }

    for (const skill of skills) {
      let position = -1
      let matchLength = 0
      for (const pattern of skill.patterns) {
        for (const match of line.matchAll(pattern)) {
          const index = match.index
          const before = line.slice(Math.max(0, index - 120), index)
          const after = line.slice(index + match[0].length)
          if (isNegated(before)) continue
          if (mode === 'job' && /^\s+(?:is\s+)?(?:not\s+(?:required|needed)|unnecessary)\b/i.test(after)) continue
          if (mode === 'job' && /\btraining\s+in\s*$/i.test(before) && /^\s+(?:is\s+)?(?:provided|available|offered)\b/i.test(after)) continue
          if (/^(?:JS|TS)$/i.test(match[0]) && (/\w\.$/.test(before) || (/^JS$/i.test(match[0]) && /\bnode\s+$/i.test(before)))) continue
          if (skill.name === 'Go' && match[0] === 'Go' && !/\b(?:languages?|programming|stack|skills|services?|backend|experience|built|using|written|or)\b|[,/|:+]/i.test(line)) continue
          if (skill.name === 'Go' && /^\s+(?:to|ahead|beyond|live|through|with the flow)\b/i.test(after)) continue
          if (skill.name === 'R' && (/^\s*&\s*[a-z]/i.test(after) || !/\b(?:language|statistical|statistics|analytics|skills|programming|using|Python|SAS|analysis)\b|[,/|:+]/i.test(line))) continue
          position = index
          matchLength = match[0].length
          break
        }
        if (position >= 0) break
      }
      if (position < 0) continue
      const level = mode === 'resume' ? 'mentioned' : jobPriority(line, position, matchLength, section)
      const demonstrated = mode === 'resume' && action.test(line) && !/\b(?:learning|interested in|exposure to|basic familiarity)\b/i.test(line)
      const previous = hits.get(skill.name)
      const priority = { mentioned: 0, preferred: 1, required: 2 }
      if (!previous || priority[level] > priority[previous.level] || (demonstrated && !previous.demonstrated)) {
        const start = Math.max(0, position - 65)
        const evidence = (start ? '…' : '') + line.slice(start, Math.max(start + 150, position + matchLength)) + (line.length > start + 150 ? '…' : '')
        hits.set(skill.name, { name: skill.name, group: skill.group, evidence, level, demonstrated, mentions: (previous?.mentions ?? 0) + 1 })
      } else {
        previous.mentions++
      }
    }
  }

  return [...hits.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function matchJob(resume: SkillHit[], jobText: string) {
  const desired = extractSkills(jobText, 'job')
  const existing = new Map(resume.map(skill => [skill.name, skill]))
  const weight = { required: 3, mentioned: 2, preferred: 1 }
  const matches = desired.map(job => ({ job, resume: existing.get(job.name) }))
  const possible = desired.reduce((sum, skill) => sum + weight[skill.level], 0)
  const earned = matches.reduce((sum, pair) => sum + (pair.resume ? weight[pair.job.level] : 0), 0)
  const required = matches.filter(pair => pair.job.level === 'required')
  return {
    score: possible ? Math.round(earned / possible * 100) : null,
    matched: matches.filter(pair => pair.resume),
    missing: matches.filter(pair => !pair.resume),
    requiredMatched: required.filter(pair => pair.resume).length,
    requiredCount: required.length,
    evidencedCount: matches.filter(pair => pair.resume?.demonstrated).length,
  }
}
export type JobMatch = ReturnType<typeof matchJob>
