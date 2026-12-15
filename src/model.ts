export type Kind = 'plan' | 'guide' | 'exam' | 'curriculum'
export type Block =
  | { type: 'text'; value: string }
  | { type: 'list'; title: string; items: string[] }
  | { type: 'table'; title: string; headers: string[]; rows: string[][] }
  | { type: 'source'; document: string; fragment: string }
export type Material = { title: string; blocks: Block[] }
export type Stage = 'generating' | 'complete' | 'stopped' | 'error'
export type Turn = { id: string; prompt: string; result: Material; stage: Stage }
export type Conversation = { id: string; title: string; course: string; subject: string; kind: Kind; turns: Turn[] }
export type Resource = { id: string; turnId: string; material: Material }
export const documentStates = ['Pendiente', 'Procesando', 'Disponible', 'Error'] as const
export type DocState = typeof documentStates[number]
export type CurriculumDoc = { id: string; name: string; status: DocState; sample: boolean; size?: number }
export type Notebook = { conversations: Conversation[]; resources: Resource[]; documents: CurriculumDoc[]; theme: 'light' | 'dark' }
export const uid = () => crypto.randomUUID()

