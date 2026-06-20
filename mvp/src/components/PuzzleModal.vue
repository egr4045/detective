<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from '../stores/game'
import { NODES } from '../data/content'

const props = defineProps<{ nodeId: string }>()
const game = useGame()
const node = NODES[props.nodeId]
const showHint = ref(false)

// Хроматограмма: один аномально высокий пик в «красной» зоне справа.
const bars = [
  { h: 30 }, { h: 42 }, { h: 26 }, { h: 50 }, { h: 34 }, { h: 45 },
  { h: 28 }, { h: 38 }, { h: 32 }, { h: 104, anomaly: true }, { h: 30 }, { h: 27 },
]
const BASE = 160
const X0 = 24
const BW = 28
const STEP = 36
const dangerStart = X0 + 8 * STEP - 6
const dangerW = 4 * STEP

function clickBar(i: number) {
  if (bars[i].anomaly) {
    game.solvePuzzle(props.nodeId)
  } else {
    game.flash('Это пик в пределах нормы — не то.')
  }
}
</script>

<template>
  <div class="overlay" @click.self="game.puzzleOpen = null">
    <div class="modal">
      <button class="close" @click="game.puzzleOpen = null">✕</button>
      <h2>{{ node.name }}</h2>
      <p class="muted">{{ node.puzzle?.prompt }}</p>

      <div class="chart">
        <svg viewBox="0 0 480 180" width="100%" height="180">
          <!-- запретная (красная) зона -->
          <rect :x="dangerStart" y="10" :width="dangerW" height="150" fill="#e7b4b4" opacity="0.5" rx="4" />
          <text :x="dangerStart + 6" y="24" font-size="10" fill="#9b3b3b">запретная зона</text>
          <!-- базовая линия -->
          <line :x1="10" :y1="BASE" :x2="470" :y2="BASE" stroke="#b9ad97" stroke-width="1" />
          <!-- столбцы -->
          <g v-for="(b, i) in bars" :key="i">
            <rect
              class="bar"
              :x="X0 + i * STEP"
              :y="BASE - b.h"
              :width="BW"
              :height="b.h"
              :fill="b.anomaly ? '#7a2f2f' : '#5b6b7a'"
              rx="2"
              @click="clickBar(i)"
            />
          </g>
        </svg>
      </div>

      <button @click="showHint = !showHint">{{ showHint ? 'Скрыть подсказку' : 'Подсказка' }}</button>
      <div v-if="showHint" class="hint">{{ node.puzzle?.hint }}</div>
    </div>
  </div>
</template>
