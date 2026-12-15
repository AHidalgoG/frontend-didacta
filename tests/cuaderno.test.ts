import assert from 'node:assert/strict'
import test from 'node:test'
import { composeDemo, detectKind, generate, initialNotebook, processDocument } from '../src/services/demo'
import { loadNotebook, saveNotebook } from '../src/services/storage'
import { download, plainText } from '../src/services/export'

test('una planificación distribuye la duración pedida entre los tres momentos', () => {
  const [example] = initialNotebook().conversations
  const result = composeDemo(example, 'Redúcela a 15 minutos')
  const sequence = result.blocks.find(block => block.type === 'table')
  assert.ok(sequence?.type === 'table')
  assert.equal(sequence.rows.reduce((sum, row) => sum + parseInt(row[1]), 0), 15)
  assert.match(result.title, /fracciones equivalentes/)
})

test('una consulta curricular identifica el documento y el fragmento ficticios', () => {
  const example = initialNotebook().conversations[0]
  const prompt = 'Consulta el currículo sobre fracciones'
  assert.equal(detectKind(prompt, 'plan'), 'curriculum')
  const source = composeDemo(example, prompt).blocks.find(block => block.type === 'source')
  assert.ok(source?.type === 'source')
  assert.match(source.fragment, /Página 4/)
  assert.match(source.fragment, /ficticio/)
})

test('se puede detener una respuesta conservando el fragmento recibido', async () => {
  const example = initialNotebook().conversations[0]
  const job = new AbortController()
  const stream = generate(example, 'Prepara una actividad', job.signal)
  const first = await stream.next()
  assert.equal(first.done, false)
  assert.equal(first.value.blocks.length, 1)
  job.abort()
  await assert.rejects(stream.next(), { name: 'AbortError' })
  assert.equal(first.value.blocks.length, 1)
})

test('reintentar una generación interrumpida completa la misma solicitud', async () => {
  const example = initialNotebook().conversations[0]
  const signal = new AbortController().signal
  const prompt = 'Simular error'
  await assert.rejects(generate(example, prompt, signal).next(), /simulado/)
  const progress: number[] = []
  for await (const result of generate(example, prompt, signal, true)) progress.push(result.blocks.length)
  assert.deepEqual(progress, composeDemo(example, prompt).blocks.map((_, i) => i + 1))
})

test('un PDF válido y otro vacío terminan con estados distintos', async () => {
  async function states(size: number) {
    const result = []
    for await (const state of processDocument({id:'pdf', name:'Muestra.pdf', status:'Pendiente', sample:false, size})) result.push(state)
    return result
  }
  assert.deepEqual(await Promise.all([states(10), states(0)]), [
    ['Procesando', 'Disponible'], ['Procesando', 'Error']
  ])
})

test('recargar restaura los datos y marca como detenida una generación pendiente', () => {
  const storage = new Map<string,string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value)
  }})
  try {
    const data = initialNotebook()
    data.theme = 'dark'
    const turn = data.conversations[0].turns[0]
    turn.stage = 'generating'
    data.resources.push({ id:'ficha', turnId:turn.id, material:structuredClone(turn.result) })
    saveNotebook(data)
    const recovered = loadNotebook()
    assert.equal(recovered.warning, '')
    assert.equal(recovered.data.theme, 'dark')
    assert.equal(recovered.data.conversations[0].turns[0].stage, 'stopped')
    assert.deepEqual(recovered.data.resources, data.resources)
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('la copia y el HTML autónomo conservan las tablas y la indicación de demostración', async () => {
  const material = initialNotebook().conversations[0].turns[0].result
  material.title = 'Fracciones <equivalentes>'
  const anchor = { href:'', download:'', click() {} }
  Object.defineProperty(globalThis, 'document', { configurable:true, value:{ createElement: () => anchor } })
  try {
    download(material)
    const html = await (await fetch(anchor.href)).text()
    assert.match(anchor.download, /\.html$/)
    assert.match(html, /Fracciones &lt;equivalentes&gt;/)
    assert.match(html, /<table>/)
    assert.match(html, /Material de demostración/)
    assert.doesNotMatch(html, /(?:src|href)=["']https?:/)
    assert.match(plainText(material), /Momento \| Tiempo \| Tarea/)
  } finally {
    URL.revokeObjectURL(anchor.href)
    Reflect.deleteProperty(globalThis, 'document')
  }
})

