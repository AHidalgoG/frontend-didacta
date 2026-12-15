import { type Notebook } from '../model'
import { initialNotebook } from './demo'
const key = 'margen.cuaderno.v1'
export function loadNotebook(): { data: Notebook; warning: string } {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { data: initialNotebook(), warning: '' }
    const data: Notebook = JSON.parse(raw)
    if (!Array.isArray(data.conversations) || !Array.isArray(data.documents) || !Array.isArray(data.resources)) throw new Error()
    for (const c of data.conversations) for (const t of c.turns) if (t.stage === 'generating') t.stage = 'stopped'
    return { data, warning: '' }
  } catch {
    return { data: initialNotebook(), warning: 'No se pudo leer el cuaderno local. Se abrió la demostración.' }
  }
}
export function saveNotebook(data: Notebook) { localStorage.setItem(key, JSON.stringify(data)) }

