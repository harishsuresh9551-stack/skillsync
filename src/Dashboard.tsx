
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BadgeCheck, ChartNoAxesColumnIncreasing, Check, ChevronDown, CircleAlert, CircleHelp, Download, FileText, Layers3, ListChecks, Minus, ScanLine, Search, Target } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'
import { analyzeResume, heading, type Analysis } from './engine/analyze'
import { categories, type Check as Finding, type Resume } from './engine/model'
import { downloadReport } from './engine/report'
import { matchJob, type JobMatch } from './engine/skills'
import { sampleJob } from './sample'

const tabs = [
  { id: 'overview', name: 'Overview', icon: ChartNoAxesColumnIncreasing },
  { id: 'checks', name: 'All checks', icon: ListChecks },
  { id: 'match', name: 'Job match', icon: Target },
  { id: 'preview', name: 'Resume preview', icon: FileText },
] as const
type Tab = typeof tabs[number]['id']
const status = { pass: 'Passed', review: 'Needs review', skip: 'Not applicable' }

export default function Dashboard({ resume, sample, sampleAnalysis, busy, onReset }: { resume: Resume; sample: boolean; sampleAnalysis: Analysis; busy: boolean; onReset: () => void }) {
  const analysis = useMemo(() => sample ? sampleAnalysis : analyzeResume(resume), [resume, sample, sampleAnalysis])
  const [tab, setTab] = useState<Tab>('overview')
  const [result, setResult] = useState<JobMatch>()
  const [description, setDescription] = useState('')
  const [checkFilter, setCheckFilter] = useState('all')
  const [category, setCategory] = useState<string>('all')

  function showChecks(filter = 'all', area = 'all') {
    setCheckFilter(filter)
    setCategory(area)
    setTab('checks')
  }

  function runMatch(event: FormEvent) {
    event.preventDefault()
    if (description.trim()) setResult(matchJob(analysis.skills, description))
  }

  return (
    <div className="dashboard">
      <div className="dashboard-top">
        <div className="workspace-file">
          <div className="file-icon"><FileText size={19} strokeWidth={1.6} /></div>
          <div><strong title={resume.name}>{resume.name}</strong><span>{sample ? 'Illustrative resume' : resume.format.toUpperCase() + ' document'} <b>·</b> {analysis.wordCount} words extracted</span></div>
        </div>
        <button className="btn secondary download" onClick={() => downloadReport(resume.name, analysis, result)}><Download size={16} /> <span>Download report</span></button>
      </div>
      <div className="dashboard-body">
        <aside className="side-panel" aria-label="Analysis views">
          <span className="sidebar-label">WORKSPACE</span>
          {tabs.map(item => <button className={tab === item.id ? 'selected' : ''} key={item.id} aria-pressed={tab === item.id} onClick={() => setTab(item.id)}><item.icon size={17} strokeWidth={1.7} /><span>{item.name}</span></button>)}
          <div className="side-note"><ScanLine size={16} /><span>Analysis runs<br />on this device</span></div>
          {!sample && <button className="clear" onClick={onReset} disabled={busy}>Clear resume</button>}
        </aside>
        <div className="dashboard-content" aria-label={tabs.find(item => item.id === tab)?.name}>
          {tab === 'overview' && <Overview analysis={analysis} showChecks={showChecks} />}
          {tab === 'checks' && <Checks analysis={analysis} filter={checkFilter} setFilter={setCheckFilter} category={category} setCategory={setCategory} />}
          {tab === 'match' && (
            <div className="panel-animation">
              <div className="panel-heading"><h3>Job description match</h3><p>Compare the posting’s skills with evidence from your resume.</p></div>
              <form className="match-form" onSubmit={runMatch}>
                <label htmlFor="posting">Job description</label>
                <textarea id="posting" rows={7} required maxLength={30000} value={description} onChange={event => { setDescription(event.target.value); setResult(undefined) }} placeholder="Paste the responsibilities, required qualifications, and preferred skills…" />
                <div className="match-actions"><button className="btn gold" type="submit" disabled={!description.trim()}><Target size={17} /> Compare skills</button><button className="btn secondary" type="button" onClick={() => { setDescription(sampleJob); setResult(matchJob(analysis.skills, sampleJob)) }}>Try sample posting</button></div>
              </form>
              {result && <MatchResult result={result} />}
            </div>
          )}
          {tab === 'preview' && <Preview resume={resume} />}
        </div>
      </div>
    </div>
  )
}

function Overview({ analysis, showChecks }: { analysis: Analysis; showChecks: (filter?: string, area?: string) => void }) {
  const passCount = analysis.checks.filter(check => check.status === 'pass').length
  const reviewCount = analysis.checks.filter(check => check.status === 'review').length
  const quality = analysis.score >= 85 ? 'Strong foundation' : analysis.score >= 65 ? 'Room to improve' : 'Needs attention'
  return (
    <div className="panel-animation">
      <div className="panel-heading"><h3>Analysis overview</h3><p>See how your resume reads, where it performs, and what to improve.</p></div>
      <div className="overview-grid">
        <div className="metric-card score-card">
          <div className="card-label"><ChartNoAxesColumnIncreasing size={16} /> RESUME SCORE</div>
          <div className="score-ring" role="img" aria-label={'Resume quality score ' + analysis.score + ' out of 100'}>
            <PieChart width={130} height={130} accessibilityLayer={false}>
              <Pie data={[{ value: analysis.score }, { value: 100 - analysis.score }]} dataKey="value" cx={65} cy={65} innerRadius={52} outerRadius={59} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                <Cell fill="#d7b77c" /><Cell fill="#33302a" />
              </Pie>
            </PieChart>
            <div className="ring-label"><strong>{analysis.score}</strong><span>/ 100</span></div>
          </div>
          <span className="quality"><BadgeCheck size={14} />{quality}</span>
          <details className="score-info"><summary><CircleHelp size={14} /> How scoring works</summary><p>Checks carry 1–5 points. The score is the percentage of applicable points passed.</p></details>
        </div>
        <div className="metric-card signal-card">
          <div className="card-label"><Layers3 size={16} /> DIAGNOSTIC BREAKDOWN</div>
          {analysis.ratings.map(rating => <button key={rating.category} className="rating" onClick={() => showChecks('all', rating.category)}>
            <span>{rating.category}</span><span className="track"><span style={{ width: (rating.score ?? 0) + '%' }} /></span><b>{rating.score ?? '—'}</b>
          </button>)}
        </div>
      </div>
      <div className="summary-line"><span><Check size={15} />{passCount} passed</span><span><CircleAlert size={15} />{reviewCount} to review</span><span><Minus size={15} />{analysis.checks.length - passCount - reviewCount} not applicable</span></div>
      <div className="findings-head"><h4>Priority improvements</h4><button className="text-button" onClick={() => showChecks('review')}>View findings</button></div>
      <div className="findings">{analysis.recommendations.length ? analysis.recommendations.map(check => <FindingRow key={check.id} check={check} />) : <p>No priority findings in this analysis.</p>}</div>
    </div>
  )
}

function FindingRow({ check }: { check: Finding }) {
  const Icon = check.status === 'pass' ? Check : check.status === 'review' ? CircleAlert : Minus
  return (
    <details className="finding">
      <summary><span className={'finding-icon ' + check.status}><Icon size={16} /></span><strong>{check.title}</strong><span className={'finding-status ' + check.status}>{status[check.status]}</span><ChevronDown size={16} className="detail-arrow" /></summary>
      <div className="finding-detail"><p>{check.evidence}</p>{check.status === 'review' && <p>{check.advice}</p>}<small>{check.category} · {check.weight} {check.weight === 1 ? 'point' : 'points'}</small></div>
    </details>
  )
}

function Checks({ analysis, filter, setFilter, category, setCategory }: { analysis: Analysis; filter: string; setFilter: (value: string) => void; category: string; setCategory: (value: string) => void }) {
  const filtered = analysis.checks.filter(check => (filter === 'all' || check.status === filter) && (category === 'all' || check.category === category))
  return (
    <div className="panel-animation">
      <div className="panel-heading"><h3>Diagnostic checks</h3><p>Open any result to see the evidence, weight, and next step.</p></div>
      <div className="filters">
        <label><span className="sr-only">Filter by status</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All results</option>{Object.entries(status).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select><ChevronDown size={15} /></label>
        <label><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={15} /></label>
        <span aria-live="polite">{filtered.length} of {analysis.checks.length} checks</span>
      </div>
      <div className="findings">{filtered.length ? filtered.map(check => <FindingRow key={check.id} check={check} />) : <p>No checks match these filters.</p>}</div>
    </div>
  )
}

function MatchResult({ result }: { result: JobMatch }) {
  if (result.score === null) return <p className="match-empty" role="status">No skills from the supported vocabulary were found. Try pasting the full requirements section.</p>
  const lists = [
    { name: 'Matched skills', pairs: result.matched, empty: 'No supported matches found.', icon: Check },
    { name: 'Skills without resume evidence', pairs: result.missing, empty: 'Your resume mentions every recognized posting skill.', icon: CircleAlert },
  ]
  return (
    <div className="match-result">
      <div className="match-score" role="status"><strong>{result.score}%</strong><div><h4>Weighted skill coverage</h4><p>{result.requiredMatched} of {result.requiredCount} required skills shown · {result.evidencedCount} matches in action statements</p></div></div>
      <p className="match-caption">Required, mentioned and preferred skills contribute 3, 2 and 1 points. Coverage reflects only terms recognized in this posting.</p>
      <div className="match-grid">
        {lists.map(list => <div key={list.name} className="metric-card"><h4><list.icon size={17} /> {list.name}</h4>
          {list.pairs.length ? list.pairs.map(pair => <details className="skill" key={pair.job.name}><summary><strong>{pair.job.name}</strong><span>{pair.job.level}</span><ChevronDown size={14} /></summary>
            <p><b>Posting</b> {pair.job.evidence}</p>{pair.resume ? <p><b>Resume</b> {pair.resume.evidence}</p> : <p>If you have this skill, add a relevant example. Keep any additions accurate.</p>}
          </details>) : <p>{list.empty}</p>}
        </div>)}
      </div>
    </div>
  )
}

function Preview({ resume }: { resume: Resume }) {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [searchAll, setSearchAll] = useState(false)
  const lines = (searchAll && query.trim() ? resume.pages : [resume.pages[page]]).flatMap((item, index) =>
    item.text.split('\n').map((line, row) => ({ line, page: searchAll && query.trim() ? index : page, row })),
  )
  const term = query.trim()
  const pattern = term ? new RegExp('(' + term.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&') + ')', 'gi') : undefined
  const matchingLines = pattern ? lines.filter(({ line }) => line.search(pattern) >= 0) : []
  const visible = searchAll && term ? matchingLines : lines
  const renderLine = (line: string): ReactNode => pattern ? line.split(pattern).map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part) : line

  return (
    <div className="panel-animation">
      <div className="panel-heading"><h3>Extracted resume preview</h3><p>Review the text and reading order used by the analyzer.</p></div>
      <div className="preview-controls">
        <label className="preview-search"><Search size={17} /><input type="search" aria-label="Search resume text" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} placeholder="Find in resume" /></label>
        {resume.pages.length > 1 && <div className="pagination"><button className="icon-button" aria-label="Previous page" disabled={page === 0 || Boolean(searchAll && term)} onClick={() => setPage(page - 1)}><ArrowLeft size={16} /></button><span>{page + 1} / {resume.pages.length}</span><button className="icon-button" aria-label="Next page" disabled={page === resume.pages.length - 1 || Boolean(searchAll && term)} onClick={() => setPage(page + 1)}><ArrowRight size={16} /></button></div>}
      </div>
      {resume.pages.length > 1 && <label className="all-pages"><input type="checkbox" checked={searchAll} onChange={event => setSearchAll(event.target.checked)} /> Search all pages</label>}
      {term && <p className="search-count" role="status">{matchingLines.length} matching {matchingLines.length === 1 ? 'line' : 'lines'}</p>}
      {resume.warnings.length > 0 && <div className="preview-warning"><CircleAlert size={17} /><p>{resume.warnings.join(' ')}</p></div>}
      <div className="resume-paper" tabIndex={0} aria-label="Extracted text">
        {visible.length ? visible.map(({ line, page, row }) => <div key={page + '-' + row} className={heading(line) ? 'resume-heading' : ''}>{searchAll && term && <small>Page {page + 1} · </small>}{renderLine(line) || '\u00a0'}</div>) : <p>No matching lines.</p>}
      </div>
    </div>
  )
}
