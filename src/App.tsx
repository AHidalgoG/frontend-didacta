import { useEffect, useRef, useState } from 'react'
import { BookOpen, BookOpenText, Bookmark, ChevronRight, CircleHelp, History, LibraryBig, Menu, MessageSquare, Monitor, Plus, Settings as Gear, SquarePen, X } from 'lucide-react'
import type { CurriculumDoc } from './model'
import { useNotebook } from './services/notebook'

import { Workspace } from './components/Workspace'
import { Library, Resources, Settings } from './components/Collections'
import { ActionDialog, Modal, type Action } from './components/Shared'

const navItems = [
{ id: 'inicio', text: 'Espacio de trabajo', icon: SquarePen },
{ id: 'biblioteca', text: 'Biblioteca curricular', icon: LibraryBig },
{ id: 'recursos', text: 'Mis recursos', icon: Bookmark }
]
function currentRoute() { return location.hash.slice(1).split('/') }
function navigate(page: string, id?: string) { location.hash = id ? page + '/' + id : page }
export default function App() {
  const [[page, id], setRoute] = useState(currentRoute)
  const [draftKey, setDraftKey] = useState(0)
  const [action, setAction] = useState<Action | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [notice, setNotice] = useState('')
  const [about, setAbout] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout> | null>(null)
  const section = page === 'biblioteca' || page === 'recursos' || page === 'configuracion' ? page : 'inicio'
  const notebook = useNotebook(notify, section === 'biblioteca')
  const { data, busy, ready } = notebook
  const c = page === 'conversacion' ? data.conversations.find(x => x.id === id) : undefined
  const title = navItems.find(n => n.id === section)?.text || 'Configuración'
  const routeFocus = useRef<HTMLElement>(null)
  useEffect(() => {
    const change = () => {
      setRoute(currentRoute());
      setDrawer(false);
      setAction(null);
      setAbout(false);
      routeFocus.current?.focus();
      window.scrollTo(0, 0)
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change)
  }, [])
  function notify(s: string) {
    setNotice(s);
    if (timers.current) clearTimeout(timers.current);
    timers.current = setTimeout(() => setNotice(''), 4300)
  }
  function go(p: string, id?: string) {
    setDrawer(false);
    navigate(p, id)
  }
  function newChat() {
    setDraftKey(k => k + 1);
    go('inicio');
    requestAnimationFrame(() => document.getElementById('prompt')?.focus())
  }
  function removeDoc(doc: CurriculumDoc) {
    setAction({ type: 'delete', name: doc.name, run: () => notebook.removeDoc(doc) })
  }
  function openChat(id: string) { go('conversacion', id) }
  const sidebar = <>
    <div className="brand">
      <img src="/marca.svg" alt="" />
      <div><strong>Didacta</strong><span>Tu asistente de preparación docente.</span></div>
      </div>
    <button className="new-chat" onClick={newChat}><Plus />Nueva conversación</button>
    <nav aria-label="Principal">
      {navItems.map(n => <a key={n.id} href={'#' + n.id} onClick={() => setDrawer(false)} aria-current={section === n.id ? 'page' : undefined}>
        <n.icon />
        {n.text}
        </a>)}
      </nav>
    <section className="history">
      <h2><History />Conversaciones</h2>
      <div className="history-list">
        {data.conversations.map(x => <a key={x.id} href={'#conversacion/' + x.id} onClick={() => setDrawer(false)} aria-current={c?.id === x.id ? 'page' : undefined}>
          <MessageSquare />
          <span>{x.title}</span>
          </a>)}
        {!data.conversations.length && <p>Las consultas que envíes aparecerán aquí.</p>}
        </div>
      </section>
    <div className="side-bottom">
      <nav aria-label="Preferencias">
        <a href="#configuracion" onClick={() => setDrawer(false)} aria-current={section === 'configuracion' ? 'page' : undefined}><Gear />Configuración</a>
        </nav>
      <button className="local-info" onClick={() => {
        setDrawer(false);
        setAbout(true)
      }}>
        <span className="device"><Monitor /></span>
        <span><strong>Cuaderno local</strong><small>Datos en este equipo</small></span>
        <CircleHelp />
        </button>
      </div>
    </>
  return <div className="shell">
    <a className="skip" href="#contenido" onClick={e => {
      e.preventDefault();
      routeFocus.current?.focus()
    }}>Saltar al contenido</a>
    <aside className="sidebar">{sidebar}</aside>
    {drawer && <Modal title="Navegación" close={() => setDrawer(false)}>
      <div className="drawer">{sidebar}</div>
      </Modal>}
    <div className="main-area">
      <header className="topbar">
        <button className="icon mobile-menu" aria-label="Abrir navegación" onClick={() => setDrawer(true)}>
          <Menu />
          </button>
        <div className="breadcrumb">
          <BookOpen />
          <span>Mi cuaderno</span>
          <ChevronRight />
          <strong>{title}</strong>
          </div>
        <div className="local-badge"><i />{ready ? "Modo local" : "Servidor local"}</div>
        </header>
      <main id="contenido" ref={routeFocus} tabIndex={-1} className="content">
        {!ready && (notebook.connectionError
          ? <div role="alert" className="notice">{notebook.connectionError} <button onClick={() => void notebook.connect()}>Volver a conectar</button></div>
          : <p role="status" className="process">Abriendo el cuaderno local…</p>)}
        {ready && <>
        {page === 'conversacion' && !c && <p className="notice">No se encontró la conversación.</p>}
        {section === 'inicio' && <Workspace
          key={c?.id || 'inicio' + draftKey}
          conversation={c}
          busyElsewhere={busy && !c?.turns.some(t => t.stage === 'generating')}
          send={(prompt, course, subject) => notebook.send(c, prompt, course, subject, openChat)}
          stop={() => c && notebook.stop(c.id)}
          retry={(turn, course, subject) => c && void notebook.send(c, turn.prompt, course, subject, openChat, turn)}
          save={turn => void notebook.save(turn)}
          saved={data.resources.map(r => r.responseId)}
          notify={notify}
          rename={() => c && setAction({ type: 'rename', name: c.title, run: title => notebook.renameChat(c.id, title) })}
          remove={() => c && setAction({ type: 'delete', name: c.title, run: () => notebook.removeChat(c.id, () => go('inicio')) })} />}
        {section === 'biblioteca' && <Library docs={data.documents} add={notebook.upload} remove={removeDoc} uploading={notebook.uploading} />}
        {section === 'recursos' && <Resources
          items={data.resources}
          selected={data.resources.find(r => r.id === id)}
          open={id => go('recursos', id)}
          ask={setAction}
          notify={notify}
          rename={notebook.renameResource}
          remove={rid => notebook.removeResource(rid, () => go('recursos'))} />}
        {section === 'configuracion' && <Settings theme={data.theme} change={notebook.changeTheme} status={notebook.status} />}
        </>}
        </main>
      <footer className="app-footer"><BookOpenText />Revisa las respuestas y sus fuentes antes de usarlas en clases.</footer>
      </div>
    {action && <ActionDialog action={action} close={() => setAction(null)} />}
    {about && <Modal title="Cuaderno local" close={() => setAbout(false)}>
      <p>Didacta genera respuestas y consulta tus PDF en este equipo. Las conversaciones, preferencias y materiales guardados se conservan en el servidor local.</p>
      <button className="primary" onClick={() => {
        setAbout(false);
        go('configuracion')
      }}>Ver configuración</button>
      </Modal>}
    <div className={'toast' + (notice ? ' visible' : '')} role="status">
      {notice}
      {notice && <button aria-label="Cerrar aviso" onClick={() => setNotice('')}><X /></button>}
      </div>
    </div>
}

