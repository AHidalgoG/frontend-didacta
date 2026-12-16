import type { Kind } from './model'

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

