import { useRef, useState } from 'react'
import { ArrowLeft, Bookmark, FileText, FolderOpen, Laptop, Moon, Pencil, Plus, Search, Sun, Trash2 } from 'lucide-react'
import { documentStates, type CurriculumDoc, type DocState, type Notebook, type Resource } from '../model'
import { Empty, MaterialActions, Sheet, type Action } from './Shared'
import type { Status } from '../services/api'

function SearchBox({ value, change, label }: { value: string; change: (s: string) => void; label: string }) {
  return <label className="search">
    <Search />
    <input type="search" aria-label={label} placeholder={label + '…'} value={value} onChange={e => change(e.target.value)} />
    </label>
}
const normalize = (s: string) => s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function Library({ docs, add, remove, uploading }: { docs: CurriculumDoc[]; add: (files: File[]) => void; remove: (doc: CurriculumDoc) => void; uploading: boolean }) {
  const [q, setQ] = useState(''), [status, setStatus] = useState<DocState | ''>('')
  const file = useRef<HTMLInputElement>(null)
  const filtered = docs.filter(d => normalize(d.name).includes(normalize(q)) && (!status || d.status === status))
  return <>
    <header className="page-heading">
      <div>
        <h1>Biblioteca curricular</h1>
        <p>Reúne los documentos de referencia de tu cuaderno.</p>
        </div>
      <button className="primary" disabled={uploading} onClick={() => file.current?.click()}><Plus />{uploading ? 'Enviando PDF…' : 'Incorporar PDF'}</button>
      <input
        className="sr"
        tabIndex={-1}
        ref={file}
        aria-label="Seleccionar archivos PDF"
        type="file"
        multiple
        accept=".pdf,application/pdf"
        onChange={e => {
          add(Array.from(e.target.files || []));
          e.target.value = ''
        }} />
      </header>
    <div className="filter-row">
      <SearchBox label="Buscar documentos" value={q} change={setQ} />
      <select className="filter" aria-label="Filtrar por estado" value={status} onChange={e => setStatus(e.target.value as DocState | '')}>
        <option value="">Todos los estados</option>
        {documentStates.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
    <div className="collection">
      {filtered.map(d => <div className="item" key={d.id}>
        <span className="tile-icon blue"><FileText /></span>
        <div className="item-text">
          <strong>{d.name}</strong>
          <small>PDF local · {Math.max(1, Math.round(d.size / 1024)).toLocaleString('es-CL')} KB</small>
          {d.error && <small>{d.error}</small>}
          </div>
        <span role="status" className={'state state-' + d.status}>{d.status}</span>
        <button className="icon" onClick={() => remove(d)} aria-label={'Eliminar ' + d.name}>
          <Trash2 />
          </button>
        </div>)}
      </div>
    {!filtered.length && <Empty title={docs.length ? 'Sin coincidencias' : 'Tu biblioteca está vacía'}>
      {docs.length ? 'Cambia la búsqueda o el filtro de estado.' : 'Selecciona «Incorporar PDF» para añadir el primer documento.'}
      </Empty>}
    <p className="foot-note">Los PDF con texto se indexan en este equipo. Tras quedar disponibles, Didacta puede citarlos en sus respuestas.</p>
    </>
}
export function Resources({ items, selected, open, ask, rename, remove, notify }: { items: Resource[]; selected?: Resource; open: (id?: string) => void; ask: (a: Action) => void; rename: (id: string, s: string) => void; remove: (id: string) => void; notify: (s: string) => void }) {
  const [q, setQ] = useState('')
  const filtered = items.filter(r => normalize(r.material.title).includes(normalize(q)))
  function tools(r: Resource) {
    return <div className="row-tools">
      <button
        className="icon"
        aria-label={'Renombrar ' + r.material.title}
        onClick={() => ask({ type: 'rename', name: r.material.title, run: v => rename(r.id, v) })}>
        <Pencil />
        </button>
      <button
        className="icon"
        aria-label={'Eliminar ' + r.material.title}
        onClick={() => ask({ type: 'delete', name: r.material.title, run: () => remove(r.id) })}>
        <Trash2 />
        </button>
      </div>
  }
  if (selected) return <>
    <div className="detail-bar">
      <button className="text-button" onClick={() => open()}><ArrowLeft />Mis recursos</button>
      {tools(selected)}
      </div>
    <h1 className="sr">Recurso guardado</h1>
    <Sheet material={selected.material}>
      <MaterialActions material={selected.material} notify={notify} />
      </Sheet>
    </>
  return <>
    <header className="page-heading">
      <div><h1>Mis recursos</h1><p>Vuelve al material que guardaste para tus clases.</p></div>
      </header>
    <div className="filter-row"><SearchBox value={q} change={setQ} label="Buscar recursos" /></div>
    {filtered.length ? <div className="collection">
      {filtered.map(r => <div key={r.id} className="item">
        <span className="tile-icon sage"><Bookmark /></span>
        <button className="item-text item-link" onClick={() => open(r.id)}>
          <strong>{r.material.title}</strong>
          <small>Abrir material guardado</small>
          </button>
        {tools(r)}
        </div>)}
      </div> : <Empty title={items.length ? 'Sin coincidencias' : 'Aquí encontrarás tus materiales'}>
        {items.length ? 'Prueba con otro nombre de recurso.' : 'Elige «Guardar en Mis recursos» al pie de una respuesta. Podrás abrir esa versión cuando prepares tu clase.'}
        </Empty>}
    </>
}
export function Settings({ theme, change, status }: { theme: Notebook['theme']; change: (t: Notebook['theme']) => void; status?: Status }) {
  return <>
    <header className="page-heading">
      <div><h1>Configuración</h1><p>Adapta el cuaderno a tu forma de trabajar.</p></div>
      </header>
    <section className="settings-panel">
      <h2>Apariencia</h2>
      <fieldset>
        <legend>Elige el modo de lectura</legend>
        <div className="theme-options">
          {(['light', 'dark'] as const).map(t => <label key={t} className={theme === t ? 'chosen' : ''}>
            {t === 'light' ? <Sun /> : <Moon />}
            {t === 'light' ? 'Claro' : 'Oscuro'}
            <input type="radio" name="theme" checked={theme === t} onChange={() => change(t)} />
            </label>)}
          </div>
        </fieldset>
      </section>
    <section className="settings-panel">
      <div className="section-title"><Laptop /><h2>Servicios locales</h2></div>
      {status ? <>
        <p>{status.ollama.disponible
          ? (status.ollama.modelo_activo_instalado ?? status.ollama.base_instalado) ? 'Modelo de generación disponible.' : 'El modelo configurado falta en Ollama.'
          : status.ollama.error?.mensaje || 'Ollama no está disponible.'}</p>
        <p>{!status.rag.habilitado ? 'Consulta curricular desactivada.' :
          status.rag.embeddings_preparados && status.rag.indice_en_memoria
            ? `Biblioteca disponible con ${status.rag.disponibles} PDF indexados.`
            : status.rag.error_embeddings || status.rag.error_indice || 'La búsqueda curricular no está disponible.'}</p>
      </> : <p>Estado de los servicios locales sin confirmar.</p>}
      <div className="section-title"><FolderOpen /><h3>Datos de este equipo</h3></div>
      <p>Las conversaciones, los recursos, las preferencias y los PDF se guardan en el servidor local. Puedes descargar tus materiales para conservar una copia independiente.</p>
      </section>
    </>
}

