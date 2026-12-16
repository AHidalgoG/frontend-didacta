import assert from 'node:assert/strict'
import test from 'node:test'
import { readEvents, toTurns } from '../src/services/api'
import { plainText, printableHtml } from '../src/services/export'
import { toMaterial } from '../src/services/material'

test('lee NDJSON fragmentado incluso dentro de un carácter UTF-8', async () => {
  const text = '{"tipo":"delta","contenido":"fracción"}\n\n{"tipo":"fin","estado":"completado"}'
  const bytes = new TextEncoder().encode(text)
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte))
      controller.close()
    }
  })
  const events = []
  for await (const event of readEvents(stream)) events.push(event)
  assert.deepEqual(events, [{ tipo: 'delta', contenido: 'fracción' }, { tipo: 'fin', estado: 'completado' }])
})

test('un flujo sin fin explícito entrega el texto recibido y comunica la interrupción', async () => {
  const stream = new Blob(['{"tipo":"delta","contenido":"Texto parcial"}\n']).stream()
  const events = readEvents(stream)
  assert.deepEqual((await events.next()).value, { tipo: 'delta', contenido: 'Texto parcial' })
  await assert.rejects(events.next(), /interrumpió/)
})

test('el historial toma el intento actual y conserva las solicitudes sin respuesta', () => {
  const common = { estado: 'completado' as const, fuentes: [] }
  const turns = toTurns([
    { ...common, id_mensaje: 'uno', id_mensaje_origen: null, origen: 'docente', contenido: 'Crea una guía' },
    { ...common, id_mensaje: 'anterior', id_mensaje_origen: 'uno', origen: 'llm', contenido: 'Texto viejo', es_intento_actual: false },
    { ...common, id_mensaje: 'actual', id_mensaje_origen: 'uno', origen: 'llm', contenido: 'Texto nuevo', es_intento_actual: true },
    { ...common, id_mensaje: 'dos', id_mensaje_origen: null, origen: 'docente', contenido: 'Acórtala' }
  ])
  assert.equal(turns[0].responseId, 'actual')
  assert.match(plainText(turns[0].result), /Texto nuevo/)
  assert.equal(turns[1].stage, 'stopped')
  assert.equal(turns[1].persisted, true)
})

test('Markdown de Ollama y fuentes estructuradas se exportan como HTML local y seguro', () => {
  const material = toMaterial([
    '# Fracciones <equivalentes>', '## Actividad', '1. **Doblar** el papel', '2. Pintar',
    '', '| Momento | Tiempo |', '| --- | --- |', '| Inicio | 5 min |', '',
    '<img src="https://ejemplo.cl/pixel">', '', '```js', '2 < 3', '```'
  ].join('\n'), [{ nombre_archivo: 'Fracciones.pdf', pagina: 2, fragmento: 1, texto: 'Partes iguales.' }], 'Guía revisada')
  const html = printableHtml(material)
  assert.match(html, /<h1>Guía revisada<\/h1>/)
  assert.match(html, /Fracciones &lt;equivalentes&gt;/)
  assert.match(html, /<ol><li><strong>Doblar<\/strong>/)
  assert.match(html, /<table>/)
  assert.match(html, /<pre><code>2 &lt; 3/)
  assert.match(html, /Fracciones\.pdf.*Página 2.*Partes iguales/)
  assert.doesNotMatch(html, /<img|<script|<(?:a|link)\s/)
  assert.match(plainText(material), /Momento \| Tiempo/)
})