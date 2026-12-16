import { type Material } from '../model'
import { inlineParts } from './material'
const strip = (text: string) => inlineParts(text).map((part, i) => i % 2 === 0 ? part : part.startsWith('**') ? part.slice(2, -2) : part.slice(1, -1)).join('')
export function plainText(m: Material) {
  return [
    strip(m.title),
    ...m.blocks.map(b => {
      if (b.type === 'text' || b.type === 'heading') return strip(b.value)
      if (b.type === 'code') return b.value
      if (b.type === 'source') return 'Fuente curricular: ' + b.document + '. ' + b.fragment + '\n' + b.excerpt
      if (b.type === 'list') return b.items.map((item, i) => (b.ordered ? (i + 1) + '. ' : '• ') + strip(item)).join('\n')
      return [b.headers.map(strip).join(' | '), ...b.rows.map(r => r.map(strip).join(' | '))].join('\n')
    })
    ].join('\n\n')
}
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const inline = (text: string) => inlineParts(text).map((part, i) => {
  if (i % 2 === 0) return escape(part)
  if (part.startsWith('**')) return '<strong>' + escape(part.slice(2, -2)) + '</strong>'
  const tag = part.startsWith('*') ? 'em' : 'code'
  return `<${tag}>${escape(part.slice(1, -1))}</${tag}>`
}).join('')

export function printableHtml(m: Material) {
  const body = m.blocks.map(b => {
    if (b.type === 'text') return '<p>' + inline(b.value) + '</p>'
    if (b.type === 'heading') return '<h2>' + inline(b.value) + '</h2>'
    if (b.type === 'code') return '<pre><code>' + escape(b.value) + '</code></pre>'
    if (b.type === 'source') return '<aside>Fuente curricular: ' + escape(b.document) + '. ' + escape(b.fragment) + '<p>' + escape(b.excerpt) + '</p></aside>'
    if (b.type === 'list') {
      const tag = b.ordered ? 'ol' : 'ul'
      return `<${tag}>${b.items.map(i => '<li>' + inline(i) + '</li>').join('')}</${tag}>`
    }
    return '<table><thead><tr>' + b.headers.map(h => '<th scope="col">' + inline(h) + '</th>').join('') + '</tr></thead><tbody>' + b.rows.map(r => '<tr>' + r.map(v => '<td>' + inline(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'
  }).join('')
  return '<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escape(strip(m.title)) + '</title><style>body{font:17px/1.55 system-ui;color:#203348;max-width:760px;margin:3rem auto;padding:0 1rem;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif}pre{white-space:pre-wrap}table{border-collapse:collapse;width:100%}td,th{border:1px solid #8593a3;padding:.5em;text-align:left}aside{border-left:3px solid #2856a3;padding-left:1em}@media print{body{margin:0}tr{break-inside:avoid}}</style><main><p>Didacta · Material docente</p><h1>' + inline(m.title) + '</h1>' + body + '</main></html>'
}

export function download(m: Material) {
  const html = printableHtml(m)
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = (m.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').trim().slice(0, 90) || 'Material') + '.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

