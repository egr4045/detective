<script setup lang="ts">
import type { Player } from '../stores/game'

defineProps<{ playersInRoom: Player[] }>()
</script>

<template>
  <div class="flex flex-col gap-4">
    <div 
      v-for="player in playersInRoom" 
      :key="player.id"
      class="relative w-56 h-40 bg-stone-900 border shadow-2xl overflow-hidden flex items-center justify-center group transition-colors duration-300"
      :class="player.isSpeaking ? 'border-amber-700/80 shadow-[0_0_15px_rgba(180,83,9,0.3)]' : 'border-stone-800'"
    >
      <!-- Имитация видеопотока -->
      <img 
        :src="player.avatar" 
        alt="avatar" 
        class="absolute inset-0 w-full h-full object-cover opacity-50 grayscale contrast-125 group-hover:opacity-70 transition-opacity" 
      />
      <div class="absolute inset-0 bg-stone-900/20 mix-blend-multiply"></div>
      
      <!-- Плашка с именем -->
      <div class="absolute bottom-2 left-2 right-2 bg-black/80 px-3 py-1.5 text-xs text-stone-300 flex items-center justify-between border border-stone-800 backdrop-blur-sm">
        <span class="truncate pr-2 uppercase tracking-wider">{{ player.name }}</span>
        <div class="flex items-center gap-2">
          <span v-if="!player.hasVideo" class="text-red-900 text-[9px] border border-red-900 px-1 rounded">NO CAM</span>
          <span 
            class="w-2 h-2 rounded-full transition-all duration-200"
            :class="player.isSpeaking ? 'bg-amber-600 shadow-[0_0_5px_#d97706]' : 'bg-stone-700'"
          ></span>
        </div>
      </div>
    </div>
  </div>
</template>
