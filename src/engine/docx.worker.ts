
import mammoth from 'mammoth'
import { unzipSync, strFromU8 } from 'fflate'
import { cleanText } from './model'

self.onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    let expanded = 0
    let count = 0
    const files = unzipSync(new Uint8Array(data), {
      filter: entry => {
        expanded += entry.originalSize
        count++
        if (expanded > 40 * 1024 ** 2 || count > 2000) throw new Error('The expanded DOCX archive is too large.')
        return entry.name === 'word/document.xml'
      },
    })
    if (!files['word/document.xml']) throw new Error('The file does not contain a DOCX document.')
    const documentXml = strFromU8(files['word/document.xml'])
    const result = await mammoth.extractRawText({ arrayBuffer: data })
    self.postMessage({
      pages: [{ text: cleanText(result.value).replace(/\n{3,}/g, '\n\n') }],
      warnings: [...new Set(result.messages.map(message => message.message))].slice(0, 8),
      hasTables: /<(?:[\w.-]+:)?tbl(?=[\s>])/.test(documentXml),
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : ''
    self.postMessage({ error: /^(?:The expanded|The file does not)/.test(detail) ? detail : 'This DOCX could not be opened. Check that it is an unencrypted Word document.' })
  }
}
