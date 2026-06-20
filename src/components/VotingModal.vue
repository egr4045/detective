<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'

const store = useGameStore()

const handleVote = (targetId: string) => {
  store.voteFor(targetId)
}

const handleSkip = () => {
  store.voteFor('skip')
}

const statusText = computed(() => {
  if (store.phase === 'MEETING') return `ОБСУЖДЕНИЕ: ${store.phaseTimeLeft} сек`
  if (store.phase === 'VOTING') return `ГОЛОСОВАНИЕ: ${store.phaseTimeLeft} сек`
  if (store.phase === 'RESULTS') return `РЕЗУЛЬТАТЫ: ${store.phaseTimeLeft} сек`
  return ''
})

const myVote = computed(() => store.votes[store.currentPlayer.id])
const isDead = computed(() => store.me?.isDead)

const reportedPlayer = computed(() => {
  if (!store.reportedBodyId) return null
  return store.players.find(p => p.id === store.reportedBodyId)
})
</script>

<template>
  <div class="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center py-6 font-serif overflow-y-auto">
    <!-- Заголовок -->
    <h1 class="text-4xl text-amber-600 tracking-[0.3em] uppercase drop-shadow-[0_0_15px_rgba(217,119,6,0.8)] mb-2 animate-pulse flex-shrink-0">
      ЭКСТРЕННОЕ СОБРАНИЕ
    </h1>
    <h2 class="text-2xl text-stone-300 tracking-widest mb-6 border-b border-stone-700 pb-4 w-full text-center flex-shrink-0">
      {{ statusText }}
    </h2>

    <!-- Блокнот убитого (если есть) -->
    <div v-if="reportedPlayer" class="w-full max-w-5xl mb-6 flex justify-center flex-shrink-0">
      <div class="bg-[#d7c9ad] p-4 border-2 border-stone-800 flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
        <h3 class="font-serif text-stone-900 tracking-widest text-sm mb-2 font-bold">НАЙДЕН БЛОКНОТ: {{ reportedPlayer.name }}</h3>
        <div class="w-[400px] h-[266px] bg-[#e5d8bc] border border-stone-500 relative">
           <div class="absolute inset-0 opacity-20 pointer-events-none" style="background-image: linear-gradient(transparent 95%, #475569 100%); background-size: 100% 20px;"></div>
           <img v-if="reportedPlayer.notebookData" :src="reportedPlayer.notebookData" class="absolute inset-0 w-full h-full object-contain mix-blend-multiply" />
           <div v-else class="absolute inset-0 flex items-center justify-center text-stone-600/50 font-serif italic text-xl">Записей нет</div>
        </div>
      </div>
    </div>

    <!-- Сетка игроков -->
    <div class="grid grid-cols-3 lg:grid-cols-5 gap-4 w-full max-w-6xl flex-shrink-0">
      <div 
        v-for="player in store.players" 
        :key="player.id"
        class="relative bg-stone-900 border-2 p-3 flex flex-col items-center justify-between group transition-all"
        :class="{
          'border-red-900 opacity-50 grayscale': player.isDead,
          'border-amber-600 shadow-[0_0_20px_rgba(217,119,6,0.3)]': !player.isDead && store.votes[player.id],
          'border-stone-700 hover:border-stone-500': !player.isDead && !store.votes[player.id]
        }"
      >
        <img :src="player.avatar" class="w-16 h-16 object-cover border border-stone-800 mb-2 pointer-events-none" :class="{'grayscale': player.isDead}" />
        
        <div class="text-center w-full">
          <div class="text-stone-300 text-sm uppercase tracking-wider truncate mb-2">{{ player.name }}</div>
          
          <!-- Кнопка голосования -->
          <button 
            v-if="store.phase === 'VOTING' && !player.isDead && !isDead && !myVote"
            @click="handleVote(player.id)"
            class="w-full py-1 bg-red-900/50 hover:bg-red-800 text-red-200 text-xs tracking-widest transition-colors border border-red-900"
          >
            ГОЛОСОВАТЬ
          </button>

          <!-- Индикатор если мертв -->
          <div v-if="player.isDead" class="text-red-700 text-sm font-bold tracking-widest">
            МЁРТВ
          </div>

          <!-- Результаты голосования -->
          <div v-if="store.phase === 'RESULTS' && !player.isDead" class="mt-2 flex flex-wrap gap-1 justify-center">
            <span v-for="(votedFor, voterId) in store.votes" :key="voterId">
              <span v-if="votedFor === player.id" class="w-2 h-2 bg-amber-600 rounded-full inline-block"></span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Кнопка Пропуска -->
    <div class="mt-8 flex flex-col items-center gap-4 w-full max-w-5xl flex-shrink-0">
      <button 
        v-if="store.phase === 'VOTING' && !isDead && !myVote"
        @click="handleSkip"
        class="px-8 py-3 bg-stone-800 border border-stone-600 text-stone-300 text-sm tracking-widest uppercase hover:bg-stone-700 transition-colors"
      >
        ПРОПУСТИТЬ ГОЛОСОВАНИЕ
      </button>

      <div v-if="store.phase === 'RESULTS'" class="text-stone-400 text-sm tracking-widest">
        Пропустили: {{ Object.values(store.votes).filter(v => v === 'skip').length }}
      </div>
    </div>
  </div>
</template>
