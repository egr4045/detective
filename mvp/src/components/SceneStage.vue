<script setup lang="ts">
// VIS-1: рендер слоистой 2.5D-сцены + параллакс по курсору + динамический свет
// на хотспотах. Хотспоты завязаны на узлы движка (клик = действие узла).
import { ref, computed } from 'vue'
import { gsap } from 'gsap'
import { useGame } from '../stores/game'
import { NODES } from '../data/content'
import { SCENES, type Hotspot } from '../data/scenes'

const props = defineProps<{ loc: string }>()
const game = useGame()
const scene = computed(() => SCENES[props.loc])

const stageRef = ref<HTMLElement | null>(null)
const layersRef = ref<HTMLElement | null>(null)
const hoverId = ref<string | null>(null)
const px = ref(0)
const py = ref(0)
const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function onMove(e: PointerEvent) {
  if (reduce || !stageRef.value) return
  const r = stageRef.value.getBoundingClientRect()
  px.value = ((e.clientX - r.left) / r.width - 0.5) * 2
  py.value = ((e.clientY - r.top) / r.height - 0.5) * 2
}
function onLeave() { px.value = 0; py.value = 0 }

function layerStyle(depth: number) {
  const max = 38
  return { transform: `scale(1.14) translate(${-px.value * depth * max}px, ${-py.value * depth * max}px)` }
}

function hotState(nodeId: string) {
  return {
    visible: game.nodesHere.some((n) => n.id === nodeId),
    done: !!game.resolved[nodeId],
  }
}

function onHot(h: Hotspot) {
  const st = hotState(h.nodeId)
  if (!st.visible) return
  const node = NODES[h.nodeId]
  if (st.done && node.type !== 'npc') return
  // киношный «наезд» к объекту
  if (layersRef.value && !reduce) {
    gsap.fromTo(
      layersRef.value,
      { scale: 1 },
      {
        scale: 1.06, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.inOut',
        transformOrigin: `${h.x + h.w / 2}% ${h.y + h.h / 2}%`,
      },
    )
  }
  if (node.type === 'evidence') game.investigate(node.id)
  else if (node.type === 'puzzle') game.openPuzzle(node.id)
  else if (node.type === 'npc') game.openNpc(node.id)
}
</script>

<template>
  <div
    v-if="scene"
    ref="stageRef"
    class="stage"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <div ref="layersRef" class="layers">
      <div
        v-for="l in scene.layers"
        :key="l.id"
        class="layer"
        :class="{ 'layer-fog': l.id === 'fog', 'layer-light': l.id === 'light' }"
        :style="l.id === 'fog' ? undefined : layerStyle(l.depth)"
      >
        <div v-if="l.svg" class="layer-svg" v-html="l.svg"></div>
        <img v-else :src="l.img" alt="" />
      </div>
    </div>

    <button
      v-for="h in scene.hotspots"
      v-show="hotState(h.nodeId).visible"
      :key="h.nodeId"
      class="hotspot"
      :class="{ done: hotState(h.nodeId).done }"
      :style="{ left: h.x + '%', top: h.y + '%', width: h.w + '%', height: h.h + '%' }"
      @pointerenter="hoverId = h.nodeId"
      @pointerleave="hoverId = null"
      @click="onHot(h)"
    >
      <span class="hot-glow"></span>
      <span v-if="!hotState(h.nodeId).done" class="hot-pin"></span>
      <span class="hot-label">{{ hotState(h.nodeId).done ? '✓ ' + h.label : h.label }}</span>
    </button>
  </div>
</template>
