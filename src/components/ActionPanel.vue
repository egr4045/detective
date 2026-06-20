<script setup lang="ts">
import { useGameStore } from '../stores/game'

const store = useGameStore()
const emit = defineEmits(['open-notebook', 'search-room', 'roll-d20'])
</script>

<template>
  <div class="flex items-end gap-6">
    <!-- Кнопка Осмотр -->
    <button 
      @click="emit('search-room')"
      :disabled="store.isDead"
      class="relative w-24 h-24 rounded-full bg-stone-900 border-4 border-amber-700 text-amber-500 font-serif tracking-tight text-[10px] uppercase hover:bg-stone-800 hover:border-amber-500 transition-all duration-300 flex items-center justify-center text-center leading-tight shadow-[0_0_15px_rgba(180,83,9,0.3)] z-10 disabled:opacity-50"
    >
      ОСМОТРЕТЬ<br>КОМНАТУ
    </button>

    <!-- Кнопка Бросок Кубика -->
    <button 
      @click="emit('roll-d20')"
      :disabled="store.isDead"
      class="relative w-24 h-24 rounded-full bg-stone-900 border-4 border-red-900 text-red-500 font-serif tracking-widest text-sm hover:bg-stone-800 hover:text-red-400 hover:border-red-700 transition-all duration-300 flex items-center justify-center z-10 disabled:opacity-50"
    >
      БРОСИТЬ D20
    </button>

    <!-- Кнопка БЛОКНОТ -->
    <button 
      @click="emit('open-notebook')"
      :disabled="store.isDead"
      class="relative w-24 h-24 rounded-full bg-stone-900 border-4 border-stone-600 text-stone-300 font-serif tracking-widest text-sm hover:bg-stone-800 hover:text-stone-100 transition-all duration-300 flex items-center justify-center z-10 disabled:opacity-50"
    >
      БЛОКНОТ
    </button>
  </div>
</template>
