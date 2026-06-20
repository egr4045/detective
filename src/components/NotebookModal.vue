<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useGameStore } from '../stores/game'

const props = defineProps<{ 
  initialData?: string, 
  readonly?: boolean, 
  title?: string 
}>()

const emit = defineEmits(['close', 'save'])
const store = useGameStore()

const canvas = ref<HTMLCanvasElement | null>(null)
const isDrawing = ref(false)
const ctx = ref<CanvasRenderingContext2D | null>(null)
const color = ref('#1c1917') // Темные чернила

onMounted(() => {
  if (!canvas.value) return
  ctx.value = canvas.value.getContext('2d')
  if (!ctx.value) return
  
  // Setup canvas
  canvas.value.width = 600
  canvas.value.height = 400
  
  ctx.value.lineJoin = 'round'
  ctx.value.lineCap = 'round'
  ctx.value.lineWidth = 3
  
  // Load initial data if exists
  if (props.initialData) {
    const img = new Image()
    img.onload = () => {
      ctx.value?.drawImage(img, 0, 0)
    }
    img.src = props.initialData
  }
})

const startDrawing = (e: MouseEvent | TouchEvent) => {
  if (props.readonly || !ctx.value || !canvas.value) return
  isDrawing.value = true
  draw(e)
}

const stopDrawing = () => {
  if (props.readonly) return
  isDrawing.value = false
  if (ctx.value) ctx.value.beginPath()
}

const draw = (e: MouseEvent | TouchEvent) => {
  if (!isDrawing.value || props.readonly || !ctx.value || !canvas.value) return
  
  const rect = canvas.value.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
  
  const x = clientX - rect.left
  const y = clientY - rect.top
  
  ctx.value.strokeStyle = color.value
  ctx.value.lineTo(x, y)
  ctx.value.stroke()
  ctx.value.beginPath()
  ctx.value.moveTo(x, y)
}

const clearCanvas = () => {
  if (props.readonly || !ctx.value || !canvas.value) return
  ctx.value.clearRect(0, 0, canvas.value.width, canvas.value.height)
}

const saveAndClose = () => {
  if (!props.readonly && canvas.value) {
    emit('save', canvas.value.toDataURL())
  } else {
    emit('close')
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" @click.self="saveAndClose">
    <div class="relative w-[700px] h-[600px] bg-[#d7c9ad] shadow-2xl p-8 border-4 border-double border-stone-800">
      <div class="absolute inset-0 opacity-10 pointer-events-none" style="background-image: url('/assets/ui/paper-texture.png'); background-size: cover;"></div>
      
      <div class="flex justify-between items-center border-b-2 border-stone-800 pb-4 mb-4">
        <h2 class="font-serif text-3xl text-stone-900 tracking-widest uppercase">{{ title || 'ВАШ БЛОКНОТ' }}</h2>
        <div class="flex gap-4" v-if="!readonly">
          <button @click="color = '#1c1917'" class="w-6 h-6 rounded-full bg-stone-900 border-2" :class="color === '#1c1917' ? 'border-amber-500' : 'border-transparent'"></button>
          <button @click="color = '#991b1b'" class="w-6 h-6 rounded-full bg-red-800 border-2" :class="color === '#991b1b' ? 'border-amber-500' : 'border-transparent'"></button>
          <button @click="clearCanvas" class="text-sm border border-stone-800 px-2 py-1 text-stone-800 hover:bg-stone-800 hover:text-stone-200 transition-colors">ОЧИСТИТЬ</button>
        </div>
        <button @click="saveAndClose" class="text-stone-800 hover:text-black font-bold text-2xl">✕</button>
      </div>

      <div class="relative w-full flex justify-center bg-[#e5d8bc] shadow-inner border border-stone-400">
        <!-- Сетка блокнота -->
        <div class="absolute inset-0 opacity-20 pointer-events-none" style="background-image: linear-gradient(transparent 95%, #475569 100%); background-size: 100% 30px;"></div>
        <canvas 
          ref="canvas" 
          class="relative z-10 cursor-crosshair touch-none"
          @mousedown="startDrawing"
          @mousemove="draw"
          @mouseup="stopDrawing"
          @mouseout="stopDrawing"
          @touchstart="startDrawing"
          @touchmove="draw"
          @touchend="stopDrawing"
        ></canvas>
      </div>

      <div class="mt-6 flex justify-end">
        <button @click="saveAndClose" class="px-8 py-2 bg-stone-800 text-stone-200 font-serif tracking-widest hover:bg-stone-900 transition-colors border border-stone-900">
          {{ readonly ? 'ЗАКРЫТЬ' : 'СОХРАНИТЬ' }}
        </button>
      </div>
    </div>
  </div>
</template>
