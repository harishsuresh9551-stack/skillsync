
import { strToU8, zipSync } from 'fflate'

export const body = [
  'Morgan Vale', 'morgan.vale@example.com', 'Experience',
  '- Built SQL reports for 15 clients.', '- Managed planning with Microsoft Excel.',
  'Skills', 'SQL, Excel', 'Education', 'Example University',
]
export const projects = ['Projects', '- Created a Python service for 20 users.', '- Automated operating reports.']

export const txt = Buffer.from(body.join('\n'))

export function docx(extra: Record<string, Uint8Array> = {}) {
  return Buffer.from(zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8('<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body.map(line => '<w:p><w:r><w:t>' + line + '</w:t></w:r></w:p>').join('') + '</w:body></w:document>'),
    ...extra,
  }))
}

export function pdf(blank = false) {
  const pageOne = blank ? [] : body
  const pageTwo = blank ? [] : projects
  const stream = (lines: string[]) => {
    const content = 'BT /F1 12 Tf 50 740 Td 17 TL ' + lines.map(line => '(' + line + ') Tj T*').join(' ') + ' ET'
    return '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'
  }
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream(pageOne),
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 7 0 R >>',
    stream(pageTwo),
  ]
  let contents = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = contents.length
    contents += (index + 1) + ' 0 obj\n' + object + '\nendobj\n'
    return offset
  })
  const start = contents.length
  return Buffer.from(contents + 'xref\n0 8\n0000000000 65535 f \n' + offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n')
}
