<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useGame } from './stores/game'
import { NODES } from './data/content'
import type { GameNode, SkillKey } from './types'
import { SKILL_NAMES } from './types'
import PuzzleModal from './components/PuzzleModal.vue'
import AtmosphereFX from './components/AtmosphereFX.vue'
import Dice from './components/Dice.vue'
import SceneStage from './components/SceneStage.vue'
import GmDashboard from './components/GmDashboard.vue'
import { SCENES } from './data/scenes'
import { useAudio } from './composables/useAudio'

const game = useGame()
const improvText = ref('')
const revealText = ref('') // печатная развязка в финале

// ── Звук (VIS-0): старт по первому жесту + sfx на события ленты ──────────────
const audio = useAudio()
const muted = ref(false)
function toggleMute() {
  muted.value = !muted.value
  audio.setMuted(muted.value)
}
function hideImg(e: Event) { (e.target as HTMLImageElement).style.display = 'none' }

let typeTimer: number | undefined
function typeReveal() {
  const full = game.final.reveal
  revealText.value = ''
  let i = 0
  clearInterval(typeTimer)
  typeTimer = window.setInterval(() => {
    revealText.value = full.slice(0, ++i)
    if (i >= full.length) clearInterval(typeTimer)
  }, 18)
}

onMounted(() => {
  audio.setLocation(game.currentLoc.id)
  const start = () => { audio.ensureStarted() } // эмбиент стартует с первого жеста
  window.addEventListener('pointerdown', start, { once: true })
  window.addEventListener('keydown', start, { once: true })

  // эмбиент следует за текущей локацией
  watch(() => game.currentLoc.id, (loc) => audio.setLocation(loc))

  // проигрываем sfx для каждого нового события движка
  let seen = 0
  watch(
    () => game.events.length,
    (len) => {
      if (len < seen) { seen = len; return } // после reset
      for (let i = seen; i < len; i++) audio.play(game.events[i].type)
      seen = len
    },
  )

  // финальные биты (VIS-3)
  watch(() => game.won, (w) => { if (w === 'win') { audio.sfx.win(); typeReveal() } })
  watch(() => game.accuseMsg, (m) => { if (m) audio.sfx.wrong() })
})

const npcNode = computed<GameNode | null>(() => (game.npcOpen ? NODES[game.npcOpen] : null))
const hasScene = computed(() => !!SCENES[game.currentLoc.id])

function checkTag(n: GameNode): string {
  if (!n.check) return ''
  return `${SKILL_NAMES[n.check.skill]} · DC ${n.check.dc}`
}
function conclState(n: GameNode) {
  const id = n.conclusion?.id
  return id ? game.conclusions[id] : undefined
}
function submitImprov() {
  game.submitImprov(improvText.value)
  improvText.value = ''
}
</script>

<template>
  <div class="app">
    <AtmosphereFX />

    <!-- ── Шапка ───────────────────────────────────────────────── -->
    <header class="topbar">
      <div class="brand">
        <h1>Последний гудок</h1>
        <span class="sub">MVP механик · работает на моках · переключайте нити для комбо/передачи</span>
      </div>

      <template v-if="!game.gmMode">
        <div class="tabs">
          <button
            v-for="t in game.threads"
            :key="t.id"
            class="tab"
            :class="{ active: game.activeThread === t.id }"
            @click="game.setThread(t.id)"
          >
            <span class="dot" :style="{ background: t.color }"></span>{{ t.name }}
          </button>
        </div>
        <span class="phase">{{ game.phase }}</span>
        <button class="primary" :disabled="!game.canAccuse" @click="game.openAccuse()">Обвинение</button>
      </template>
      <span v-else class="phase">🎩 Режим мастера</span>

      <button class="mute" @click="game.toggleGm()" :title="game.gmMode ? 'К игроку' : 'Дашборд мастера'">
        {{ game.gmMode ? '🎮' : '🎩' }}
      </button>
      <button class="mute" @click="toggleMute()" :title="muted ? 'Включить звук' : 'Выключить звук'">
        {{ muted ? '🔇' : '🔊' }}
      </button>
      <button @click="game.reset()" title="Сбросить прохождение">⟲</button>
    </header>

    <GmDashboard v-if="game.gmMode" />

    <div v-else class="grid">
      <!-- ── Игровая область активной нити ─────────────────────── -->
      <div>
        <div class="panel">
          <div class="thead">
            <img v-if="game.thread.portrait" :src="game.thread.portrait" class="thread-avatar" alt="" @error="hideImg" />
            <h2 :style="{ color: game.thread.color }">{{ game.thread.name }}</h2>
            <span class="muted">— {{ game.thread.subtitle }}</span>
            <div class="skills">
              <span v-for="(v, k) in game.thread.skills" :key="k">
                {{ SKILL_NAMES[k as SkillKey] }} <b>{{ v >= 0 ? '+' + v : v }}</b>
              </span>
            </div>
          </div>

          <div class="loctabs">
            <button
              v-for="l in game.threadLocations"
              :key="l.id"
              class="tab"
              :class="{ active: game.currentLoc.id === l.id }"
              @click="game.goLoc(l.id)"
            >
              {{ l.name }}
            </button>
          </div>

          <!-- Узлы локации (с киношным переходом между сценами) -->
          <Transition name="scene" mode="out-in">
          <div :key="game.currentLoc.id" class="scene-wrap">
          <SceneStage v-if="hasScene" :loc="game.currentLoc.id" />
          <div v-for="n in game.nodesHere" :key="n.id" class="node" :class="{ done: game.resolved[n.id] }">
            <div class="row">
              <span class="name">{{ n.name }}</span>
              <span class="type">{{ n.type }}</span>

              <span class="act">
                <!-- evidence -->
                <template v-if="n.type === 'evidence'">
                  <span v-if="game.resolved[n.id]" class="tickok">✓ изучено</span>
                  <button v-else @click="game.investigate(n.id)">Осмотреть</button>
                </template>

                <!-- puzzle -->
                <template v-else-if="n.type === 'puzzle'">
                  <span v-if="game.resolved[n.id]" class="tickok">✓ решено</span>
                  <button v-else @click="game.openPuzzle(n.id)">Открыть</button>
                </template>

                <!-- npc -->
                <template v-else-if="n.type === 'npc'">
                  <button @click="game.openNpc(n.id)">
                    {{ game.resolved[n.id] ? '✓ допрошен' : 'Допросить' }}
                  </button>
                </template>

                <!-- conclusion -->
                <template v-else-if="n.type === 'conclusion'">
                  <template v-if="!conclState(n)">
                    <button v-if="game.requiresMet(n)" class="primary" @click="game.formConclusion(n.id)">
                      Сформулировать вывод
                    </button>
                    <span v-else class="missing">не хватает улик</span>
                  </template>
                  <span v-else-if="conclState(n)!.status === 'passed'" class="tickok">✓ вывод закрыт</span>
                  <span v-else class="muted">упирается в стену ↓</span>
                </template>
              </span>
            </div>

            <div class="desc">{{ n.desc }}</div>
            <span v-if="n.check" class="check-tag">проверка: {{ checkTag(n) }}</span>

            <!-- список недостающих улик для вывода -->
            <div v-if="n.type === 'conclusion' && !conclState(n) && !game.requiresMet(n)" class="missing">
              нужно: {{ game.missingClues(n).map((c) => game.cluesDef[c].title).join(', ') }}
            </div>

            <!-- СТЕНА: комбо / передача -->
            <div v-if="n.type === 'conclusion' && conclState(n) && conclState(n)!.status === 'formed'" class="wall-box">
              <template v-if="n.wall && n.wall.type === 'combo'">
                <div class="lbl">🧱 Стена — КОМБО: в одиночку дальше нельзя. Нужен навык другого игрока.</div>
                <button class="combo" @click="game.doCombo(n.id)">
                  Позвать: {{ game.threads[n.wall.partner].name }}
                  ({{ SKILL_NAMES[n.wall.skill] }} vs DC {{ n.wall.dc }})
                </button>
              </template>
              <template v-else-if="n.wall && n.wall.type === 'handoff'">
                <div class="lbl">🧱 Стена — ПЕРЕДАЧА: отдайте наработку другой нити, чтобы открыть продолжение.</div>
                <button class="handoff" @click="game.doHandoff(n.id)">
                  Передать наработку: {{ game.threads[n.wall.to].name }}
                </button>
              </template>
            </div>
          </div>

          </div>
          </Transition>

          <div style="margin-top: 12px">
            <button @click="game.openImprov()">🎲 Действовать вне сценария (импровизация)</button>
          </div>
        </div>
      </div>

      <!-- ── Боковая панель: бросок + доска + лента ───────────── -->
      <div>
        <div class="panel">
          <h3>Бросок</h3>
          <Dice />
        </div>

        <div class="panel">
          <h3>Доска — {{ game.thread.name }}</h3>
          <div v-if="!game.boardClues.length && !game.boardConclusions.length" class="empty">
            Пусто. Осматривайте узлы — улики появятся здесь.
          </div>
          <div v-for="c in game.boardConclusions" :key="c.id" class="concl">
            <div class="ct">★ {{ c.title }}</div>
            <div class="via">вывод · {{ c.via === 'handoff' ? 'получен передачей' : c.via === 'combo' ? 'закрыт через комбо' : 'свой' }}</div>
          </div>
          <div v-for="c in game.boardClues" :key="c.id" class="clue" :class="c.kind">
            <img v-if="c.image" :src="c.image" class="clue-thumb" alt="" @error="hideImg" />
            <div class="clue-body">
              <div class="ct">{{ c.title }}</div>
              <div class="cx">{{ c.text }}</div>
            </div>
          </div>
        </div>

        <div class="panel">
          <h3>Лента мастера (все нити)</h3>
          <div class="feed">
            <div v-if="!game.events.length" class="empty">Событий пока нет.</div>
            <div v-for="e in [...game.events].reverse()" :key="e.id" class="ev" :class="e.type">
              <span class="dot" :style="{ background: game.threads[e.threadId]?.color || '#888' }"></span>
              <span class="et">{{ e.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Модалка головоломки ───────────────────────────────── -->
    <PuzzleModal v-if="game.puzzleOpen" :node-id="game.puzzleOpen" />

    <!-- ── Модалка допроса ───────────────────────────────────── -->
    <div v-if="npcNode" class="overlay" @click.self="game.npcOpen = null">
      <div class="modal">
        <button class="close" @click="game.npcOpen = null">✕</button>
        <h2>{{ npcNode.name }}</h2>
        <img v-if="npcNode.portrait" :src="npcNode.portrait" class="npc-portrait" alt="" @error="hideImg" />
        <p class="muted">{{ npcNode.desc }}</p>
        <div class="dialogue">
          <div v-for="(d, i) in npcNode.dialogue" :key="i">
            <div class="q">{{ d.q }}</div>
            <div class="a">{{ d.a }}</div>
          </div>
        </div>
        <div v-if="npcNode.press" style="margin-top: 14px">
          <div class="muted" style="margin-bottom: 6px">
            Дожать (проверка {{ SKILL_NAMES[npcNode.press.skill] }} · DC {{ npcNode.press.dc }}):
          </div>
          <button v-if="!game.resolved[npcNode.id]" class="primary" @click="game.pressNpc(npcNode.id)">
            {{ npcNode.press.label }}
          </button>
          <span v-else class="tickok">✓ свидетель раскололся</span>
        </div>
      </div>
    </div>

    <!-- ── Модалка импровизации ──────────────────────────────── -->
    <div v-if="game.improvOpen" class="overlay" @click.self="game.improvOpen = false">
      <div class="modal">
        <button class="close" @click="game.improvOpen = false">✕</button>
        <h2>Действие вне сценария</h2>
        <p class="muted">Опишите нестандартный ход. Мастер (авто) назначит сложность и бросит кубик.</p>
        <textarea v-model="improvText" rows="3" placeholder="напр.: подкупить санитара / залезть в архив через окно..."></textarea>
        <div style="margin-top: 10px">
          <button class="primary" @click="submitImprov()">Отправить мастеру → бросок</button>
        </div>
      </div>
    </div>

    <!-- ── Модалка обвинения ─────────────────────────────────── -->
    <div v-if="game.accuseOpen" class="overlay" @click.self="game.accuseOpen = false">
      <div class="modal">
        <button class="close" @click="game.accuseOpen = false">✕</button>
        <h2>Обвинение</h2>
        <p class="muted">Обе нити сошлись. Назовите виновного.</p>
        <div v-for="s in game.final.suspects" :key="s.id" class="suspect">
          <div class="info">
            <div class="nm">{{ s.name }}</div>
            <div class="nt">{{ s.note }}</div>
          </div>
          <button @click="game.accuse(s.id)">Обвинить</button>
        </div>
        <div v-if="game.accuseMsg" class="missing">{{ game.accuseMsg }}</div>
      </div>
    </div>

    <!-- ── Победа ────────────────────────────────────────────── -->
    <div v-if="game.won === 'win'" class="overlay win">
      <div class="modal">
        <div class="victim">
          <img src="/assets/characters/vera.png" class="victim-photo" alt="" @error="hideImg" />
          <div class="victim-cap">Вера Лэнг<br /><span>1920 — 1948</span></div>
        </div>
        <h2 style="color: var(--green)">Дело раскрыто</h2>
        <p class="reveal">{{ revealText }}<span v-if="revealText.length < game.final.reveal.length" class="caret">▌</span></p>
        <button class="primary" @click="game.reset()">Сыграть заново</button>
      </div>
    </div>

    <!-- ── Тост ──────────────────────────────────────────────── -->
    <div v-if="game.toast" class="toast" @click="game.toast = null">{{ game.toast }}</div>
  </div>
</template>
