import type { Conversation, CurriculumDoc, Notebook, Resource, Stage, Turn } from '../model'
import { toMaterial, type Source } from './material'

type Context = { curso: string | null; asignatura: string | null }
type Chat = Context & { id_conversacion: string; titulo: string }
type Saved = { id_recurso: string; id_mensaje: string | null; titulo: string; contenido: string; fuentes: Source[] }
type Document = { id_documento: string; nombre_archivo: string; tamano_archivo: number; estado: keyof typeof docStates; mensaje_error: string | null }
type FinalState = 'completado' | 'detenido' | 'error'
type Message = { id_mensaje: string; id_mensaje_origen: string | null; origen: 'docente' | 'llm'; estado: FinalState; contenido: string; fuentes: Source[]; es_intento_actual?: boolean }
type Failure = { codigo: string; mensaje: string }
export type Status = {
  ollama: { disponible: boolean; modelo_activo_instalado?: boolean; base_instalado?: boolean; error?: Failure };
  rag: { habilitado: boolean; embeddings_preparados: boolean; indice_en_memoria: boolean; disponibles: number; error_embeddings?: string; error_indice?: string }
}
export type Event =
  | { tipo: 'inicio'; id_mensaje: string; id_mensaje_docente: string }
  | { tipo: 'estado'; estado: 'recuperando' | 'generando' | 'sin_fuentes' }
  | { tipo: 'delta'; contenido: string }
  | { tipo: 'fin'; estado: FinalState; motivo_finalizacion: string | null; fuentes: Source[]; advertencias: string[]; error: Failure | null }

const docStates = { pendiente: 'Pendiente', procesando: 'Procesando', disponible: 'Disponible', error: 'Error' } as const
export const stages: Record<FinalState, Stage> = { completado: 'complete', detenido: 'stopped', error: 'error' }
const base = () => typeof globalThis.document === 'undefined' ? '/api' :
  globalThis.document.querySelector<HTMLMetaElement>('meta[name="didacta-api"]')?.content || '/api'
export const context = (course: string, subject: string): Context => ({ curso: course || null, asignatura: subject || null })
export const describeError = (error: unknown) => error instanceof Error ? error.message : 'No se pudo completar la operación.'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

async function request(path: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(base() + path, { cache: 'no-store', ...init })
  } catch {
    throw new Error('No se pudo conectar con el servidor local de Didacta.')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const errors = body?.errores as { archivo: string; mensaje: string }[] | undefined
    throw new ApiError(errors?.map(e => `${e.archivo}: ${e.mensaje}`).join(' · ') ||
      body?.error?.mensaje || `El servidor local devolvió HTTP ${response.status}.`, response.status)
  }
  return response
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  return (await request(path, init)).json()
}

function write(method: 'POST' | 'PATCH', data?: object): RequestInit {
  return data ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : { method }
}

function conversation(chat: Chat): Conversation {
  return { id: chat.id_conversacion, title: chat.titulo, course: chat.curso ?? '', subject: chat.asignatura ?? '', turns: [] }
}

function resource(saved: Saved): Resource {
  return { id: saved.id_recurso, responseId: saved.id_mensaje, material: toMaterial(saved.contenido, saved.fuentes, saved.titulo) }
}

function document(doc: Document): CurriculumDoc {
  return { id: doc.id_documento, name: doc.nombre_archivo, size: doc.tamano_archivo, status: docStates[doc.estado], error: doc.mensaje_error }
}

export function toTurns(messages: Message[]): Turn[] {
  const responses = new Map(messages.filter(m => m.es_intento_actual).map(m => [m.id_mensaje_origen, m]))
  return messages.filter(m => m.origen === 'docente').map(m => {
    const reply = responses.get(m.id_mensaje)
    return {
      id: m.id_mensaje,
      persisted: true,
      responseId: reply?.id_mensaje,
      prompt: m.contenido,
      result: toMaterial(reply?.contenido ?? '', reply?.fuentes),
      stage: reply ? stages[reply.estado] : 'stopped'
    }
  })
}

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<Event> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  let finished = false
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) {
        pending += decoder.decode()
        break
      }
      const lines = (pending + decoder.decode(value, { stream: true })).split('\n')
      pending = lines.pop()!
      for (const line of lines) {
        if (!line.trim()) continue
        const event: Event = JSON.parse(line)
        finished = event.tipo === 'fin'
        yield event
        if (finished) return
      }
    }
    if (pending.trim()) {
      const event: Event = JSON.parse(pending)
      finished = event.tipo === 'fin'
      yield event
    }
    if (!finished) throw new Error('La conexión se interrumpió antes de confirmar la respuesta.')
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export const api = {
  status: () => json<Status>('/estado'),
  async notebook(): Promise<Notebook> {
    const [chats, saved, documents, preferences] = await Promise.all([
      json<Chat[]>('/conversaciones'), json<Saved[]>('/recursos'), api.documents(), json<{ tema: string }>('/preferencias')
    ])
    const conversations = await Promise.all(chats.map(async chat => ({
      ...conversation(chat), turns: await api.history(chat.id_conversacion)
    })))
    return { conversations, resources: saved.map(resource), documents, theme: preferences.tema === 'oscuro' ? 'dark' : 'light' }
  },
  async history(id: string) { return toTurns(await json<Message[]>(`/conversaciones/${id}/mensajes`)) },
  async createChat(title: string, selection: Context) {
    return conversation(await json<Chat>('/conversaciones', write('POST', { titulo: title, ...selection })))
  },
  async editChat(id: string, changes: Partial<Context & { titulo: string }>) {
    return conversation(await json<Chat>(`/conversaciones/${id}`, write('PATCH', changes)))
  },
  deleteChat: (id: string) => request(`/conversaciones/${id}`, { method: 'DELETE' }),
  async *generate(id: string, prompt: string, selection: Context, retryId?: string) {
    const data = { id_conversacion: id, ...selection }
    const response = await request(retryId ? `/mensajes/${retryId}/reintentar` : '/mensajes',
      write('POST', retryId ? data : { ...data, mensaje: prompt }))
    if (!response.body) throw new Error('El servidor no entregó un flujo de respuesta.')
    yield* readEvents(response.body)
  },
  cancel: (id: string) => request(`/mensajes/${id}/cancelar`, write('POST')),
  async documents() { return (await json<Document[]>('/documentos')).map(document) },
  async upload(files: File[]) {
    const body = new FormData()
    for (const file of files) body.append('archivos', file)
    const result = await json<{ documentos: Document[]; errores: { archivo: string; mensaje: string }[] }>('/documentos', { method: 'POST', body })
    return { documents: result.documentos.map(document), errors: result.errores }
  },
  deleteDocument: (id: string) => request(`/documentos/${id}`, { method: 'DELETE' }),
  async save(id: string, title: string) { return resource(await json<Saved>('/recursos', write('POST', { id_mensaje: id, titulo: title }))) },
  async renameResource(id: string, title: string) { return resource(await json<Saved>(`/recursos/${id}`, write('PATCH', { titulo: title }))) },
  deleteResource: (id: string) => request(`/recursos/${id}`, { method: 'DELETE' }),
  theme: (theme: Notebook['theme']) => json('/preferencias', write('PATCH', { tema: theme === 'dark' ? 'oscuro' : 'claro' }))
}
