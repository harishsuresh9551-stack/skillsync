
import { useRef, useState, type DragEvent } from 'react'
import { Activity, AudioLines, BarChart3, ChevronDown, FileSearch, FileText, Fingerprint, LockKeyhole, ScanLine, ShieldCheck, Target, Upload, X } from 'lucide-react'
import { analyzeResume } from './engine/analyze'
import { extractResume } from './engine/document'
import type { Resume } from './engine/model'
import { sampleResume } from './sample'
import Dashboard from './Dashboard'

const sampleAnalysis = analyzeResume(sampleResume)

export default function App() {
  const [resume, setResume] = useState<Resume | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [navOpen, setNavOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const chooseResume = useRef<HTMLButtonElement>(null)
  const navigationToggle = useRef<HTMLButtonElement>(null)
  const dropDepth = useRef(0)
  const processing = useRef(false)

  function goTo(id: string) {
    setNavOpen(false)
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }

  function showReport() {
    requestAnimationFrame(() => {
      const heading = document.getElementById('analysis-heading')
      heading?.focus({ preventScroll: true })
      goTo('analysis')
    })
  }

  function demo() {
    if (processing.current) return
    setError('')
    setResume(null)
    setRevision(value => value + 1)
    showReport()
  }

  async function handleFile(file?: File) {
    if (!file || processing.current) return
    processing.current = true
    setBusy(true)
    setError('')
    try {
      setResume(await extractResume(file))
      setRevision(value => value + 1)
      showReport()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'The document could not be opened.')
    } finally {
      processing.current = false
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    dropDepth.current = 0
    setDragging(false)
    if (processing.current) return
    if (event.dataTransfer.files.length > 1) {
      setError('Choose one resume at a time.')
      return
    }
    void handleFile(event.dataTransfer.files[0])
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar" id="top" onKeyDown={event => {
        if (event.key === 'Escape' && navOpen) {
          setNavOpen(false)
          navigationToggle.current?.focus()
        }
      }}>
        <div className="container nav-inner">
          <a href="#top" className="brand" aria-label="SkillSync home"><span className="brand-icon"><AudioLines size={20} strokeWidth={1.8} /></span>Skill<span>Sync</span></a>
          <button className="mobile-nav" ref={navigationToggle} aria-label={navOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={navOpen} aria-controls="navigation" onClick={() => setNavOpen(!navOpen)}>{navOpen ? <X size={21} /> : <ChevronDown size={21} />}</button>
          <nav id="navigation" aria-label="Main navigation" className={navOpen ? 'nav-open' : ''}>
            <a href="#analysis" onClick={() => setNavOpen(false)}>Analyzer</a>
            <a href="#method" onClick={() => setNavOpen(false)}>How it works</a>
            <a href="#privacy" onClick={() => setNavOpen(false)}>Privacy</a>
          </nav>
          <button className="btn secondary header-cta" onClick={() => {
            goTo('upload')
            chooseResume.current?.focus({ preventScroll: true })
          }}>Check my resume</button>
        </div>
      </header>
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <div className="hero-copy">
              <div className="eyebrow"><span></span> RESUME INTELLIGENCE</div>
              <h1>Know what your<br className="desktop-break" /> resume <em>really says.</em></h1>
              <p>See your resume the way a screening system reads it. Find what’s missing, strengthen the evidence, and tailor it to the role you want.</p>
              <div className="hero-meta"><span><ScanLine size={16} /> {sampleAnalysis.checks.length} diagnostic checks</span><span><LockKeyhole size={15} /> 100% local processing</span></div>
            </div>
            <div id="upload" className={'upload-card' + (dragging ? ' dragging' : '')}>
              <div className="upload-top"><span><Activity size={15} /> RESUME ANALYZER</span><span className="local-tag"><i></i> LOCAL SESSION</span></div>
              <div className="dropzone" onDragEnter={event => {
                event.preventDefault()
                dropDepth.current++
                setDragging(true)
              }} onDragOver={event => event.preventDefault()} onDragLeave={event => {
                event.preventDefault()
                dropDepth.current = Math.max(0, dropDepth.current - 1)
                if (!dropDepth.current) setDragging(false)
              }} onDrop={drop} aria-busy={busy}>
                <div className="upload-symbol"><Upload size={25} strokeWidth={1.5} /></div>
                <h2>{busy ? 'Reading your resume' : 'Drop your resume here'}</h2>
                <p>PDF, DOCX or TXT · Up to 10 MB</p>
                <input className="sr-only" tabIndex={-1} id="resume-file" aria-label="Resume file" type="file" accept=".pdf,.docx,.txt" ref={input} onChange={event => void handleFile(event.target.files?.[0])} />
                <button className="btn gold" ref={chooseResume} onClick={() => input.current?.click()} disabled={busy}><FileText size={17} />{busy ? 'Analyzing locally…' : 'Choose resume'}</button>
              </div>
              {error && <p className="upload-error" role="alert">{error}</p>}
              <div className="upload-bottom"><span><ShieldCheck size={15} /> Stays on your device</span><button onClick={demo} disabled={busy}>Try sample resume</button></div>
            </div>
          </div>
        </section>
        <section className="container analysis-section" id="analysis" aria-labelledby="analysis-heading">
          <div className="section-intro">
            <div><div className="eyebrow"><span></span> THE WORKSPACE</div><h2 id="analysis-heading" tabIndex={-1}>Resume analysis</h2></div>
            <span className="mode-tag"><i></i>{resume ? 'PRIVATE SESSION' : 'SAMPLE WORKSPACE'}</span>
          </div>
          <Dashboard key={revision} resume={resume ?? sampleResume} sample={!resume} sampleAnalysis={sampleAnalysis} busy={busy} onReset={demo} />
        </section>
        <section className="container methodology" id="method">
          <div className="eyebrow"><span></span> METHODOLOGY</div>
          <h2>From document to decisions.</h2>
          <div className="method-grid">
            <div><FileSearch /><h3>Read the extracted text</h3><p>Inspect exactly what came out of the document, including headings, contact fields and potentially confusing reading order.</p></div>
            <div><BarChart3 /><h3>See how you scored</h3><p>The quality score is the weighted share of applicable checks passed. Every check shows what triggered it and how to address it.</p></div>
            <div><Target /><h3>Compare with a role</h3><p>Paste a posting to compare normalized skills. Required skills carry more weight, and matches link back to your resume evidence.</p></div>
          </div>
        </section>
        <section className="container privacy" id="privacy">
          <div className="privacy-icon"><Fingerprint size={28} strokeWidth={1.5} /></div>
          <div><h2>Your work stays yours.</h2><p>Resume files and job descriptions are processed in this browser session. There’s no account, upload server, or external AI service.</p></div>
          <span className="mode-tag"><LockKeyhole size={14} /> LOCAL BY DESIGN</span>
        </section>
      </main>
      <footer className="container footer"><a href="#top" className="brand"><span className="brand-icon"><AudioLines size={18} /></span>Skill<span>Sync</span></a><p>Heuristic analysis · No ATS certification</p><span>VERSION 1.0</span></footer>
    </>
  )
}
