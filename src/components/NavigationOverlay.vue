<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'

const props = defineProps<{ connectedRooms: string[] }>()
const store = useGameStore()

const roomNames = computed(() => {
  return props.connectedRooms.map(id => {
    const r = store.rooms.find(room => room.id === id)
    return { id, name: r?.name || id }
  })
})

const goToRoom = (id: string) => {
  store.goToRoom(id)
}
</script>

<template>
  <div class="flex flex-col gap-3 backdrop-blur-md bg-black/30 p-4 border-l-2 border-stone-800 pointer-events-auto">
    <h3 class="text-stone-500 font-serif tracking-widest text-xs mb-2 border-b border-stone-800 pb-2">ПЕРЕХОДЫ</h3>
    
    <button 
      v-for="room in roomNames" 
      :key="room.id"
      @click="goToRoom(room.id)"
      class="text-left px-4 py-3 border border-transparent hover:border-stone-600 hover:text-amber-100 transition-all text-stone-400 font-serif bg-black/40 hover:bg-black/80 flex items-center gap-3 group"
    >
      <span class="opacity-0 group-hover:opacity-100 transition-opacity text-amber-700">▸</span>
      {{ room.name }}
    </button>
  </div>
</template>
