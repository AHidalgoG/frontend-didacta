import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BookOpen, BookmarkPlus, Check, Copy, Download, FileText, X } from 'lucide-react'
import type { Material } from '../model'
import { download, plainText } from '../services/export'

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
export function Sheet({ material, children }: { material: Material; children?: ReactNode }) {
  return <article className="sheet">
    <span className="demo-label"><FileText size={15} /> Respuesta simulada</span>
    <h2>{material.title}</h2>
    {material.blocks.map((b, i) => {
      if (b.type === 'text') return <p key={i}>{b.value}</p>
      if (b.type === 'source') return <aside className="source" key={i}>
        <strong>Fuente de demostración</strong>
        <span>{b.document}. {b.fragment}</span>
        </aside>
      return <section key={i}>
        <h3>{b.title}</h3>
        {b.type === 'list' ? <ul>{b.items.map((v, k) => <li key={k}>{v}</li>)}</ul> : <div className="table-scroll" tabIndex={0} role="region" aria-label={b.title}>
          <table>
            <thead><tr>{b.headers.map(x => <th scope="col" key={x}>{x}</th>)}</tr></thead>
            <tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>}
        </section>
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

