
import type { Analysis } from './analyze'
import type { JobMatch } from './skills'

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]!)

export function buildReport(fileName: string, analysis: Analysis, job?: JobMatch) {
  const e = escapeHtml
  const jobMarkup = job ? '<h2>Job comparison</h2><p>Weighted skill coverage: ' + (job.score === null ? 'Unavailable' : job.score + '%') +
    '. Required skills shown: ' + job.requiredMatched + ' of ' + job.requiredCount + '. Matched skills demonstrated in action statements: ' + job.evidencedCount + '.</p>' +
    [['Matched skills', job.matched], ['Skills without resume evidence', job.missing]].map(([title, entries]) => {
      const pairs = entries as JobMatch['matched']
      return '<h3>' + title + '</h3>' + (!pairs.length ? '<p>None.</p>' : '<ul>' + pairs.map(pair =>
        '<li><strong>' + e(pair.job.name) + '</strong> (' + e(pair.job.level) + ') · Posting: ' + e(pair.job.evidence) +
        (pair.resume ? ' · Resume: ' + e(pair.resume.evidence) : '') + '</li>').join('') + '</ul>')
    }).join('') : ''
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SkillSync Analysis Report</title>' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
    '<style>body{font:16px/1.55 system-ui;color:#20201e;max-width:880px;margin:3rem auto;padding:0 1.3rem}h1,h2{font-family:Georgia,serif}h1{font-size:2.7rem}h2{border-bottom:1px solid #b39762;padding-bottom:.3rem}li{margin:.4rem 0}article{break-inside:avoid;margin-bottom:1rem}article p{margin:.2rem 0}.status{font-size:.85rem;color:#585048}.brand{letter-spacing:.18em;text-transform:uppercase;color:#775b30}@media print{body{margin:0;max-width:none}}</style></head><body>' +
    '<p class="brand">SkillSync / Resume Intelligence</p><h1>Resume analysis report</h1><p>' + e(fileName) + ' · ' + analysis.wordCount + ' extracted words</p>' +
    '<h2>Quality score · ' + analysis.score + '/100</h2><p>Weighted share of applicable checks passed. This is a heuristic review and carries no ATS certification or hiring prediction.</p><ul>' +
    analysis.ratings.map(rating => '<li>' + e(rating.category) + ' · ' + (rating.score ?? 'Unavailable') + '</li>').join('') + '</ul><h2>Priority improvements</h2>' +
    (analysis.recommendations.length ? '<ol>' + analysis.recommendations.map(check => '<li><strong>' + e(check.title) + '</strong> · ' + e(check.advice) + ' ' + e(check.evidence) + '</li>').join('') + '</ol>' : '<p>No priority findings in this analysis.</p>') +
    jobMarkup + '<h2>All checks</h2>' + analysis.checks.map(check => '<article><strong>' + e(check.title) + '</strong><p class="status">' + e(check.category) + ' · ' + (check.status === 'skip' ? 'Not applicable' : check.status === 'review' ? 'Needs review' : 'Passed') + '</p><p>' + e(check.evidence) + '</p>' + (check.status === 'review' ? '<p>' + e(check.advice) + '</p>' : '') + '</article>').join('') +
    '<footer><p>This local report can contain excerpts from your resume and job posting. Keep it private.</p></footer></body></html>'
}

export function downloadReport(fileName: string, analysis: Analysis, job?: JobMatch) {
  const blob = new Blob([buildReport(fileName, analysis, job)], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'SkillSync-Analysis.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
