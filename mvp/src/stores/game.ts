import { defineStore } from 'pinia'
import { CLUES, FINAL, LOCATIONS, NODES, THREADS } from '../data/content'
import type {
  ConclusionState,
  GameEvent,
  GameNode,
  ImprovReq,
  OutcomeTier,
  RollResult,
  SkillKey,
} from '../types'
import { SKILL_NAMES } from '../types'

function tierOf(nat: number, total: number, dc: number): OutcomeTier {
  if (nat === 20 || total >= dc + 10) return 'crit'
  if (total >= dc) return 'success'
  if (total >= dc - 4) return 'partial'
  if (nat === 1) return 'critfail'
  return 'fail'
}

const TIER_LABEL: Record<OutcomeTier, string> = {
  crit: 'КРИТ-УСПЕХ',
  success: 'успех',
  partial: 'частичный',
  fail: 'провал',
  critfail: 'КРИТ-ПРОВАЛ',
}

interface State {
  activeThread: string
  loc: Record<string, string> // нить -> текущая локация
  clues: Record<string, { owner: string }>
  revealed: Record<string, boolean> // открытые скрытые узлы
  resolved: Record<string, boolean> // отработанные узлы
  conclusions: Record<string, ConclusionState>
  events: GameEvent[]
  lastRoll: RollResult | null
  toast: string | null
  // модалки
  puzzleOpen: string | null
  npcOpen: string | null
  accuseOpen: boolean
  improvOpen: boolean
  // финал
  won: 'win' | null
  accuseMsg: string | null
  _seq: number
  rollTick: number // ++ на каждый бросок — триггер анимации кубика
  // M6: дашборд мастера
  gmMode: boolean
  improvQueue: ImprovReq[]
  lastActivity: Record<string, number> // нить -> ts последнего события (стак-детектор)
}

export const useGame = defineStore('game', {
  state: (): State => ({
    activeThread: 'expert',
    loc: { expert: THREADS.expert.start, cop: THREADS.cop.start },
    clues: {},
    revealed: {},
    resolved: {},
    conclusions: {},
    events: [],
    lastRoll: null,
    toast: null,
    puzzleOpen: null,
    npcOpen: null,
    accuseOpen: false,
    improvOpen: false,
    won: null,
    accuseMsg: null,
    _seq: 0,
    rollTick: 0,
    gmMode: false,
    improvQueue: [],
    lastActivity: {},
  }),

  getters: {
    threads: () => THREADS,
    skillNames: () => SKILL_NAMES,
    final: () => FINAL,
    cluesDef: () => CLUES,

    thread(state) {
      return THREADS[state.activeThread]
    },
    currentLoc(state) {
      return LOCATIONS[state.loc[state.activeThread]]
    },
    threadLocations(state) {
      return Object.values(LOCATIONS).filter((l) => l.thread === state.activeThread)
    },
    // Узлы текущей локации, видимые игроку (M1): не скрытые или уже открытые.
    nodesHere(state): GameNode[] {
      const locId = state.loc[state.activeThread]
      return Object.values(NODES).filter(
        (n) => n.loc === locId && (!n.hidden || state.revealed[n.id]),
      )
    },
    hasClue: (state) => (id: string) => !!state.clues[id],
    requiresMet: (state) => (node: GameNode) =>
      (node.requires ?? []).every((c) => !!state.clues[c]),
    missingClues: (state) => (node: GameNode) =>
      (node.requires ?? []).filter((c) => !state.clues[c]),
    // Доска активной нити (M3): улики + карточки-выводы во владении нити.
    boardClues(state) {
      return Object.entries(state.clues)
        .filter(([, v]) => v.owner === state.activeThread)
        .map(([id]) => ({ id, ...CLUES[id] }))
    },
    boardConclusions(state) {
      return Object.values(state.conclusions).filter((c) => c.owner === state.activeThread)
    },
    phase(state): string {
      const ready = FINAL.needConclusions.every(
        (id) => state.conclusions[id]?.status === 'passed',
      )
      return ready ? 'Фаза: ОБВИНЕНИЕ доступно' : 'Фаза: Расследование'
    },
    canAccuse(state): boolean {
      return FINAL.needConclusions.every((id) => state.conclusions[id]?.status === 'passed')
    },
    // M6: для ручных действий мастера
    hiddenNodes(state): GameNode[] {
      return Object.values(NODES).filter((n) => n.hidden && !state.revealed[n.id])
    },
    ungrantedClues(state): string[] {
      return Object.keys(CLUES).filter((id) => !state.clues[id])
    },
    pendingImprov(state): ImprovReq[] {
      return state.improvQueue.filter((r) => r.status === 'pending' || r.status === 'rolled')
    },
  },

  actions: {
    // ── служебное ──────────────────────────────────────────────────────────
    log(threadId: string, type: GameEvent['type'], text: string) {
      this.events.push({ id: ++this._seq, threadId, type, text })
      this.lastActivity[threadId] = Date.now()
    },
    flash(msg: string) {
      this.toast = msg
    },
    setThread(id: string) {
      this.activeThread = id
    },
    goLoc(id: string) {
      this.loc[this.activeThread] = id
      this.log(this.activeThread, 'enter', `Переход: ${LOCATIONS[id].name}`)
    },
    reveal(ids: string[]) {
      ids.forEach((id) => (this.revealed[id] = true))
    },
    giveClue(id: string, owner: string) {
      if (!this.clues[id]) {
        this.clues[id] = { owner }
        this.log(owner, 'clue', `Улика: «${CLUES[id].title}»`)
      }
    },

    // ── M2: бросок d20 + навык vs DC ─────────────────────────────────────────
    roll(skill: SkillKey, dc: number, threadId: string, label: string): RollResult {
      const nat = 1 + Math.floor(Math.random() * 20)
      const mod = THREADS[threadId].skills[skill]
      const total = nat + mod
      const tier = tierOf(nat, total, dc)
      const res: RollResult = { nat, mod, total, dc, tier, skill, threadId, label }
      this.lastRoll = res
      this.rollTick++
      this.log(
        threadId,
        'roll',
        `${label}: d20=${nat}${mod >= 0 ? '+' : ''}${mod} = ${total} vs DC ${dc} → ${TIER_LABEL[tier]}`,
      )
      return res
    },
    isGood(tier: OutcomeTier) {
      return tier === 'crit' || tier === 'success' || tier === 'partial'
    },

    // ── M2/M3: осмотр улики ─────────────────────────────────────────────────
    investigate(nodeId: string) {
      const node = NODES[nodeId]
      if (!node.check) return
      const res = this.roll(node.check.skill, node.check.dc, node.thread, node.name)
      if (this.isGood(res.tier)) {
        ;(node.gives ?? []).forEach((c) => this.giveClue(c, node.thread))
        this.resolved[nodeId] = true
        this.flash(
          res.tier === 'partial'
            ? `${TIER_LABEL[res.tier]}: улика добыта, но деталь упущена.`
            : `${TIER_LABEL[res.tier]}: улика на доске.`,
        )
      } else {
        this.flash(`${TIER_LABEL[res.tier]}: ничего. Нужен другой подход (комбо/импровизация).`)
      }
    },

    // ── M6: головоломка ──────────────────────────────────────────────────────
    openPuzzle(nodeId: string) {
      this.puzzleOpen = nodeId
    },
    solvePuzzle(nodeId: string) {
      const node = NODES[nodeId]
      ;(node.gives ?? []).forEach((c) => this.giveClue(c, node.thread))
      this.resolved[nodeId] = true
      this.puzzleOpen = null
      this.log(node.thread, 'puzzle', `Головоломка решена: ${node.name}`)
      this.flash('Головоломка решена — улика на доске.')
    },

    // ── M7: допрос NPC ───────────────────────────────────────────────────────
    openNpc(nodeId: string) {
      this.npcOpen = nodeId
    },
    pressNpc(nodeId: string) {
      const node = NODES[nodeId]
      if (!node.press) return
      const res = this.roll(node.press.skill, node.press.dc, node.thread, `Допрос: ${node.name}`)
      if (this.isGood(res.tier)) {
        node.press.gives.forEach((c) => this.giveClue(c, node.thread))
        this.resolved[nodeId] = true
        this.flash(`${TIER_LABEL[res.tier]}: свидетель раскололся.`)
      } else {
        this.flash(`${TIER_LABEL[res.tier]}: молчит. Попробуйте иначе.`)
      }
    },

    // ── M4: формулирование вывода ───────────────────────────────────────────
    formConclusion(nodeId: string) {
      const node = NODES[nodeId]
      if (!node.conclusion || !this.requiresMet(node)) return
      const c = node.conclusion
      const walled = !!node.wall
      this.conclusions[c.id] = {
        id: c.id,
        title: c.title,
        owner: node.thread,
        status: walled ? 'formed' : 'passed',
        via: walled ? undefined : 'solo',
      }
      this.resolved[nodeId] = true
      this.log(node.thread, 'conclusion', `Вывод сформулирован: «${c.title}»`)
      if (!walled) this.checkWin()
    },

    // ── M5: стена / комбо ────────────────────────────────────────────────────
    doCombo(nodeId: string) {
      const node = NODES[nodeId]
      if (!node.wall || node.wall.type !== 'combo' || !node.conclusion) return
      const w = node.wall
      const res = this.roll(w.skill, w.dc, w.partner, `Комбо (${THREADS[w.partner].name})`)
      if (this.isGood(res.tier)) {
        this.reveal(w.opens)
        const cs = this.conclusions[node.conclusion.id]
        if (cs) {
          cs.status = 'passed'
          cs.via = 'combo'
        }
        this.log(
          node.thread,
          'combo',
          `Комбо удалось: ${THREADS[node.thread].name} + ${THREADS[w.partner].name} → открыто продолжение`,
        )
        this.flash('Комбо удалось — нить продолжается.')
        this.checkWin()
      } else {
        this.log(node.thread, 'combo', `Комбо не удалось — повторите подход`)
        this.flash('Комбо не удалось. Попробуйте ещё раз.')
      }
    },

    // ── M5: стена / передача ─────────────────────────────────────────────────
    doHandoff(nodeId: string) {
      const node = NODES[nodeId]
      if (!node.wall || node.wall.type !== 'handoff' || !node.conclusion) return
      const w = node.wall
      const cs = this.conclusions[node.conclusion.id]
      if (cs) {
        cs.owner = w.to // карточка переезжает на доску получателя
        cs.status = 'passed'
        cs.via = 'handoff'
      }
      this.reveal(w.opens)
      this.log(
        node.thread,
        'handoff',
        `Передача: ${THREADS[node.thread].name} → ${THREADS[w.to].name}. У получателя открыта новая ветка.`,
      )
      this.flash(`Передано игроку «${THREADS[w.to].name}». Переключитесь на него.`)
      this.checkWin()
    },

    // ── M8: импровизация (свобода вне сценария) ──────────────────────────────
    openImprov() {
      this.improvOpen = true
    },
    // Игрок шлёт запрос → он попадает в очередь мастера (M6), а не авто-решается.
    submitImprov(text: string) {
      const t = this.activeThread
      this.improvQueue.push({ id: ++this._seq, threadId: t, text: text || '…', status: 'pending' })
      this.log(t, 'improv', `Запрос мастеру: «${text || '…'}»`)
      this.flash('Запрос отправлен мастеру.')
      this.improvOpen = false
    },

    // ── M6: дашборд мастера ──────────────────────────────────────────────────
    toggleGm() { this.gmMode = !this.gmMode },
    gmRollImprov(id: number, skill: SkillKey, dc: number) {
      const req = this.improvQueue.find((r) => r.id === id)
      if (!req || req.status !== 'pending') return
      const res = this.roll(skill, dc, req.threadId, `Импровизация: «${req.text}»`)
      req.roll = res
      req.outcome = this.isGood(res.tier) ? 'success' : 'fail'
      req.status = 'rolled'
    },
    gmApplyImprov(id: number, clueId: string) {
      const req = this.improvQueue.find((r) => r.id === id)
      if (!req || req.status !== 'rolled') return
      if (req.outcome === 'success') {
        this.giveClue(clueId || 'hunch', req.threadId)
        this.log('gm', 'gm', `Мастер применил импровизацию → ${THREADS[req.threadId].name}`)
      }
      req.status = 'applied'
    },
    gmDismissImprov(id: number) {
      const req = this.improvQueue.find((r) => r.id === id)
      if (req) req.status = 'dismissed'
    },
    gmReveal(nodeId: string) {
      if (!NODES[nodeId]) return
      this.revealed[nodeId] = true
      this.log('gm', 'gm', `Мастер открыл узел: ${NODES[nodeId].name}`)
      this.flash(`Открыт узел: ${NODES[nodeId].name}`)
    },
    gmGrantClue(clueId: string, threadId: string) {
      if (!CLUES[clueId] || !threadId) return
      this.giveClue(clueId, threadId)
      this.log('gm', 'gm', `Мастер выдал «${CLUES[clueId].title}» → ${THREADS[threadId].name}`)
    },
    gmBroadcast(text: string) {
      if (!text) return
      this.log('gm', 'gm', `📢 ${text}`)
      this.flash(`Объявление: ${text}`)
    },

    // ── M10: обвинение / победа ──────────────────────────────────────────────
    checkWin() {
      // победа фиксируется в момент обвинения; здесь только обновляем фазу-лог
      if (this.canAccuse) this.log('expert', 'phase', 'Готово для обвинения — обе нити сошлись.')
    },
    openAccuse() {
      this.accuseMsg = null
      this.accuseOpen = true
    },
    accuse(suspectId: string) {
      if (suspectId === FINAL.culprit) {
        this.won = 'win'
        this.accuseOpen = false
        this.log('expert', 'accuse', 'Обвинение верно. Дело раскрыто.')
      } else {
        this.accuseMsg = 'Улики не складываются в это обвинение. Попробуйте ещё.'
        this.log('cop', 'accuse', `Обвинение отклонено: ${suspectId}`)
      }
    },

    // ── M0 для теста: сброс ───────────────────────────────────────────────────
    reset() {
      this.$reset()
    },
  },
})
