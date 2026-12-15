import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BookMarked, BookOpen, CalendarDays, ChevronDown, ChevronRight, ClipboardCheck, GraduationCap, Layers3, NotebookPen, Pencil, Square, Trash2 } from 'lucide-react'
import { courses, starters, subjects } from '../services/demo'
import type { Conversation, Kind, Material, Turn } from '../model'
import { MaterialActions, Sheet } from './Shared'

export const taskIcons = { plan: CalendarDays, guide: NotebookPen, exam: ClipboardCheck, curriculum: BookMarked }
type Props = {
  conversation?: Conversation; send: (prompt: string, course: string, subject: string, kind: Kind) => void; stop: () => void; retry: (t: Turn) => void;
  save: (id: string, m: Material) => void; saved: string[]; notify: (s: string) => void; rename: () => void; remove: () => void
  }
export function Workspace({ conversation: c, send, stop, retry, save, saved, notify, rename, remove }: Props) {
  const [draft, setDraft] = useState('')
  const [course, setCourse] = useState(c?.course || '')
  const [subject, setSubject] = useState(c?.subject || '')
  const [kind, setKind] = useState<Kind>(c?.kind || 'plan')
  const input = useRef<HTMLTextAreaElement>(null)
  const last = useRef<HTMLDivElement>(null)
  const busy = c?.turns.some(t => t.stage === 'generating')
  useEffect(() => { if (c?.turns.length) last.current?.scrollIntoView({ block: 'start' }) }, [c?.turns.length])
  function submit() {
    if (!busy && draft.trim()) {
      send(draft.trim(), course, subject, kind);
      setDraft('')
    }
  }
  const composer = <form className="composer" onSubmit={e => {
    e.preventDefault();
    submit()
  }}>
    <label htmlFor="prompt" className="sr">
      {c ? 'Continuar la conversación' : 'Escribe tu consulta'}
      </label>
    <textarea
      id="prompt"
      ref={input}
      rows={c ? 2 : 3}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          submit()
        }
      }}
      placeholder={c ? 'Pide un ajuste o continúa la conversación…' : 'Por ejemplo, prepara una clase sobre fracciones para 5° básico…'} />
    <div className="compose-tools">
      <div className="selectors">
        <label className="choice">
          <GraduationCap />
          <span>{course || 'Curso'}</span>
          <ChevronDown />
          <select aria-label="Curso opcional" value={course} onChange={e => setCourse(e.target.value)}>
            <option value="">Curso opcional</option>
            {courses.map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
        <label className="choice">
          <BookOpen />
          <span>{subject || 'Asignatura'}</span>
          <ChevronDown />
          <select aria-label="Asignatura opcional" value={subject} onChange={e => setSubject(e.target.value)}>
            <option value="">Asignatura opcional</option>
            {subjects.map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
        </div>
      {busy ? <button className="secondary" type="button" onClick={stop}><Square />Detener</button> : <button className="primary send" type="submit" disabled={!draft.trim()}>Enviar <ArrowUp /></button>}
      </div>
    </form>
  if (!c) return <>
    <section className="hero">
      <div className="hero-copy">
        <h1>¿Qué necesitas<br />preparar?</h1>
        <p>Un espacio para planificar tus clases, crear material<br className="wide-break" /> y consultar el currículo.</p>
        </div>
      <img src="/cuaderno.webp" alt="" className="hero-art" />
      </section>
    {composer}
    <section className="starters">
      <div className="section-title"><Layers3 /><h2>Puntos de partida</h2></div>
      <p>Elige una tarea para empezar con una idea.</p>
      <div className="task-grid">
        {starters.map(s => {
          const Icon = taskIcons[s.kind];
          return <button key={s.kind} className={'task task-' + s.kind} onClick={() => {
            setKind(s.kind);
            setDraft(s.draft);
            input.current?.focus()
          }}>
            <span className="tile-icon"><Icon /></span>
            <span className="task-text"><strong>{s.title}</strong><small>{s.detail}</small></span>
            <ChevronRight className="task-arrow" />
            </button>
        })}
        </div>
      </section>
    </>
  return <>
    <header className="page-heading">
      <div>
        <h1>{c.title}</h1>
        <p>{[c.course, c.subject].filter(Boolean).join(' · ') || 'Conversación del cuaderno'}</p>
        </div>
      <div className="row-tools">
        <button className="icon" onClick={rename} aria-label="Renombrar conversación">
          <Pencil />
          </button>
        <button className="icon" onClick={remove} aria-label="Eliminar conversación"><Trash2 /></button>
        </div>
      </header>
    <div className="turns">
      {c.turns.map((t, i) => <div key={t.id} ref={i === c.turns.length - 1 ? last : undefined} className="turn">
        <div className="request"><strong>Tu consulta</strong><p>{t.prompt}</p></div>
        {t.result.blocks.length > 0 && <Sheet material={t.result}>
          {t.stage !== 'generating' && <MaterialActions material={t.result} onSave={() => save(t.id, t.result)} saved={saved.includes(t.id)} notify={notify} />}
          </Sheet>}
        {t.stage === 'generating' && <p role="status" className="process">Preparando respuesta…</p>}
        {t.stage === 'error' && <div role="alert" className="notice">La generación simulada se interrumpió. <button onClick={() => retry(t)} disabled={!!busy}>Reintentar</button></div>}
        {t.stage === 'stopped' && <p className="notice">Generación detenida. <button onClick={() => retry(t)} disabled={!!busy}>Volver a generar</button></p>}
        </div>)}
      </div>
    {composer}
    </>
}

