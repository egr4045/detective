<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore, type Hotspot } from '../stores/game'
import NavigationOverlay from './NavigationOverlay.vue'
import VideoGrid from './VideoGrid.vue'
import ActionPanel from './ActionPanel.vue'
import EvidenceModal from './EvidenceModal.vue'
import MiniMap from './MiniMap.vue'
import VotingModal from './VotingModal.vue'
import NotebookModal from './NotebookModal.vue'

const store = useGameStore()
const router = useRouter()

onMounted(() => {
  store.simulateWorld() // запускаем ботов
})

const showEvidenceModal = ref(false)
const selectedEvidence = ref<any>(null)

const handleHotspotClick = (hs: Hotspot) => {
  if (hs.type === 'transition' && hs.targetRoomId) {
    store.goToRoom(hs.targetRoomId)
  }
}

const handleEvidenceClick = (ev: any) => {
  selectedEvidence.value = ev
  showEvidenceModal.value = true
}

const handleSearchRoom = () => {
  alert('Скажи Призраку (ГМ), что именно ты хочешь осмотреть. Мастер решит, нужно ли бросать кубик, и назначит сложность (DC).')
}

const handleRollD20 = () => {
  const result = Math.floor(Math.random() * 20) + 1
  alert(`Вы бросили D20!\n\nРезультат: ${result}`)
}

// Notebook logic
const showMyNotebook = ref(false)

const handleOpenNotebook = () => {
  showMyNotebook.value = true
}

const handleSaveNotebook = (data: string) => {
  store.saveNotebook(data)
  showMyNotebook.value = false
}
</script>

<template>
  <div class="relative w-full h-screen bg-black overflow-hidden font-serif select-none">

    <!-- Фон комнаты с эффектами нуара -->
    <div 
      class="absolute inset-0 bg-cover bg-center transition-all duration-1000 grayscale-[0.7] sepia-[0.4]"
      :style="{ backgroundImage: `url(${store.currentRoom?.bgImage})` }"
    >
      <div class="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/80 pointer-events-none"></div>
      
      <!-- Интерактивные зоны (Двери) -->
      <div 
        v-for="hs in store.currentRoom?.hotspots?.filter(h => h.type === 'transition')" 
        :key="hs.id"
        @click="handleHotspotClick(hs)"
        class="absolute cursor-pointer transition-colors hover:bg-amber-500/10 hover:shadow-[0_0_30px_rgba(217,119,6,0.2)]"
        :style="{ left: hs.x + '%', top: hs.y + '%', width: hs.width + '%', height: hs.height + '%' }"
      ></div>

      <!-- Рендер найденных (видимых) улик -->
      <div 
        v-for="(ev, index) in store.visibleEvidenceInCurrentRoom" 
        :key="ev.id"
        @click="handleEvidenceClick(ev)"
        class="absolute cursor-pointer animate-pulse z-20 flex flex-col items-center justify-center pointer-events-auto"
        :style="{ left: (30 + index * 15) + '%', top: '60%' }"
      >
        <div class="w-8 h-8 rounded-full bg-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.8)] border-2 border-amber-300 flex items-center justify-center">
          <span class="text-xl">🔍</span>
        </div>
        <div class="mt-2 text-xs text-amber-200 font-bold uppercase tracking-widest bg-black/60 px-2 py-1 rounded">
          {{ ev.name }}
        </div>
      </div>
    </div>

    <!-- UI Слой -->
    <div class="relative z-10 w-full h-full flex flex-col p-6 pointer-events-none">
      
      <!-- Верхняя панель (Инфо) -->
      <div v-if="store.incomingPlayers.length > 0" class="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-900/80 text-white px-6 py-2 font-serif text-sm tracking-widest animate-pulse border border-red-500 shadow-xl pointer-events-auto">
        СЛЫШНЫ ШАГИ (Кто-то приближается...)
      </div>

      <div class="flex justify-between items-start pointer-events-auto">
        <div>
          <h1 class="text-4xl tracking-widest uppercase text-amber-100/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            {{ store.currentRoom?.name }}
          </h1>
          <p class="text-stone-400 mt-1 italic opacity-70">19:43, Дождь не прекращается...</p>
        </div>
      </div>

      <!-- Центральная часть (Навигация и Звонки) -->
      <div class="flex-1 flex justify-between items-center mt-8">
        <div class="w-1/4 pointer-events-auto flex flex-col gap-6">
          <NavigationOverlay :connected-rooms="store.currentRoom?.connectedRooms || []" />
        </div>
        
        <VideoGrid :players-in-room="store.playersInCurrentRoom" class="pointer-events-auto" />
      </div>

      <!-- Нижняя панель (Действия) -->
      <div class="mt-4 pb-8 flex justify-center pointer-events-auto">
        <ActionPanel 
          @open-notebook="handleOpenNotebook"
          @search-room="handleSearchRoom"
          @roll-d20="handleRollD20"
        />
      </div>
      
      <!-- Глобальный прогресс бар для поиска улик -->
      <div v-if="store.isSearching" class="absolute bottom-1/4 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none">
        <span class="text-stone-300 font-serif tracking-[0.3em] uppercase text-sm drop-shadow-md">Осмотр места...</span>
        <div class="w-80 h-1 bg-stone-900 border-x border-stone-700 overflow-hidden">
          <div class="h-full bg-amber-700/80 transition-all duration-75 shadow-[0_0_10px_rgba(180,83,9,0.8)]" :style="{ width: `${store.searchProgress}%` }"></div>
        </div>
      </div>
    </div>

    <!-- Кнопка Админки -->
    <button 
      @click="router.push('/admin')"
      class="absolute top-4 right-4 bg-stone-800 text-stone-400 border border-stone-600 px-3 py-1 text-xs tracking-widest hover:text-white hover:bg-stone-700 pointer-events-auto z-50"
    >
      РЕДАКТОР КОМНАТ
    </button>

    <!-- Модалка Улики -->
    <Transition name="fade">
      <EvidenceModal 
        v-if="showEvidenceModal"
        :evidence="selectedEvidence"
        @close="showEvidenceModal = false"
        class="pointer-events-auto z-50"
      />
    </Transition>

    <!-- Transition Overlay -->
    <div v-if="store.me?.isMovingTo" class="absolute inset-0 z-40 bg-black flex flex-col items-center justify-center pointer-events-auto">
      <div class="text-stone-500 font-serif tracking-[0.3em] uppercase mb-4 text-xl">Переход в другую комнату...</div>
      <!-- progress bar -->
      <div class="w-96 h-1 bg-stone-900 overflow-hidden">
        <div class="h-full bg-amber-700 transition-all duration-75 ease-linear shadow-[0_0_15px_rgba(180,83,9,0.8)]" :style="{ width: `${store.movingProgress}%` }"></div>
      </div>
    </div>

    <!-- Модалка Блокнота -->
    <Transition name="fade">
      <NotebookModal 
        v-if="showMyNotebook"
        :initial-data="store.me?.notebookData"
        @save="handleSaveNotebook"
        @close="showMyNotebook = false"
        class="pointer-events-auto"
      />
    </Transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.5s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
