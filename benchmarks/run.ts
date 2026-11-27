
import { analyzeResume } from '../src/engine/analyze'
import { extractSkills } from '../src/engine/skills'
import { development } from './development'
import { heldOut } from './held-out'
import { audit } from './audit'
import { verification } from './verification'
import { evaluatedDetectors, type Benchmark } from './types'

type Counts = { tp: number; fp: number; fn: number }

function add(counts: Counts, expectedValues: string[], actualValues: string[]) {
  const expected = new Set(expectedValues)
  const actual = new Set(actualValues)
  for (const label of actual) counts[expected.has(label) ? 'tp' : 'fp']++
  for (const label of expected) if (!actual.has(label)) counts.fn++
}

const percent = (ratio: number) => (ratio * 100).toFixed(2) + '%'
function metrics({ tp, fp, fn }: Counts) {
  return { tp, fp, fn, precision: percent(tp / (tp + fp) || 0), recall: percent(tp / (tp + fn) || 0), F1: percent(2 * tp / (2 * tp + fp + fn) || 0) }
}

function evaluate(data: Benchmark) {
  const skills = { tp: 0, fp: 0, fn: 0 }
  const detectors = { tp: 0, fp: 0, fn: 0 }
  const failures: { task: string; row: number; expected: string; actual: string }[] = []
  data.skills.forEach((example, row) => {
    const actual = extractSkills(example.text, example.mode).map(hit => hit.name)
    add(skills, example.skills, actual)
    if ([...actual].sort().join() !== [...example.skills].sort().join()) failures.push({ task: 'Skills', row: row + 1, expected: example.skills.join(', '), actual: actual.join(', ') })
  })
  data.detectors.forEach((example, row) => {
    const result = analyzeResume({ name: 'Synthetic.txt', format: 'txt', bytes: example.text.length, warnings: [], pages: [{ text: example.text }] })
    const actual = result.checks.filter(check => check.status === 'review' && (evaluatedDetectors as readonly string[]).includes(check.id)).map(check => check.id)
    add(detectors, example.flagged, actual)
    if ([...actual].sort().join() !== [...example.flagged].sort().join()) failures.push({ task: 'Diagnostics', row: row + 1, expected: example.flagged.join(', '), actual: actual.join(', ') })
  })
  console.table({ 'Canonical skill labels': metrics(skills), 'Selected diagnostic flags': metrics(detectors) })
  if (failures.length) console.table(failures)
}

for (const [name, dataset] of Object.entries({ development, heldOut, audit, verification })) {
  console.log('\n' + name + ' / ' + dataset.skills.length + ' skill examples, ' + dataset.detectors.length + ' diagnostic examples')
  evaluate(dataset)
}
