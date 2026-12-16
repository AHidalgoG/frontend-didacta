import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { api, context } from '../src/services/api'
import { plainText, printableHtml } from '../src/services/export'

test('cliente web, HTTP, SQLite, PDF, E5, FAISS y Ollama reales en loopback', {
  skip: !process.env.DIDACTA_URL_PRUEBA || !process.env.DIDACTA_PDF_PRUEBA, timeout: 480000
}, async () => {
  const origin = new URL(process.env.DIDACTA_URL_PRUEBA!).origin
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/)
  const originalFetch = globalThis.fetch
  globalThis.fetch = (input, options) => {
    const url = new URL(String(input), origin)
    assert.equal(url.origin, origin, 'La prueba solo permite HTTP al backend local')
    return originalFetch(url, options)
  }
  Object.defineProperty(globalThis, 'location', { value: new URL(origin), configurable: true })
  const selection = context('4° básico', 'Matemática')
  let docId = '', chatId = '', savedId = ''
  let originalTheme: 'light' | 'dark' | undefined
  try {
    const health = await api.status()
    assert.equal(health.ollama.modelo_activo_instalado, true)
    assert.equal(health.rag.embeddings_preparados, true)
    const shell = await (await fetch('/')).text()
    assert.match(shell, /\/assets\/app\.js/)
    for (const asset of ['/assets/app.js', '/assets/app.css', '/marca.svg', '/cuaderno.webp', '/fonts/source-sans.woff2', '/fonts/source-serif.woff2']) {
      const response = await fetch(asset)
      assert.equal(response.status, 200, asset)
      assert.ok((await response.arrayBuffer()).byteLength > 0, asset)
    }
    originalTheme = (await api.notebook()).theme
    const changedTheme = originalTheme === 'dark' ? 'light' : 'dark'
    await api.theme(changedTheme)

    const bytes = await readFile(process.env.DIDACTA_PDF_PRUEBA!)
    const pdf = new File([bytes], 'Fracciones-integracion.pdf', { type: 'application/pdf' })
    const uploaded = await api.upload([pdf, new File([], 'vacio.pdf', { type: 'application/pdf' })])
    assert.equal(uploaded.documents.length, 1)
    assert.equal(uploaded.errors.length, 1)
    docId = uploaded.documents[0].id
    const deadline = Date.now() + 120000
    while (true) {
      const doc = (await api.documents()).find(item => item.id === docId)
      assert.ok(doc)
      if (doc.status === 'Disponible') break
      assert.notEqual(doc.status, 'Error', doc.error ?? undefined)
      assert.ok(Date.now() < deadline, 'El PDF no llegó a estar disponible')
      await delay(350)
    }

    chatId = (await api.createChat('Fracciones', selection)).id
    await api.editChat(chatId, { titulo: 'Consulta curricular real' })
    let docente = '', response = ''
    let cancelled = false
    let final = ''
    const prompt = 'Según el documento local sobre fracciones equivalentes, escribe un título y tres frases breves.'
    for await (const event of api.generate(chatId, prompt, selection)) {
      if (event.tipo === 'inicio') {
        docente = event.id_mensaje_docente
        response = event.id_mensaje
      } else if (event.tipo === 'delta' && !cancelled) {
        await api.cancel(response)
        cancelled = true
      } else if (event.tipo === 'fin') final = event.estado
    }
    assert.ok(cancelled)
    assert.equal(final, 'detenido')
    assert.equal((await api.history(chatId))[0].stage, 'stopped')

    let deltas = 0, sources = 0
    for await (const event of api.generate(chatId, prompt, selection, docente)) {
      if (event.tipo === 'delta') deltas++
      if (event.tipo === 'fin') {
        final = event.estado
        sources = event.fuentes.filter(source => source.nombre_archivo === pdf.name).length
      }
    }
    assert.equal(final, 'completado')
    assert.ok(deltas > 1 && sources > 0, { deltas, sources })
    const refreshed = await api.notebook()
    assert.equal(refreshed.theme, changedTheme)
    const chat = refreshed.conversations.find(item => item.id === chatId)!
    assert.equal(chat.title, 'Consulta curricular real')
    assert.equal(chat.turns.length, 1)
    const turn = chat.turns[0]
    assert.equal(turn.id, docente)
    assert.notEqual(turn.responseId, response)
    assert.equal(turn.stage, 'complete')
    const saved = await api.save(turn.responseId!, 'Material real')
    savedId = saved.id
    await api.renameResource(savedId, 'Material curricular revisado')
    await api.deleteChat(chatId)
    chatId = ''
    await api.deleteDocument(docId)
    docId = ''
    const material = (await api.notebook()).resources.find(item => item.id === savedId)!.material
    assert.equal(material.title, 'Material curricular revisado')
    assert.match(plainText(material), /Fracciones-integracion\.pdf/)
    assert.match(printableHtml(material), /Página \d+.*Fragmento \d+/)
    console.log(`Integración real: ${deltas} deltas, ${sources} pasajes del PDF, cancelación, reintento y persistencia.`)
  } finally {
    try {
      if (savedId) await api.deleteResource(savedId)
      if (chatId) await api.deleteChat(chatId)
      if (docId) await api.deleteDocument(docId)
      if (originalTheme) await api.theme(originalTheme)
    } finally {
      globalThis.fetch = originalFetch
      Reflect.deleteProperty(globalThis, 'location')
    }
  }
})