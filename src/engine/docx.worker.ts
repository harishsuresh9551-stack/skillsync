
import mammoth from 'mammoth'
import { unzipSync, zipSync, strFromU8 } from 'fflate'
import { cleanText } from './model'

self.onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    let expanded = 0
    let count = 0
    const files = unzipSync(new Uint8Array(data), {
      filter: entry => {
        expanded += Math.max(entry.originalSize, entry.size)
        count++
        if (expanded > 40 * 1024 ** 2 || count > 2000) throw new Error('The expanded DOCX archive is too large.')
        if (/(?:^[/\\]|[\\:]|(?:^|\/)\.\.(?:\/|$))/.test(entry.name)) throw new Error('The DOCX contains an invalid archive path.')
        return /\.(?:xml|rels)$/i.test(entry.name)
      },
    })
    if (!files['word/document.xml']) throw new Error('The file does not contain a DOCX document.')
    const documentXml = strFromU8(files['word/document.xml'])
    // Parse a new archive whose entries contain only the bounded XML and relationship files.
    const safeArchive = zipSync(files, { level: 0 })
    const result = await mammoth.extractRawText({ arrayBuffer: safeArchive.buffer })
    self.postMessage({
      pages: [{ text: cleanText(result.value).replace(/\n{3,}/g, '\n\n') }],
      warnings: [...new Set(result.messages.map(message => message.message))].slice(0, 8),
      hasTables: /<(?:[\w.-]+:)?tbl(?=[\s>])/.test(documentXml),
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : ''
    self.postMessage({ error: /^(?:The expanded|The file does not|The DOCX contains)/.test(detail) ? detail : 'This DOCX could not be opened. Check that it is an unencrypted Word document.' })
  }
}
