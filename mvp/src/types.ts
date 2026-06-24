// Словарь сущностей из docs/mechanics.md, выраженный в типах.

export type SkillKey = 'obs' | 'ded' | 'con' | 'prs'

export const SKILL_NAMES: Record<SkillKey, string> = {
  obs: 'Наблюдательность',
  ded: 'Дедукция',
  con: 'Контакты',
  prs: 'Напор',
}

export interface Check {
  skill: SkillKey
  dc: number
}

// Стена на узле-выводе (M5): пройти только через комбо или передачу.
export type Wall =
  | { type: 'combo'; partner: string; skill: SkillKey; dc: number; opens: string[] }
  | { type: 'handoff'; to: string; opens: string[] }

export type NodeType = 'evidence' | 'puzzle' | 'npc' | 'conclusion'

export interface GameNode {
  id: string
  thread: string
  loc: string
  type: NodeType
  name: string
  desc?: string
  hidden?: boolean // открывается только через reveal (combo/handoff)
  // evidence
  check?: Check
  gives?: string[]
  // npc
  dialogue?: { q: string; a: string }[]
  press?: { label: string; skill: SkillKey; dc: number; gives: string[] }
  portrait?: string // путь к портрету NPC
  // puzzle (inspect)
  puzzle?: { prompt: string; hint: string }
  // conclusion
  requires?: string[]
  conclusion?: { id: string; title: string }
  wall?: Wall | null
}

export interface Thread {
  id: string
  name: string
  subtitle: string
  color: string
  skills: Record<SkillKey, number>
  start: string
  portrait?: string // путь к портрету/листу персонажа
}

export interface Location {
  id: string
  thread: string
  name: string
}

export interface ClueDef {
  title: string
  text: string
  kind?: 'plot' | 'fake' | 'hunch'
  image?: string // картинка-предмет для карточки улики
}

export interface Suspect {
  id: string
  name: string
  note: string
}

export type OutcomeTier = 'crit' | 'success' | 'partial' | 'fail' | 'critfail'

export interface RollResult {
  nat: number
  mod: number
  total: number
  dc: number
  tier: OutcomeTier
  skill: SkillKey
  threadId: string
  label: string
}

export type EventType =
  | 'enter'
  | 'roll'
  | 'clue'
  | 'conclusion'
  | 'combo'
  | 'handoff'
  | 'puzzle'
  | 'improv'
  | 'accuse'
  | 'phase'

export interface GameEvent {
  id: number
  threadId: string
  type: EventType
  text: string
}

export interface ConclusionState {
  id: string
  title: string
  owner: string // нить, на чьей доске лежит карточка-вывод
  status: 'formed' | 'passed' | 'handed'
  via?: 'solo' | 'combo' | 'handoff'
}

// M6: запрос игрока на импровизацию, который мастер разрешает в дашборде.
export interface ImprovReq {
  id: number
  threadId: string
  text: string
  status: 'pending' | 'rolled' | 'applied' | 'dismissed'
  roll?: RollResult
  outcome?: 'success' | 'fail'
}
