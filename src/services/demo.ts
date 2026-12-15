import { type Block, type Conversation, type CurriculumDoc, type Kind, type Material, type Notebook } from '../model'

export const starters: { kind: Kind; title: string; detail: string; draft: string }[] = [
{
  kind: 'plan',
  title: 'Planificar una clase',
  detail: 'Organiza objetivos, tiempos y momentos.',
  draft: 'Ayúdame a planificar una clase sobre '
  },
  {
    kind: 'guide',
    title: 'Crear una guía o actividad',
    detail: 'Prepara ejercicios para trabajar en aula.',
    draft: 'Crea una guía de actividades sobre '
    },
    {
      kind: 'exam',
      title: 'Diseñar una evaluación',
      detail: 'Define preguntas y criterios de logro.',
      draft: 'Diseña una evaluación sobre '
      },
      {
        kind: 'curriculum',
        title: 'Consultar el currículo',
        detail: 'Explora objetivos y referencias curriculares.',
          draft: 'Quiero consultar el currículo sobre '
          },
      ]
export const courses = [...Array.from({ length: 8 }, (_, i) => (i + 1) + '° básico'), ...['I', 'II', 'III', 'IV'].map(n => n + ' medio')]
export const subjects = [
  'Artes Visuales',
  'Ciencias Naturales',
  'Educación Física y Salud',
  'Historia, Geografía y Ciencias Sociales',
  'Inglés',
  'Lenguaje y Comunicación',
  'Lengua y Literatura',
  'Matemática',
  'Música',
  'Orientación',
  'Tecnología'
  ]

export function detectKind(prompt: string, fallback: Kind): Kind {
  if (/curr[ií]cul|objetivo de aprendizaje|bases curriculares/i.test(prompt)) return 'curriculum'
  if (/evalua|r[uú]brica|prueba/i.test(prompt)) return 'exam'
  if (/gu[ií]a|actividad|ejercicios/i.test(prompt)) return 'guide'
  if (/planifi|plan de clase|clase sobre/i.test(prompt)) return 'plan'
  return fallback
}

function topicOf(prompt: string, subject: string) {
  const topic = prompt.match(/(?:sobre|acerca de|tema de|enseñar)\s+(.+)/i)?.[1]
  return (topic || prompt.replace(/^(?:necesito|prepara|explica|quiero)\s+/i, '') || subject || 'el tema de la clase')
    .split(/\s+(?:para\s+(?:mi curso|\d|[IV]+ medio)|en\s+\d+\s*min)|[.!?\n]/i)[0].trim().slice(0, 100) || subject || 'la clase'
}

export function composeDemo(conversation: Conversation, prompt: string): Material {
  const first = conversation.turns[0]?.prompt || prompt
  const subject = conversation.subject
  const topic = topicOf(/sobre |acerca de /i.test(prompt) ? prompt : first, subject)
  const kind = detectKind(prompt, conversation.kind)
  const duration = Math.max(3, Math.min(240, Number(prompt.match(/(\d+)\s*min/i)?.[1] || first.match(/(\d+)\s*min/i)?.[1] || 45)))
  const start = Math.max(1, Math.round(duration * .2))
  const end = Math.max(1, Math.round(duration * .15))
  const context = [conversation.course, subject].filter(Boolean).join(', ')
  const math = /fracci[oó]n/i.test(topic)
  const reading = /lectura|cuento|texto|lectora/i.test(topic)
  const activity = math ? 'Doblen dos tiras del mismo largo en mitades y cuartos. Comparen una mitad con dos cuartos y expliquen qué observan.' : reading ? 'Lean un párrafo en parejas. Subrayen dos pistas del texto que respalden su interpretación y compárenlas con otra pareja.' : 'En parejas, construyan un ejemplo de ' + topic + ' y un contraejemplo. Expliquen qué criterio permite distinguirlos.'
  const question = math ? '¿Cómo demostrarías con un dibujo que dos fracciones representan la misma cantidad?' : reading ? '¿Qué pista del texto cambió tu interpretación y por qué?' : '¿Cómo explicarías ' + topic + ' a alguien que lo está aprendiendo por primera vez?'
  const objective = 'Explicar ' + topic + ' mediante un ejemplo y justificar la respuesta con evidencias.'
  const blocks: Block[] = [{ type: 'text', value: (context ? context + '. ' : '') + 'Objetivo propuesto: ' + objective }]
  const names = {
    plan: 'Plan de clase',
    guide: 'Guía de actividades',
    exam: 'Evaluación formativa',
    curriculum: 'Orientación curricular'
    }
  if (kind === 'plan') blocks.push({
    type: 'table',
    title: 'Secuencia de la clase',
    headers: ['Momento', 'Tiempo', 'Tarea'],
    rows: [
      ['Inicio', start + ' min', 'Recoge dos ideas previas sobre ' + topic + '.'],
      ['Desarrollo', (duration - start - end) + ' min', activity],
      ['Cierre', end + ' min', question]
      ]
    })
  if (kind === 'guide') blocks.push({
    type: 'list',
    title: 'Trabajo en aula · ' + duration + ' minutos',
    items: ['Anota qué sabes sobre ' + topic + ' y escribe una pregunta.', activity, 'Compara tu explicación con la de otra pareja y mejora un detalle.']
    })
  if (kind === 'exam') blocks.push({
    type: 'list',
    title: 'Preguntas para el curso',
    items: [
      'Describe con tus palabras qué entiendes por ' + topic + '.',
      question,
      'Revisa tu primera respuesta e incorpora un ejemplo que la respalde.'
      ]
    }, {
      type: 'table',
      title: 'Criterios de logro',
      headers: ['Criterio', 'Evidencia esperada'],
      rows: [['Comprensión', 'Explica el concepto con sus propias palabras.'], ['Justificación', 'Vincula el ejemplo con la explicación.']]
      })
  if (kind === 'curriculum') blocks.push({
    type: 'list',
    title: 'Del objetivo a la actividad',
    items: [
      'Identifica la habilidad y el contenido que quieres observar.',
      activity,
      'Registra una evidencia individual que permita revisar el aprendizaje.'
      ]
    }, {
      type: 'source',
      document: 'Cuaderno curricular de muestra',
      fragment: 'Página 4, «De la habilidad a la evidencia». Ejemplo ficticio para esta demostración.'
      })
  if (kind !== 'curriculum') blocks.push({
    type: 'list',
    title: 'Para recoger evidencia',
    items: [question, 'Pide una respuesta individual y registra qué aspecto conviene retomar.']
    })
  if (conversation.turns.length && first !== prompt) blocks.push({
    type: 'text',
    value: 'Ajuste solicitado: «' + prompt + '». ' + (/grupo|equipo/i.test(prompt) ? 'Asigna a cada grupo los roles de lectura, registro y presentación.' : /breve|cort|reduc|menos/i.test(prompt) ? 'Para la versión breve, trabajen un solo ejemplo y compartan una conclusión.' : 'Reserva un momento para que cada estudiante revise su respuesta con el criterio acordado.')
    })
  return { title: names[kind] + ': ' + topic, blocks }
}

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))
export async function* generate(conversation: Conversation, prompt: string, signal: AbortSignal, retry = false): AsyncGenerator<Material> {
  const material = composeDemo(conversation, prompt)
  await pause(340)
  signal.throwIfAborted()
  if (!retry && /simular error/i.test(prompt)) throw new Error('Fallo de generación simulado')
  for (let count = 1; count <= material.blocks.length; count++) {
    await pause(400)
    signal.throwIfAborted()
    yield { ...material, blocks: material.blocks.slice(0, count) }
  }
}

export async function* processDocument(doc: CurriculumDoc) {
  await pause(420)
  yield 'Procesando' as const
  await pause(1150)
  yield doc.size === 0 ? 'Error' as const : 'Disponible' as const
}

export function initialNotebook(): Notebook {
  const conversations: Conversation[] = [
  {
    id: 'ejemplo-fracciones',
    title: 'Fracciones equivalentes',
    course: '5° básico',
    subject: 'Matemática',
    kind: 'plan',
    turns: []
    },
    {
      id: 'ejemplo-lectura',
      title: 'Comprensión lectora',
      course: '7° básico',
      subject: 'Lengua y Literatura',
      kind: 'guide',
      turns: []
      },
    ]
  const prompts = ['Planifica una clase sobre fracciones equivalentes.', 'Crea una guía sobre comprensión lectora.']
  conversations.forEach((c, i) => { c.turns = [{ id: c.id + '-respuesta', prompt: prompts[i], result: composeDemo(c, prompts[i]), stage: 'complete' }] })
  return {
    theme: 'light',
    conversations,
    resources: [],
    documents: ['Cuaderno curricular de muestra', 'Matemática · Educación básica', 'Lengua y Literatura · Educación media'].map((name, i) => ({ id: 'muestra-' + i, name: name + '.pdf', status: 'Disponible', sample: true }))
    }
}

