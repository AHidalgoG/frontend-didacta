import { type Material } from '../model'
export function plainText(m: Material) {
  return [
    m.title,
    'Material de demostración',
    ...m.blocks.map(b => {
      if (b.type === 'text') return b.value
      if (b.type === 'source') return 'Fuente de demostración: ' + b.document + '. ' + b.fragment
      if (b.type === 'list') return [b.title, ...b.items.map(i => '• ' + i)].join('\n')
      return [b.title, b.headers.join(' | '), ...b.rows.map(r => r.join(' | '))].join('\n')
    })
    ].join('\n\n')
}
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export function download(m: Material) {
  const body = m.blocks.map(b => {
    if (b.type === 'text') return '<p>' + escape(b.value) + '</p>'
    if (b.type === 'source') return '<aside>Fuente de demostración: ' + escape(b.document) + '. ' + escape(b.fragment) + '</aside>'
    const heading = '<h2>' + escape(b.title) + '</h2>'
    if (b.type === 'list') return heading + '<ul>' + b.items.map(i => '<li>' + escape(i) + '</li>').join('') + '</ul>'
    return heading + '<table><thead><tr>' + b.headers.map(h => '<th scope="col">' + escape(h) + '</th>').join('') + '</tr></thead><tbody>' + b.rows.map(r => '<tr>' + r.map(v => '<td>' + escape(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'
  }).join('')
  const html = '<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escape(m.title) + '</title><style>body{font:17px/1.55 system-ui;color:#203348;max-width:760px;margin:3rem auto;padding:0 1rem;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #8593a3;padding:.5em;text-align:left}aside{border-left:3px solid #2856a3;padding-left:1em}@media print{body{margin:0}tr{break-inside:avoid}}</style><main><p>Didacta · Material de demostración</p><h1>' + escape(m.title) + '</h1>' + body + '</main></html>'
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = (m.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').trim().slice(0, 90) || 'Material') + '.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

