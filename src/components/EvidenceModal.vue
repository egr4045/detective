<script setup lang="ts">
import { type Evidence } from '../stores/game'

const props = defineProps<{ evidence: Evidence }>()
const emit = defineEmits(['close'])
</script>

<template>
  <div class="fixed inset-0 flex items-center justify-center bg-black/90 backdrop-blur-md" @click.self="$emit('close')">
    <div class="relative w-full max-w-2xl min-h-[40vh] bg-[#d7c9ad] shadow-[0_0_50px_rgba(0,0,0,0.8)] p-12 border-8 border-double border-stone-800/80 transform rotate-[-1deg] flex flex-col">
      
      <!-- Текстура бумаги -->
      <div class="absolute inset-0 opacity-20 pointer-events-none mix-blend-multiply bg-cover bg-center" style="background-image: url('/assets/ui/paper-texture.png');"></div>
      <!-- Затемнение по краям -->
      <div class="absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.6)] pointer-events-none"></div>

      <button @click="$emit('close')" class="absolute top-4 right-6 text-stone-800/60 hover:text-stone-900 font-serif text-3xl transition-colors">✕</button>

      <h2 class="text-center font-serif text-4xl mb-8 text-stone-900 font-black uppercase tracking-[0.1em] border-b-4 border-stone-800 pb-6 opacity-90 relative z-10">
        {{ evidence.name }}
      </h2>

      <!-- Описание -->
      <div class="font-serif text-2xl leading-relaxed text-stone-800 relative z-10 flex-1">
        {{ evidence.description }}
      </div>

      <div class="mt-8 text-right text-sm text-stone-700 font-serif italic border-t border-stone-500 pt-4 opacity-80 relative z-10">
        Найдено при осмотре
      </div>
    </div>
  </div>
</template>
