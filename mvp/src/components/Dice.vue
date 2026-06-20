<script setup lang="ts">
// VIS-0: анимированный d20, завязанный на броски движка (M2).
import { ref, watch, computed } from 'vue'
import { gsap } from 'gsap'
import { useGame } from '../stores/game'

const game = useGame()
const dieRef = ref<HTMLElement | null>(null)
const stampRef = ref<HTMLElement | null>(null)
const shown = ref<number | null>(null)
const rolling = ref(false)
const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const roll = computed(() => game.lastRoll)
const tierLabel = computed(() => roll.value ? roll.value.tier.toUpperCase() : '')

function animate() {
  const r = game.lastRoll
  if (!r || !dieRef.value) return
  if (reduce) { shown.value = r.nat; stamp(); return }
  rolling.value = true
  gsap.fromTo(
    dieRef.value,
    { rotation: -90, scale: 0.7 },
    { rotation: 360, scale: 1, duration: 0.7, ease: 'power3.out' },
  )
  const iv = setInterval(() => { shown.value = 1 + Math.floor(Math.random() * 20) }, 55)
  setTimeout(() => {
    clearInterval(iv)
    shown.value = r.nat
    rolling.value = false
    stamp()
  }, 700)
}

function stamp() {
  if (!stampRef.value) return
  gsap.fromTo(
    stampRef.value,
    { scale: 2.2, opacity: 0, rotation: -12 },
    { scale: 1, opacity: 1, rotation: -6, duration: 0.35, ease: 'back.out(2)' },
  )
}

watch(() => game.rollTick, animate)
</script>

<template>
  <div class="dice">
    <div class="die-wrap">
      <div ref="dieRef" class="die" :class="roll ? 't-' + roll.tier : ''">
        <svg viewBox="0 0 100 100" width="72" height="72">
          <polygon
            points="50,4 92,28 92,72 50,96 8,72 8,28"
            fill="none" stroke="currentColor" stroke-width="3" opacity="0.85"
          />
          <polygon
            points="50,20 78,36 78,64 50,80 22,64 22,36"
            fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.4"
          />
        </svg>
        <span class="die-num">{{ shown ?? '—' }}</span>
      </div>
      <div v-if="roll && !rolling" ref="stampRef" class="stamp" :class="'t-' + roll.tier">
        {{ tierLabel }}
      </div>
    </div>

    <div v-if="roll" class="rollbox">
      <div class="muted">{{ roll.label }}</div>
      <div>
        d20 = {{ roll.nat }} {{ roll.mod >= 0 ? '+' + roll.mod : roll.mod }}
        = <span class="big">{{ roll.total }}</span> vs DC {{ roll.dc }}
      </div>
    </div>
    <div v-else class="muted">Бросков ещё не было — осмотрите узел.</div>
  </div>
</template>
