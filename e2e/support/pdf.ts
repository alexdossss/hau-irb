import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

function minimalPdf(footer: string) {
  const stream = `BT /F1 10 Tf 72 40 Td (${footer}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let body = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((object, index) => {
    offsets.push(body.length)
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = body.length
  const entries = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return body
}

export function pdfFile(dir: string, name: string, options: { footer?: string; paddingMegabytes?: number } = {}) {
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, name)
  const padding = options.paddingMegabytes ? '%'.repeat(Math.round(options.paddingMegabytes * 1024 * 1024)) + '\n' : ''
  writeFileSync(file, minimalPdf(options.footer ?? 'Version 1.0 - 20 Oct 2026') + padding)
  return file
}
