import type { Block, Material } from '../model'

export type Source = { nombre_archivo: string; pagina: number; fragmento: number; texto: string }

const heading = /^#{1,6}\s+(.+)$/
const listItem = /^(\d+[.)]|[-+*])\s+(.+)$/
const divider = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/
const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())

// Treat model output as text. React and the HTML exporter escape every cell.
export function toMaterial(markdown: string, sources: Source[] = [], savedTitle?: string): Material {
  const lines = markdown.trim().split(/\r?\n/)
  const blocks: Block[] = []
  const firstHeading = lines[0].match(heading)
  const title = savedTitle ?? firstHeading?.[1] ?? 'Respuesta de Didacta'
  let index = firstHeading ? 1 : 0
  while (index < lines.length) {
    const line = lines[index++]
    const section = line.match(heading)
    const item = line.match(listItem)
    if (!line.trim()) continue
    if (section) {
      blocks.push({ type: 'heading', value: section[1] })
    } else if (/^\s*```/.test(line)) {
      const code: string[] = []
      while (index < lines.length && !/^\s*```/.test(lines[index])) code.push(lines[index++])
      if (index < lines.length) index++
      blocks.push({ type: 'code', value: code.join('\n') })
    } else if (line.includes('|') && divider.test(lines[index] ?? '')) {
      const headers = cells(line)
      const rows: string[][] = []
      index++
      while (index < lines.length && lines[index].includes('|')) rows.push(cells(lines[index++]))
      blocks.push({ type: 'table', title: 'Tabla', headers, rows })
    } else if (item) {
      const ordered = /^\d/.test(item[1])
      const items = [item[2]]
      for (let match = lines[index]?.match(listItem); match && /^\d/.test(match[1]) === ordered; match = lines[++index]?.match(listItem)) {
        items.push(match[2])
      }
      blocks.push({ type: 'list', items, ordered })
    } else {
      const paragraph = [line]
      while (index < lines.length) {
        const next = lines[index]
        if (!next.trim() || heading.test(next) || listItem.test(next) || /^\s*```/.test(next) || divider.test(lines[index + 1] ?? '')) break
        paragraph.push(next)
        index++
      }
      blocks.push({ type: 'text', value: paragraph.join('\n') })
    }
  }
  if (firstHeading && savedTitle && savedTitle !== firstHeading[1]) blocks.unshift({ type: 'heading', value: firstHeading[1] })
  for (const source of sources) {
    blocks.push({ type: 'source', document: source.nombre_archivo, fragment: `Página ${source.pagina} · Fragmento ${source.fragmento}`, excerpt: source.texto })
  }
  return { title, blocks }
}

export function inlineParts(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g)
}
