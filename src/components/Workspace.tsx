import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BookMarked, BookOpen, CalendarDays, ChevronDown, ChevronRight, ClipboardCheck, GraduationCap, Layers3, NotebookPen, Pencil, Square, Trash2 } from 'lucide-react'
import { courses, starters, subjects } from '../options'
import type { Conversation, Turn } from '../model'
import { MaterialActions, Sheet } from './Shared'

export const taskIcons = { plan: CalendarDays, guide: NotebookPen, exam: ClipboardCheck, curriculum: BookMarked }
type Props = {
  conversation?: Conversation; busyElsewhere: boolean; send: (prompt: string, course: string, subject: string) => Promise<boolean>;
  stop: () => void; retry: (t: Turn, course: string, subject: string) => void;
  save: (turn: Turn) => void; saved: (string | null)[]; notify: (s: string) => void; rename: () => void; remove: () => void
  }
export function Workspace({ conversation: c, send, stop, retry, save, saved, notify, rename, remove, busyElsewhere }: Props) {
  const [draft, setDraft] = useState('')
  const [course, setCourse] = useState(c?.course || '')
  const [subject, setSubject] = useState(c?.subject || '')
  const input = useRef<HTMLTextAreaElement>(null)
  const last = useRef<HTMLDivElement>(null)
  const busy = c?.turns.some(t => t.stage === 'generating')
  useEffect(() => { if (c?.turns.length) last.current?.scrollIntoView({ block: 'start' }) }, [c?.turns.length])
  async function submit() {
    if (!busy && !busyElsewhere && draft.trim()) {
      const submitted = draft
      setDraft('')
      if (!(await send(submitted.trim(), course, subject))) setDraft(current => current || submitted)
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
      maxLength={32768}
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
            {course && !courses.includes(course) && <option>{course}</option>}
            {courses.map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
        <label className="choice">
          <BookOpen />
          <span>{subject || 'Asignatura'}</span>
          <ChevronDown />
          <select aria-label="Asignatura opcional" value={subject} onChange={e => setSubject(e.target.value)}>
            <option value="">Asignatura opcional</option>
            {subject && !subjects.includes(subject) && <option>{subject}</option>}
            {subjects.map(v => <option key={v}>{v}</option>)}
            </select>
          </label>
        </div>
      {busy ? <button className="secondary" type="button" onClick={stop}><Square />Detener</button> : <button className="primary send" type="submit" disabled={busyElsewhere || !draft.trim()}>Enviar <ArrowUp /></button>}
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
        <button className="icon" onClick={remove} disabled={!!busy} aria-label="Eliminar conversación"><Trash2 /></button>
        </div>
      </header>
    <div className="turns">
      {c.turns.map((t, i) => <div key={t.id} ref={i === c.turns.length - 1 ? last : undefined} className="turn">
        <div className="request"><strong>Tu consulta</strong><p>{t.prompt}</p></div>
        {(t.result.blocks.length > 0 || t.result.title !== 'Respuesta de Didacta') && <Sheet material={t.result}>
          {t.stage !== 'generating' && <MaterialActions material={t.result} onSave={t.responseId && !t.uncertain ? () => save(t) : undefined} saved={saved.includes(t.responseId ?? '')} notify={notify} />}
          </Sheet>}
        {t.stage === 'generating' && <p role="status" className="process">{t.detail || 'Preparando respuesta…'}</p>}
        {t.stage === 'complete' && t.detail && <p className="notice">{t.detail}</p>}
        {(t.stage === 'error' || t.stage === 'stopped') && <p role={t.stage === 'error' ? 'alert' : 'status'} className="notice">
          {t.detail || (t.stage === 'error' ? 'No se pudo completar la respuesta.' : 'Generación detenida.')}{' '}
          {i === c.turns.length - 1 && <button onClick={() => retry(t, course, subject)} disabled={!!busy || busyElsewhere}>Reintentar</button>}
        </p>}
        </div>)}
      </div>
    {composer}
    </>
}

