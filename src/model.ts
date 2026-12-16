export type Kind = 'plan' | 'guide' | 'exam' | 'curriculum'
export type Block =
  | { type: 'text'; value: string }
  | { type: 'heading'; value: string }
  | { type: 'code'; value: string }
  | { type: 'list'; items: string[]; ordered: boolean }
  | { type: 'table'; title: string; headers: string[]; rows: string[][] }
  | { type: 'source'; document: string; fragment: string; excerpt: string }
export type Material = { title: string; blocks: Block[] }
export type Stage = 'generating' | 'complete' | 'stopped' | 'error'
export type Turn = { id: string; persisted?: boolean; responseId?: string; prompt: string; result: Material; stage: Stage; detail?: string; uncertain?: boolean }
export type Conversation = { id: string; title: string; course: string; subject: string; turns: Turn[] }
export type Resource = { id: string; responseId: string | null; material: Material }
export const documentStates = ['Pendiente', 'Procesando', 'Disponible', 'Error'] as const
export type DocState = typeof documentStates[number]
export type CurriculumDoc = { id: string; name: string; status: DocState; error: string | null; size: number }
export type Notebook = { conversations: Conversation[]; resources: Resource[]; documents: CurriculumDoc[]; theme: 'light' | 'dark' }

