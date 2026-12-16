import { useEffect, useRef, useState } from 'react'
import type { Conversation, CurriculumDoc, Notebook, Turn } from '../model'
import { ApiError, api, context, describeError, stages, type Status } from './api'
import { toMaterial } from './material'

const empty: Notebook = { conversations: [], documents: [], resources: [], theme: 'light' }
type Job = { conversationId?: string; responseId?: string; stopRequested?: boolean }
const phase = { recuperando: 'Buscando pasajes en la biblioteca…', generando: 'Preparando respuesta…', sin_fuentes: 'Sin pasajes de la biblioteca. Preparando respuesta…' }
const warnings: Record<string, string> = {
  biblioteca_sin_fuentes: 'Esta respuesta se generó sin pasajes de la biblioteca.',
  pasajes_fuera_del_presupuesto: 'Se omitieron pasajes por el límite de contexto.'
}

export function useNotebook(notify: (message: string) => void, libraryOpen: boolean) {
  const [data, setData] = useState(empty)
  const [status, setStatus] = useState<Status>()
  const [connectionError, setConnectionError] = useState('')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const job = useRef<Job | undefined>(undefined)
  const loading = useRef(false)
  const documentVersion = useRef(0)
  const uploadLock = useRef(false)
  const saving = useRef(new Set<string>())
  const themeLock = useRef(false)

  async function connect() {
    if (loading.current) return
    loading.current = true
    try {
      setData(await api.notebook())
      setReady(true)
      setConnectionError('')
    } catch (error) {
      setConnectionError(describeError(error))
    } finally { loading.current = false }
  }

  useEffect(() => { void connect() }, [])
  useEffect(() => { document.documentElement.dataset.theme = data.theme }, [data.theme])
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    async function check() {
      const next = await api.status().catch(() => undefined)
      if (!active) return
      setStatus(next)
      timer = setTimeout(check, 8000)
    }
    void check()
    return () => { active = false; clearTimeout(timer) }
  }, [])

  const indexing = data.documents.some(doc => doc.status === 'Pendiente' || doc.status === 'Procesando')
  useEffect(() => {
    if (!ready || (!indexing && !libraryOpen)) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      const version = documentVersion.current
      const documents = await api.documents().catch(() => undefined)
      if (!active) return
      if (documents && version === documentVersion.current) setData(s => ({ ...s, documents }))
      timer = setTimeout(refresh, 1500)
    }
    void refresh()
    return () => { active = false; clearTimeout(timer) }
  }, [ready, libraryOpen, indexing])

  function updateChat(id: string, change: (chat: Conversation) => Conversation, promote = false) {
    setData(s => {
      const chat = s.conversations.find(c => c.id === id)
      if (!chat) return s
      const updated = change(chat)
      return { ...s, conversations: promote
        ? [updated, ...s.conversations.filter(c => c.id !== id)]
        : s.conversations.map(c => c.id === id ? updated : c) }
    })
  }

  async function stop(current: Job) {
    if (current.stopRequested) return
    current.stopRequested = true
    if (current.responseId) await cancel(current)
  }

  async function cancel(current: Job) {
    try { await api.cancel(current.responseId!) }
    catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) {
        current.stopRequested = false
        notify(describeError(error))
      }
    }
  }

  async function run(current: Job, chat: Conversation, turn: Turn, course: string, subject: string, retry: boolean) {
    let id = turn.id
    let seenStart = false
    let content = ''
    const selection = context(course, subject)
    function patch(update: Partial<Turn>) {
      const target = id
      updateChat(chat.id, item => ({
        ...item, turns: item.turns.map(t => t.id === target ? { ...t, ...update } : t)
      }))
    }
    try {
      if (retry && turn.uncertain) {
        const history = await api.history(chat.id)
        const latest = history.at(-1)
        const recovered = history.find(t => t.id === turn.id) ??
          (latest?.prompt === turn.prompt && !chat.turns.some(t => t.id === latest.id) ? latest : undefined)
        if (recovered) {
          turn = recovered
          if (turn.stage === 'complete') {
            patch(turn)
            notify('Respuesta recuperada del historial.')
            return
          }
        }
      }
      if (chat.course !== course || chat.subject !== subject) {
        const updated = await api.editChat(chat.id, selection)
        updateChat(chat.id, c => ({ ...c, ...updated, turns: c.turns }))
      }
      for await (const event of api.generate(chat.id, turn.prompt, selection, retry && turn.persisted ? turn.id : undefined)) {
        if (event.tipo === 'inicio') {
          seenStart = true
          current.responseId = event.id_mensaje
          patch({ id: event.id_mensaje_docente, persisted: true, responseId: event.id_mensaje, result: toMaterial(''), uncertain: false })
          id = event.id_mensaje_docente
          updateChat(chat.id, c => c, true)
          if (current.stopRequested) void cancel(current)
        } else if (event.tipo === 'estado') {
          patch({ detail: phase[event.estado] })
        } else if (event.tipo === 'delta') {
          content += event.contenido
          patch({ result: toMaterial(content) })
        } else {
          const detail = [event.error?.mensaje, event.motivo_finalizacion === 'length' ? 'La respuesta alcanzó el límite de extensión.' : '',
            ...event.advertencias.map(code => warnings[code])].filter(Boolean).join(' ')
          patch({ result: toMaterial(content, event.fuentes), stage: stages[event.estado], detail })
          if (event.estado === 'completado') notify('Respuesta lista.')
        }
      }
    } catch (error) {
      if (!seenStart && retry && turn.persisted) {
        patch({ ...turn, detail: describeError(error) })
      } else {
        patch({ stage: 'error', detail: describeError(error), uncertain: seenStart || !(error instanceof ApiError) })
      }
    }
  }

  async function send(chat: Conversation | undefined, prompt: string, course: string, subject: string,
      open: (id: string) => void, previous?: Turn): Promise<boolean> {
    if (!ready || job.current) return false
    const current: Job = { conversationId: chat?.id }
    job.current = current
    setBusy(true)
    try {
      if (!chat) {
        const summary = Array.from(prompt.replace(/\s+/g, ' '))
        const title = summary.length > 55 ? summary.slice(0, 54).join('') + '…' : summary.join('')
        chat = await api.createChat(title, context(course, subject))
        const created = chat
        setData(s => ({ ...s, conversations: [created, ...s.conversations] }))
      }
      current.conversationId = chat.id
      const turn = previous ?? { id: crypto.randomUUID(), prompt, result: toMaterial(''), stage: 'generating' as const }
      const pending = { ...turn, stage: 'generating' as const, detail: undefined }
      updateChat(chat.id, c => ({ ...c, turns: previous ? c.turns.map(t => t.id === turn.id ? pending : t)
        : [...c.turns.filter(t => t.persisted), pending] }))
      open(chat.id)
      await run(current, chat, turn, course, subject, !!previous)
      return true
    } catch (error) {
      notify(describeError(error))
      return false
    } finally { job.current = undefined; setBusy(false) }
  }

  async function act(operation: () => Promise<void>) {
    try { await operation() } catch (error) { notify(describeError(error)) }
  }

  return {
    data, status, ready, connectionError, connect, busy, uploading, send,
    stop: (id: string) => { if (job.current?.conversationId === id) void stop(job.current) },
    renameChat: (id: string, title: string) => act(async () => {
      const renamed = await api.editChat(id, { titulo: title })
      updateChat(id, c => ({ ...c, title: renamed.title }), true)
    }),
    removeChat: (id: string, onRemoved: () => void) => act(async () => {
      await api.deleteChat(id)
      setData(s => ({ ...s, conversations: s.conversations.filter(c => c.id !== id) }))
      onRemoved()
      notify('Conversación eliminada.')
    }),
    upload: (files: File[]) => act(async () => {
      if (!files.length || uploadLock.current) return
      uploadLock.current = true
      setUploading(true)
      try {
        const { documents, errors } = await api.upload(files)
        documentVersion.current++
        setData(s => ({ ...s, documents: [...documents, ...s.documents.filter(d => !documents.some(x => x.id === d.id))] }))
        const summary = [
          documents.length ? 'PDF enviados para indexación.' : '',
          ...errors.map(e => e.archivo + ': ' + e.mensaje)
        ]
        notify(summary.filter(Boolean).join(' '))
      } finally { uploadLock.current = false; setUploading(false) }
    }),
    removeDoc: (doc: CurriculumDoc) => act(async () => {
      await api.deleteDocument(doc.id)
      documentVersion.current++
      setData(s => ({ ...s, documents: s.documents.filter(d => d.id !== doc.id) }))
      notify('Documento eliminado.')
    }),
    save: (turn: Turn) => act(async () => {
      const id = turn.responseId
      if (!id || saving.current.has(id) || data.resources.some(r => r.responseId === id)) return
      saving.current.add(id)
      try {
        const saved = await api.save(id, Array.from(turn.result.title).slice(0, 200).join(''))
        setData(s => ({ ...s, resources: [saved, ...s.resources] }))
        notify('Material guardado en Mis recursos.')
      } finally { saving.current.delete(id) }
    }),
    renameResource: (id: string, title: string) => act(async () => {
      const renamed = await api.renameResource(id, title)
      setData(s => ({ ...s, resources: s.resources.map(r => r.id === id ? renamed : r) }))
    }),
    removeResource: (id: string, onRemoved: () => void) => act(async () => {
      await api.deleteResource(id)
      setData(s => ({ ...s, resources: s.resources.filter(r => r.id !== id) }))
      onRemoved()
      notify('Recurso eliminado.')
    }),
    changeTheme: (theme: Notebook['theme']) => act(async () => {
      if (themeLock.current) return
      themeLock.current = true
      try {
        await api.theme(theme)
        setData(s => ({ ...s, theme }))
      } finally { themeLock.current = false }
    })
  }
}
