
import { cleanText, type Format, type Page, type Resume } from './model'

export const MAX_BYTES = 10 * 1024 ** 2
const MAX_TEXT = 150_000

export function validateFile(file: Pick<File, 'name' | 'size'>): Format {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (extension !== 'pdf' && extension !== 'docx' && extension !== 'txt') throw new Error('Choose a PDF, DOCX, or TXT file.')
  if (!file.size) throw new Error('The file is empty. Choose a resume with readable text.')
  if (file.size > MAX_BYTES) throw new Error('The file exceeds the 10 MB limit.')
  return extension
}

interface TextRun {
  str: string
  transform: number[]
  width: number
  dir: string
}

export function pdfPage(runs: TextRun[], width: number): Page {
  const rows: { y: number; runs: TextRun[] }[] = []
  const sorted = runs.filter(run => run.str.trim()).sort((a, b) => b.transform[5] - a.transform[5])
  for (const run of sorted) {
    const y = run.transform[5]
    const last = rows.at(-1)
    if (last && Math.abs(last.y - y) < 2.8) last.runs.push(run)
    else rows.push({ y, runs: [run] })
  }

  let splitRows = 0
  const text = rows.map(row => {
    row.runs.sort((a, b) => a.transform[4] - b.transform[4])
    let hasSplit = false
    let previous: TextRun | undefined
    let line = ''
    for (const run of row.runs) {
      if (previous) {
        const gap = run.transform[4] - previous.transform[4] - previous.width
        const wideGap = gap > width * 0.12 && run.transform[4] > width * 0.44
        hasSplit ||= wideGap
        if (gap > 1.7 && !/\s$/.test(line) && !/^\s/.test(run.str)) line += wideGap ? '     ' : ' '
      }
      line += run.str
      previous = run
    }
    if (hasSplit) splitRows++
    return line.trim()
  }).join('\n')
  const letters = sorted.reduce((count, run) => count + run.str.trim().length, 0)
  const small = sorted.filter(run => Math.hypot(run.transform[2], run.transform[3]) < 9).reduce((count, run) => count + run.str.trim().length, 0)
  const directions = new Set(sorted.map(run => run.dir))
  return { text, possibleColumns: splitRows >= 4 && splitRows / rows.length >= 0.2, smallText: letters > 0 && small / letters >= 0.25, mixedDirection: directions.has('rtl') && directions.has('ltr') }
}

async function readPdf(data: ArrayBuffer) {
  if (!new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-')) throw new Error('The file does not contain a PDF header.')
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = workerUrl
  const assetBase = new URL(import.meta.env.BASE_URL + 'pdfjs/', window.location.href)
  const task = getDocument({
    data, enableXfa: false, useWasm: false,
    cMapUrl: new URL('cmaps/', assetBase).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', assetBase).href,
    canvasMaxAreaInBytes: 16 * 1024 ** 2,
  })
  const pages: Page[] = []
  let length = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const read = async () => {
    const pdf = await task.promise
    if (pdf.numPages > 30) throw new Error('This PDF has more than 30 pages. Upload the resume pages only.')
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const content = await page.getTextContent()
      const parsed = pdfPage(content.items.filter(item => 'str' in item), page.view[2] - page.view[0])
      length += parsed.text.length
      if (length > MAX_TEXT) throw new Error('This document contains too much text. Upload the resume pages only.')
      pages.push(parsed)
      page.cleanup()
    }
  }
  try {
    await Promise.race([
      read(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('PDF extraction timed out. Try exporting a simpler copy.')), 20_000) }),
    ])
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw new Error('This PDF is password protected. Export an unlocked copy to continue.')
    if (error instanceof Error && error.name === 'InvalidPDFException') throw new Error('This PDF could not be read. Export a new copy and try again.')
    throw error
  } finally {
    clearTimeout(timer)
    await task.destroy()
  }
  return { pages, warnings: pages.some(page => page.text.trim().length < 20) ? ['At least one PDF page contains little or no extractable text. Check for blank pages or scans.'] : [] }
}

function readDocx(data: ArrayBuffer): Promise<Pick<Resume, 'pages' | 'warnings' | 'hasTables'>> {
  const worker = new Worker(new URL('./docx.worker.ts', import.meta.url), { type: 'module' })
  return new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer)
      worker.terminate()
    }
    const timer = setTimeout(() => {
      finish()
      reject(new Error('DOCX extraction timed out. Try exporting a simpler copy.'))
    }, 15_000)
    worker.onmessage = ({ data: response }) => {
      finish()
      if (response.error) reject(new Error(response.error))
      else resolve(response)
    }
    worker.onerror = () => {
      finish()
      reject(new Error('This DOCX could not be processed. Try re-exporting it or saving it as a PDF.'))
    }
    worker.postMessage(data, [data])
  })
}

export async function extractResume(file: File): Promise<Resume> {
  const format = validateFile(file)
  const data = await file.arrayBuffer()
  const result = format === 'pdf' ? await readPdf(data) : format === 'docx' ? await readDocx(data) : {
    pages: [{
      text: cleanText(new TextDecoder(
        new Uint8Array(data, 0, Math.min(data.byteLength, 2)).join(',') === '255,254' ? 'utf-16le' :
          new Uint8Array(data, 0, Math.min(data.byteLength, 2)).join(',') === '254,255' ? 'utf-16be' : 'utf-8',
      ).decode(data)),
    }],
    warnings: [],
  }
  const text = result.pages.map(page => page.text).join('\n')
  if (text.length > MAX_TEXT) throw new Error('This document contains too much text. Upload the resume pages only.')
  if (!/[\p{L}\p{N}]{2}/u.test(text) || /\u0000/.test(text)) throw new Error(format === 'pdf' ? 'No readable text was found. Export a text-based PDF or run OCR on the scan first.' : 'No readable text was found. For TXT, save as UTF-8 and try again.')
  return { name: file.name, format, bytes: file.size, ...result }
}
