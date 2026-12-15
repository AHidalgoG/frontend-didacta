import { useEffect, useRef, useState } from 'react'
import { BookOpen, BookOpenText, Bookmark, ChevronRight, CircleHelp, History, LibraryBig, Menu, MessageSquare, Monitor, Plus, Settings as Gear, SquarePen, X } from 'lucide-react'
import { uid, type Conversation, type CurriculumDoc, type Kind, type Material, type Turn } from './model'
import { detectKind, generate, processDocument } from './services/demo'
import { loadNotebook, saveNotebook } from './services/storage'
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
  const [initial] = useState(loadNotebook)
  const [data, setData] = useState(initial.data)
  const [[page, id], setRoute] = useState(currentRoute)
  const [draftKey, setDraftKey] = useState(0)
  const [action, setAction] = useState<Action | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [notice, setNotice] = useState(initial.warning)
  const [storageError, setStorageError] = useState(false)
  const [about, setAbout] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout> | null>(null)
  const jobs = useRef(new Map<string, AbortController>())
  const docJobs = useRef(new Set<string>())
  const c = page === 'conversacion' ? data.conversations.find(x => x.id === id) : undefined
  const section = page === 'biblioteca' || page === 'recursos' || page === 'configuracion' ? page : 'inicio'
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
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    try {
      saveNotebook(data);
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [data])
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
  function updateConversation(id: string, fn: (c: Conversation) => Conversation) {
    setData(s => ({ ...s, conversations: s.conversations.map(c => c.id === id ? fn(c) : c) }))
  }
  function updateTurn(cid: string, tid: string, patch: Partial<Turn>) {
    updateConversation(cid, c => ({ ...c, turns: c.turns.map(t => t.id === tid ? { ...t, ...patch } : t) }))
  }
  async function stream(context: Conversation, turn: Turn, retry = false) {
    const job = new AbortController()
    jobs.current.set(context.id, job)
    try {
      for await (const result of generate(context, turn.prompt, job.signal, retry)) updateTurn(context.id, turn.id, { result })
      updateTurn(context.id, turn.id, { stage: 'complete' });
      notify('Respuesta lista.')
    } catch { updateTurn(context.id, turn.id, { stage: job.signal.aborted ? 'stopped' : 'error' }) }
    finally { jobs.current.delete(context.id) }
  }
  function send(prompt: string, course: string, subject: string, kind: Kind) {
    if (c && jobs.current.has(c.id)) return
    const context: Conversation = {
      ...(c || { id: uid(), title: prompt.length > 55 ? prompt.slice(0, 54) + '…' : prompt, turns: [] }),
      course,
      subject,
      kind: detectKind(prompt, kind)
      }
    const turn: Turn = { id: uid(), prompt, result: { title: '', blocks: [] }, stage: 'generating' }
    const next = { ...context, turns: [...context.turns, turn] }
    setData(s => ({ ...s, conversations: [next, ...s.conversations.filter(x => x.id !== next.id)] }))
    go('conversacion', next.id);
    void stream(context, turn)
  }
  function retry(t: Turn) {
    if (!c || jobs.current.has(c.id)) return
    const i = c.turns.findIndex(item => item.id === t.id)
    const replacement: Turn = { id: uid(), prompt: t.prompt, stage: 'generating', result: { title: '', blocks: [] } }
    updateTurn(c.id, t.id, replacement)
    void stream({ ...c, turns: c.turns.slice(0, i) }, replacement, true)
  }
  function save(tid: string, material: Material) {
    const resource = { id: uid(), turnId: tid, material: structuredClone(material) }
    setData(s => s.resources.some(r => r.turnId === tid) ? s : { ...s, resources: [resource, ...s.resources] });
    notify('Material guardado en Mis recursos.')
  }
  useEffect(() => {
    for (const d of data.documents) {
      if (!['Procesando', 'Pendiente'].includes(d.status) || docJobs.current.has(d.id)) continue
      docJobs.current.add(d.id)
      void (async () => {
        try { for await (const status of processDocument(d)) setData(s => ({ ...s, documents: s.documents.map(x => x.id === d.id ? { ...x, status } : x) })) } finally { docJobs.current.delete(d.id) }
      })()
    }
  }, [data.documents])
  function addDocs(files: File[]) {
    const docs: CurriculumDoc[] = files.filter(f => /\.pdf$/i.test(f.name)).map(f => ({ id: uid(), name: f.name, size: f.size, status: 'Pendiente', sample: false }))
    setData(s => ({ ...s, documents: [...docs, ...s.documents] }))
    notify(docs.length === files.length ? 'Incorporación simulada iniciada.' : 'Solo se admiten archivos con extensión PDF.')
  }
  function removeDoc(doc: CurriculumDoc) {
    setAction({
      type: 'delete',
      name: doc.name,
      run: () => {
        setData(s => ({ ...s, documents: s.documents.filter(x => x.id !== doc.id) }));
        notify('Documento eliminado.')
      }
      })
  }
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
          {x.id.startsWith('ejemplo-') && <small>Ejemplo</small>}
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
        <span><strong>Cuaderno local</strong><small>Versión de demostración</small></span>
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
        <div className="local-badge"><i />Modo local</div>
        </header>
      <main id="contenido" ref={routeFocus} tabIndex={-1} className="content">
        {storageError && <div role="alert" className="notice">El navegador no pudo guardar los cambios. Descarga los materiales que quieras conservar.</div>}
        {section === 'inicio' && <Workspace
          key={c?.id || 'inicio' + draftKey}
          conversation={c}
          send={send}
          stop={() => c && jobs.current.get(c.id)?.abort()}
          retry={retry}
          save={save}
          saved={data.resources.map(r => r.turnId)}
          notify={notify}
          rename={() => c && setAction({ type: 'rename', name: c.title, run: title => updateConversation(c.id, x => ({ ...x, title })) })}
          remove={() => c && setAction({
            type: 'delete',
            name: c.title,
            run: () => {
              jobs.current.get(c.id)?.abort();
              setData(s => ({ ...s, conversations: s.conversations.filter(x => x.id !== c.id) }));
              go('inicio');
              notify('Conversación eliminada.')
            }
            })} />}
        {section === 'biblioteca' && <Library docs={data.documents} add={addDocs} remove={removeDoc} />}
        {section === 'recursos' && <Resources
          items={data.resources}
          selected={data.resources.find(r => r.id === id)}
          open={id => go('recursos', id)}
          ask={setAction}
          notify={notify}
          rename={(id, title) => setData(s => ({ ...s, resources: s.resources.map(r => r.id === id ? { ...r, material: { ...r.material, title } } : r) }))}
          remove={rid => {
            setData(s => ({ ...s, resources: s.resources.filter(r => r.id !== rid) }));
            go('recursos');
            notify('Recurso eliminado.')
          }} />}
        {section === 'configuracion' && <Settings theme={data.theme} change={theme => setData(s => ({ ...s, theme }))} />}
        </main>
      <footer className="app-footer"><BookOpenText />Las respuestas y las fuentes curriculares son simuladas.</footer>
      </div>
    {action && <ActionDialog action={action} close={() => setAction(null)} />}
    {about && <Modal title="Cuaderno local" close={() => setAbout(false)}>
      <p>Estás usando una demostración en este equipo. Las respuestas y referencias son simuladas. Tus materiales guardados permanecen en este navegador.</p>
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

