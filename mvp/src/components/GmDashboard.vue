<script setup lang="ts">
// M6: дашборд мастера-дирижёра. Живая лента, обзор нитей со стак-детектором,
// очередь импровизаций (мастер ставит навык/DC, бросает, применяет) и ручные действия.
import { reactive, ref, computed, onMounted, onBeforeUnmount, watchEffect } from 'vue'
import { useGame } from '../stores/game'
import { THREADS, LOCATIONS } from '../data/content'
import type { SkillKey } from '../types'
import { SKILL_NAMES } from '../types'

const game = useGame()
const STUCK_MS = 30000

// тикающее «сейчас» для стак-детектора
const now = ref(Date.now())
let timer: number | undefined
onMounted(() => { timer = window.setInterval(() => (now.value = Date.now()), 2000) })
onBeforeUnmount(() => clearInterval(timer))

const skillKeys = Object.keys(SKILL_NAMES) as SkillKey[]
function bestSkill(threadId: string): SkillKey {
  return skillKeys.reduce((a, b) => (THREADS[threadId].skills[b] > THREADS[threadId].skills[a] ? b : a))
}

const threadCards = computed(() =>
  Object.values(THREADS).map((t) => {
    const la = game.lastActivity[t.id]
    return {
      id: t.id, name: t.name, color: t.color,
      loc: LOCATIONS[game.loc[t.id]]?.name ?? '—',
      clues: Object.values(game.clues).filter((c) => c.owner === t.id).length,
      conclusions: Object.values(game.conclusions).filter((c) => c.owner === t.id),
      idleSec: la ? Math.floor((now.value - la) / 1000) : null,
      stuck: la ? now.value - la > STUCK_MS : false,
    }
  }),
)

// формы разрешения импровизаций (навык/DC/улика на выдачу)
const forms = reactive<Record<number, { skill: SkillKey; dc: number; clue: string }>>({})
watchEffect(() => {
  game.pendingImprov.forEach((r) => {
    if (!forms[r.id]) forms[r.id] = { skill: bestSkill(r.threadId), dc: 12, clue: 'hunch' }
  })
})

// ручные действия
const revealSel = ref('')
const grantClue = ref('')
const grantThread = ref('expert')
const bcText = ref('')

function doReveal() { if (revealSel.value) { game.gmReveal(revealSel.value); revealSel.value = '' } }
function doGrant() { if (grantClue.value) { game.gmGrantClue(grantClue.value, grantThread.value); grantClue.value = '' } }
function doBroadcast() { if (bcText.value.trim()) { game.gmBroadcast(bcText.value.trim()); bcText.value = '' } }
</script>

<template>
  <div class="gm">
    <div class="gm-main">
      <!-- Обзор нитей -->
      <div class="panel">
        <h3>Нити — обзор</h3>
        <div class="gm-threads">
          <div v-for="t in threadCards" :key="t.id" class="gm-thread">
            <div class="gm-th-head">
              <span class="dot" :style="{ background: t.color }"></span>
              <b>{{ t.name }}</b>
              <span v-if="t.stuck" class="stuck">⚠ застрял</span>
              <span class="gm-idle">{{ t.idleSec == null ? 'нет активности' : t.idleSec + 'с назад' }}</span>
            </div>
            <div class="muted">📍 {{ t.loc }} · улик: {{ t.clues }}</div>
            <div v-for="c in t.conclusions" :key="c.id" class="gm-concl">
              ★ {{ c.title }} <span class="via">[{{ c.status === 'passed' ? c.via : 'упёрся в стену' }}]</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Очередь импровизаций -->
      <div class="panel">
        <h3>Импровизации (запросы игроков)</h3>
        <div v-if="!game.pendingImprov.length" class="empty">Очередь пуста.</div>
        <div v-for="r in game.pendingImprov" :key="r.id" class="gm-improv">
          <div class="gm-improv-q">
            <span class="dot" :style="{ background: THREADS[r.threadId].color }"></span>
            <b>{{ THREADS[r.threadId].name }}:</b> «{{ r.text }}»
          </div>
          <!-- ожидает решения -->
          <div v-if="r.status === 'pending' && forms[r.id]" class="gm-row">
            <select v-model="forms[r.id].skill">
              <option v-for="k in skillKeys" :key="k" :value="k">{{ SKILL_NAMES[k] }}</option>
            </select>
            <label>DC <input type="number" v-model.number="forms[r.id].dc" min="1" max="25" /></label>
            <button class="primary" @click="game.gmRollImprov(r.id, forms[r.id].skill, forms[r.id].dc)">🎲 Бросок</button>
            <button @click="game.gmDismissImprov(r.id)">Отклонить</button>
          </div>
          <!-- брошено -->
          <div v-else-if="r.status === 'rolled'" class="gm-row">
            <span :class="'t-' + (r.roll && r.roll.tier)">
              {{ r.roll ? r.roll.total : '' }} vs DC {{ r.roll && r.roll.dc }} →
              {{ r.outcome === 'success' ? 'УСПЕХ' : 'ПРОВАЛ' }}
            </span>
            <template v-if="r.outcome === 'success' && forms[r.id]">
              <select v-model="forms[r.id].clue">
                <option value="hunch">Догадка</option>
                <option v-for="id in game.ungrantedClues" :key="id" :value="id">{{ game.cluesDef[id].title }}</option>
              </select>
              <button class="primary" @click="game.gmApplyImprov(r.id, forms[r.id].clue)">Выдать</button>
            </template>
            <button v-else @click="game.gmApplyImprov(r.id, 'hunch')">Закрыть</button>
          </div>
        </div>
      </div>

      <!-- Ручные действия -->
      <div class="panel">
        <h3>Ручные действия</h3>
        <div class="gm-row">
          <select v-model="revealSel">
            <option value="" disabled>Открыть узел…</option>
            <option v-for="n in game.hiddenNodes" :key="n.id" :value="n.id">{{ THREADS[n.thread].name }}: {{ n.name }}</option>
          </select>
          <button :disabled="!revealSel" @click="doReveal">Открыть</button>
        </div>
        <div class="gm-row">
          <select v-model="grantClue">
            <option value="" disabled>Выдать улику…</option>
            <option v-for="id in game.ungrantedClues" :key="id" :value="id">{{ game.cluesDef[id].title }}</option>
          </select>
          <select v-model="grantThread">
            <option v-for="t in game.threads" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
          <button :disabled="!grantClue" @click="doGrant">Выдать</button>
        </div>
        <div class="gm-row">
          <input v-model="bcText" placeholder="Объявление всем…" @keyup.enter="doBroadcast" />
          <button :disabled="!bcText.trim()" @click="doBroadcast">📢 Объявить</button>
        </div>
      </div>
    </div>

    <!-- Живая лента -->
    <div class="panel gm-feed-panel">
      <h3>Живая лента</h3>
      <div class="feed gm-feed">
        <div v-if="!game.events.length" class="empty">Событий пока нет.</div>
        <div v-for="e in [...game.events].reverse()" :key="e.id" class="ev" :class="e.type">
          <span class="dot" :style="{ background: game.threads[e.threadId]?.color || '#8a7' }"></span>
          <span class="et">{{ e.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
