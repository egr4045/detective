<script setup lang="ts">
import { computed } from 'vue'
import { useGameStore } from '../stores/game'

const store = useGameStore()


const isDead = computed(() => store.me?.isDead)

const goToRoom = (id: string) => {
  store.goToRoom(id)
}
</script>

<template>
  <div class="relative w-full aspect-video bg-stone-900 border-2 border-stone-800 shadow-2xl overflow-hidden select-none">
    
    <!-- Подложка чертежа -->
    <div class="absolute inset-0 bg-cover bg-center opacity-40 pointer-events-none" style="background-image: url('/assets/ui/map_blueprint.png');"></div>
    <div class="absolute inset-0 bg-stone-900/40 pointer-events-none mix-blend-multiply"></div>

    <!-- Линии связи между комнатами (SVG) -->
    <svg class="absolute inset-0 w-full h-full pointer-events-none opacity-30">
      <template v-for="room in store.rooms" :key="'lines-'+room.id">
        <line 
          v-for="targetId in room.connectedRooms" 
          :key="room.id + '-' + targetId"
          :x1="(room.x || 50) + '%'" 
          :y1="(room.y || 50) + '%'" 
          :x2="(store.rooms.find(r => r.id === targetId)?.x || 50) + '%'" 
          :y2="(store.rooms.find(r => r.id === targetId)?.y || 50) + '%'" 
          stroke="#b45309" stroke-width="2" stroke-dasharray="4"
        />
      </template>
    </svg>
    
    <h3 class="absolute top-4 left-4 text-stone-500 font-serif tracking-widest text-xs z-10">ПЛАН ОСОБНЯКА</h3>
    
    <div class="relative w-full h-full">
      <div 
        v-for="room in store.rooms" 
        :key="room.id"
        class="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
        :style="{ left: `${room.x}%`, top: `${room.y}%` }"
      >
        <!-- Линии связей (упрощенно) -->
        
        <!-- Сама комната -->
        <div
          class="w-4 h-4 rounded-full border-2 transition-all duration-300 relative group flex items-center justify-center"
          :class="{
            'bg-amber-600 border-amber-400 shadow-[0_0_10px_#d97706] scale-125 z-10': store.currentRoomId === room.id,
            'bg-stone-800 border-stone-600': store.currentRoomId !== room.id,
          }"
        >
          <!-- Иконка игроков в комнате -->
          <span v-if="store.players.some(p => p.roomId === room.id && !p.isDead && p.id !== store.currentPlayer.id)" class="absolute -top-1 -right-1 w-2 h-2 bg-red-600 rounded-full animate-ping"></span>
          
          <span class="absolute top-full mt-1 text-[10px] text-stone-400 font-serif whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 px-1 rounded z-20">
            {{ room.name }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
