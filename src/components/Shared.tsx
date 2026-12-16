import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BookOpen, BookmarkPlus, Check, Copy, Download, FileText, X } from 'lucide-react'
import type { Material } from '../model'
import { download, plainText } from '../services/export'
import { inlineParts } from '../services/material'

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === ref.current) close() }}>
    <div className="modal-inner">
      <div className="section-line">
        <h2>{title}</h2>
        <button className="icon" aria-label="Cerrar" onClick={close}><X /></button>
        </div>
      {children}
      </div>
    </dialog>
}
export type Action = { type: 'rename' | 'delete'; name: string; run: (value: string) => void }
export function ActionDialog({ action, close }: { action: Action; close: () => void }) {
  const [name, setName] = useState(action.name)
  return <Modal title={action.type === 'rename' ? 'Cambiar nombre' : 'Confirmar eliminación'} close={close}>
    <form onSubmit={e => {
      e.preventDefault();
      action.run(name.trim());
      close()
    }}>
      {action.type === 'rename' ? <label className="field">Nombre<input autoFocus value={name} maxLength={150} required onChange={e => setName(e.target.value)} /></label> : <p>¿Eliminar «{action.name}» de este cuaderno? Esta acción es permanente.</p>}
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={close}>Cancelar</button>
        <button className={action.type === 'delete' ? 'danger' : 'primary'} disabled={action.type === 'rename' && !name.trim()}>
          {action.type === 'rename' ? 'Guardar nombre' : 'Eliminar'}
          </button>
        </div>
      </form>
    </Modal>
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty">
    <span className="tile-icon blue"><BookOpen /></span>
    <h2>{title}</h2>
    <p>{children}</p>
    </div>
}
function Inline({ text }: { text: string }) {
  return <>{inlineParts(text).map((part, index) => index % 2 === 0 ? part :
    part.startsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> :
    part.startsWith('*') ? <em key={index}>{part.slice(1, -1)}</em> : <code key={index}>{part.slice(1, -1)}</code>)}</>
}

export function Sheet({ material, children }: { material: Material; children?: ReactNode }) {
  return <article className="sheet">
    <span className="material-label"><FileText size={15} /> Material de Didacta</span>
    <h2><Inline text={material.title} /></h2>
    {material.blocks.map((b, i) => {
      if (b.type === 'text') return <p key={i}><Inline text={b.value} /></p>
      if (b.type === 'heading') return <h3 key={i}><Inline text={b.value} /></h3>
      if (b.type === 'code') return <pre key={i}><code>{b.value}</code></pre>
      if (b.type === 'source') return <aside className="source" key={i}>
        <strong>Fuente curricular recuperada</strong>
        <span>{b.document}. {b.fragment}</span>
        <details><summary>Ver pasaje</summary><p>{b.excerpt}</p></details>
        </aside>
      if (b.type === 'list') {
        const List = b.ordered ? 'ol' : 'ul'
        return <List key={i}>{b.items.map((v, k) => <li key={k}><Inline text={v} /></li>)}</List>
      }
      return <div key={i} className="table-scroll" tabIndex={0} role="region" aria-label={b.title}>
          <table>
            <thead><tr>{b.headers.map((x, k) => <th scope="col" key={k}><Inline text={x} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((v, j) => <td key={j}><Inline text={v} /></td>)}</tr>)}</tbody>
            </table>
          </div>
    })}
    {children}
    </article>
}
export function MaterialActions({ material, onSave, saved, notify }: { material: Material; onSave?: () => void; saved?: boolean; notify: (s: string) => void }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(plainText(material));
      notify('Material copiado.')
    } catch { notify('El navegador bloqueó la copia. Puedes seleccionar el texto o descargar el material.') }
  }
  return <div className="actions">
    {onSave && <button onClick={onSave} disabled={saved}>
      {saved ? <Check /> : <BookmarkPlus />}
      {saved ? 'Guardado en Mis recursos' : 'Guardar en Mis recursos'}
      </button>}
    <button onClick={copy}><Copy />Copiar</button>
    <button onClick={() => {
      download(material);
      notify('Descarga preparada para imprimir.')
    }}><Download />Descargar para imprimir</button>
    </div>
}

