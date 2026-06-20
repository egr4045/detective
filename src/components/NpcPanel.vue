<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore } from '../stores/game'
import npcData from '../data/npcs.json'

const store = useGameStore()
const npcs = ref(npcData)
const selectedNpcId = ref<string | null>(null)

const selectedNpc = computed(() => npcs.value.find(n => n.id === selectedNpcId.value))

const currentNote = computed({
  get: () => selectedNpcId.value ? store.gmNotes[selectedNpcId.value] || '' : '',
  set: (val) => {
    if (selectedNpcId.value) store.saveGmNote(selectedNpcId.value, val)
  }
})
</script>

<template>
  <div class="flex h-full text-stone-300 font-sans overflow-hidden">
    <!-- Список NPC -->
    <div class="w-64 border-r border-stone-800 bg-stone-950 overflow-y-auto">
      <div 
        v-for="npc in npcs" 
        :key="npc.id"
        @click="selectedNpcId = npc.id"
        class="p-4 border-b border-stone-900 cursor-pointer hover:bg-stone-900 transition-colors"
        :class="{'bg-stone-800 border-amber-900/50': selectedNpcId === npc.id}"
      >
        <div class="font-bold text-sm tracking-widest text-amber-500 uppercase">{{ npc.name }}</div>
        <div class="text-xs text-stone-500 mt-1">{{ npc.role }}</div>
      </div>
    </div>

    <!-- Детали NPC -->
    <div class="flex-1 flex flex-col bg-stone-900 overflow-hidden" v-if="selectedNpc">
      
      <!-- Верхний блок: Секрет -->
      <div class="p-6 border-b border-stone-800 shrink-0">
        <h2 class="text-2xl font-serif text-amber-600 mb-2">{{ selectedNpc.name }}</h2>
        <div class="bg-red-950/30 border border-red-900/50 p-4 rounded-sm">
          <span class="text-red-500 font-bold uppercase tracking-widest text-xs block mb-1">СЕКРЕТ / МОТИВ</span>
          <p class="text-red-200 text-sm leading-relaxed">{{ selectedNpc.secret }}</p>
        </div>
      </div>

      <!-- Центральный блок: Таймлайн и Стадии (scrollable) -->
      <div class="flex-1 overflow-y-auto p-6 custom-scrollbar flex flex-col gap-8">
        
        <!-- Таймлайн -->
        <section>
          <h3 class="text-amber-700 font-bold tracking-widest uppercase text-xs border-b border-stone-800 pb-2 mb-4">Полный Таймлайн</h3>
          <div class="space-y-3">
            <div v-for="(item, idx) in selectedNpc.timeline" :key="idx" class="flex gap-4">
              <div class="w-24 text-stone-500 text-xs font-mono shrink-0 pt-1">{{ item.time }}</div>
              <div class="text-stone-300 text-sm leading-relaxed">{{ item.action }}</div>
            </div>
          </div>
        </section>

        <!-- Фазы допроса -->
        <section>
          <h3 class="text-amber-700 font-bold tracking-widest uppercase text-xs border-b border-stone-800 pb-2 mb-4">Стадии Допроса (Отмазки)</h3>
          <div class="space-y-4">
            <div v-for="stage in selectedNpc.interrogation_stages" :key="stage.stage" class="bg-stone-950 border border-stone-800 p-4 relative">
              <div class="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-amber-900 text-amber-100 flex items-center justify-center text-xs font-bold ring-4 ring-stone-900">
                {{ stage.stage }}
              </div>
              <p class="text-stone-300 italic text-sm mb-3 ml-2">«{{ stage.statement }}»</p>
              <div class="text-xs text-stone-500 bg-stone-900 p-2 border-l-2 border-amber-700 ml-2">
                <span class="uppercase tracking-widest font-bold text-amber-700 mr-2">Условие перехода:</span>
                {{ stage.unlocked_by }}
              </div>
            </div>
          </div>
        </section>

      </div>

      <!-- Нижний блок: Заметки GM (fixed at bottom) -->
      <div class="h-48 border-t border-stone-800 bg-stone-950 p-4 flex flex-col shrink-0">
        <label class="text-amber-600 font-bold tracking-widest uppercase text-xs mb-2">Заметки Мастера (О чем игроки уже догадались?)</label>
        <textarea 
          v-model="currentNote"
          class="flex-1 bg-stone-900 border border-stone-800 text-stone-300 p-3 text-sm focus:outline-none focus:border-amber-700 custom-scrollbar resize-none"
          placeholder="Напиши сюда, какие улики против этого персонажа игроки уже нашли..."
        ></textarea>
      </div>

    </div>

    <!-- Заглушка, если никто не выбран -->
    <div class="flex-1 flex items-center justify-center text-stone-600 italic text-sm" v-else>
      Выберите персонажа из списка слева
    </div>

  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #44403c;
  border-radius: 3px;
}
</style>
