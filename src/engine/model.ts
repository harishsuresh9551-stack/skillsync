export type Format = 'pdf' | 'docx' | 'txt'

export interface Page {
  text: string
  possibleColumns?: boolean
  smallText?: boolean
  mixedDirection?: boolean
}

export interface Resume {
  name: string
  format: Format
  bytes: number
  pages: Page[]
  warnings: string[]
  hasTables?: boolean
}

export const categories = ['ATS readability', 'Structure', 'Content & impact', 'Writing quality', 'Formatting'] as const
export type Category = typeof categories[number]
export type Status = 'pass' | 'review' | 'skip'

export interface Check {
  id: string
  category: Category
  title: string
  status: Status
  weight: number
  evidence: string
  advice: string
}

export function scoreChecks(checks: Check[]) {
  const scored = checks.filter(check => check.status !== 'skip')
  const total = scored.reduce((sum, check) => sum + check.weight, 0)
  const passed = scored.reduce((sum, check) => sum + (check.status === 'pass' ? check.weight : 0), 0)
  return total ? Math.round(passed / total * 100) : null
}

export function cleanText(text: string) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').trim()
}
