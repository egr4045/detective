<script setup lang="ts">
import { ref, computed } from 'vue'
import { useGameStore, type Hotspot } from '../stores/game'
import MiniMap from './MiniMap.vue'
import NpcPanel from './NpcPanel.vue'

const store = useGameStore()
const editorMode = ref<'room' | 'map' | 'npc' | 'reality' | 'evidence'>('room')
const selectedRoomId = ref(store.currentRoomId) // используем текущую комнату по умолчанию

const currentRoom = computed(() => store.rooms.find(r => r.id === selectedRoomId.value))

const hotspots = ref<Hotspot[]>([])

const loadHotspots = () => {
  if (currentRoom.value) {
    store.currentRoomId = currentRoom.value.id // Обновляем в сторе, чтобы мини-карта подсветила
    // Копируем, чтобы не мутировать стейт напрямую до сохранения
    hotspots.value = JSON.parse(JSON.stringify(currentRoom.value.hotspots || []))
  }
}

// Загружаем при первом открытии
loadHotspots()

// ---- Логика Редактора Комнаты (Hotspots) ----
const selectedHotspotId = ref<string | null>(null)

// Логика рисования (Drag)
const container = ref<HTMLElement | null>(null)
let isDragging = false
let startX = 0
let startY = 0

const generateId = () => Math.random().toString(36).substr(2, 9)

const onMouseDown = (e: MouseEvent) => {
  if (!container.value || e.target !== container.value && !(e.target as HTMLElement).classList.contains('hotspot-overlay')) return
  
  isDragging = true
  const rect = container.value.getBoundingClientRect()
  startX = ((e.clientX - rect.left) / rect.width) * 100
  startY = ((e.clientY - rect.top) / rect.height) * 100
  
  const newHotspot: Hotspot = {
    id: generateId(),
    type: 'transition',
    x: startX,
    y: startY,
    width: 0,
    height: 0,
  }
  hotspots.value.push(newHotspot)
  selectedHotspotId.value = newHotspot.id
}

const onMouseMove = (e: MouseEvent) => {
  if (!isDragging || !container.value || !selectedHotspotId.value) return
  
  const rect = container.value.getBoundingClientRect()
  const currentX = ((e.clientX - rect.left) / rect.width) * 100
  const currentY = ((e.clientY - rect.top) / rect.height) * 100
  
  const hs = hotspots.value.find(h => h.id === selectedHotspotId.value)
  if (hs) {
    hs.x = Math.min(startX, currentX)
    hs.y = Math.min(startY, currentY)
    hs.width = Math.abs(currentX - startX)
    hs.height = Math.abs(currentY - startY)
  }
}

const onMouseUp = () => {
  isDragging = false
  // Удаляем если слишком маленький
  const hs = hotspots.value.find(h => h.id === selectedHotspotId.value)
  if (hs && (hs.width < 1 || hs.height < 1)) {
    hotspots.value = hotspots.value.filter(h => h.id !== selectedHotspotId.value)
    selectedHotspotId.value = null
  }
}

const selectedHotspot = computed(() => hotspots.value.find(h => h.id === selectedHotspotId.value))

const deleteHotspot = (id: string) => {
  hotspots.value = hotspots.value.filter(h => h.id !== id)
  if (selectedHotspotId.value === id) selectedHotspotId.value = null
}

const saveHotspots = () => {
  if (currentRoom.value) {
    store.saveHotspots(currentRoom.value.id, hotspots.value)
    alert('Сохранено в памяти игры! (Для постоянного сохранения нажми "Экспорт JSON" и вставь в код)')
  }
}

const exportJSON = () => {
  const code = JSON.stringify(hotspots.value, null, 2)
  navigator.clipboard.writeText(`hotspots: ${code}`).then(() => {
    alert('Скопировано в буфер обмена! Вставь это в объект комнаты в game.ts')
  })
}

// ---- Логика Редактора Карты ----
const mapContainer = ref<HTMLElement | null>(null)
const draggingRoomId = ref<string | null>(null)

const onMapMouseDown = (roomId: string) => {
  draggingRoomId.value = roomId
}

const onMapMouseMove = (e: MouseEvent) => {
  if (!draggingRoomId.value || !mapContainer.value) return
  const rect = mapContainer.value.getBoundingClientRect()
  const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
  const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))
  
  store.saveRoomCoordinates(draggingRoomId.value, x, y)
}

const onMapMouseUp = () => {
  draggingRoomId.value = null
}

const exportMapJSON = () => {
  const code = JSON.stringify(store.rooms.map(r => ({ 
    id: r.id, 
    x: r.x, 
    y: r.y,
    connectedRooms: r.connectedRooms
  })), null, 2)
  navigator.clipboard.writeText(code).then(() => {
    alert('Координаты и связи скопированы! Обнови комнаты в game.ts.')
  })
}
// ---- Логика Редактора Реальности ----
const realityRoomId = ref(store.currentRoomId)
const newBgUrl = ref('')

const applyReality = () => {
  if (realityRoomId.value && newBgUrl.value) {
    store.updateRoomBackground(realityRoomId.value, newBgUrl.value)
    alert('Фон успешно изменен для всех!')
    newBgUrl.value = ''
  }
}

// ---- Логика добавления кастомной улики ----
const customEvName = ref('')
const customEvDesc = ref('')
const addEvidence = () => {
  if (currentRoom.value && customEvName.value && customEvDesc.value) {
    store.addCustomEvidence(currentRoom.value.id, customEvName.value, customEvDesc.value)
    customEvName.value = ''
    customEvDesc.value = ''
  }
}
</script>

<template>
  <div class="w-full h-screen bg-stone-900 text-stone-300 font-sans flex overflow-hidden">
    <!-- Левая панель инструментов (для всех кроме Досье) -->
    <div 
      v-if="editorMode !== 'npc'"
      class="w-80 bg-stone-950 border-r border-stone-800 flex flex-col p-4 shadow-2xl z-20 overflow-y-auto"
    >
      <h1 class="text-amber-500 text-2xl tracking-widest font-serif mb-6 uppercase flex items-center justify-between">
        <span>Админка</span>
        <button @click="$router.push('/')" class="text-xs border border-stone-700 bg-stone-800 hover:bg-stone-700 py-1 px-2">Игра →</button>
      </h1>

      <div class="flex flex-col gap-2 mb-6 border-b border-stone-800 pb-4">
        <div class="flex gap-2">
          <button @click="editorMode = 'room'" class="flex-1 py-2 text-[10px] uppercase tracking-widest font-bold" :class="editorMode === 'room' ? 'bg-amber-700 text-stone-900' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'">Зоны</button>
          <button @click="editorMode = 'map'" class="flex-1 py-2 text-[10px] uppercase tracking-widest font-bold" :class="editorMode === 'map' ? 'bg-amber-700 text-stone-900' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'">Карта</button>
        </div>
        <div class="flex gap-2">
          <button @click="editorMode = 'evidence'" class="flex-1 py-2 text-[10px] uppercase tracking-widest font-bold" :class="editorMode === 'evidence' ? 'bg-amber-700 text-stone-900' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'">Улики</button>
          <button @click="editorMode = 'reality'" class="flex-1 py-2 text-[10px] uppercase tracking-widest font-bold" :class="editorMode === 'reality' ? 'bg-amber-700 text-stone-900' : 'bg-stone-800 text-stone-400 hover:bg-stone-700'">Окружение</button>
        </div>
        <div class="flex gap-2">
          <button @click="editorMode = 'npc'" class="w-full py-2 text-[10px] uppercase tracking-widest font-bold bg-stone-800 text-stone-400 hover:bg-stone-700">Досье NPC</button>
        </div>
      </div>

      <div class="mb-6">
        <label class="block text-xs uppercase tracking-widest text-stone-500 mb-2">Выбрать комнату</label>
        <select 
          v-model="selectedRoomId" 
          @change="loadHotspots"
          class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200 focus:outline-none focus:border-amber-700"
        >
          <option v-for="room in store.rooms" :key="room.id" :value="room.id">
            {{ room.name }} ({{ room.id }})
          </option>
        </select>
      </div>

      <div v-if="editorMode === 'room'" class="mb-6 border-b border-stone-800 pb-6">
        <p class="text-sm text-stone-400 leading-relaxed">
          Кликни и потяни на картинке, чтобы создать зону.<br><br>Зоны могут быть переходами (двери) или местом поиска улик (шкафы, столы).
        </p>
      </div>

      <!-- Настройки выбранной зоны -->
      <div v-if="editorMode === 'room' && selectedHotspot" class="flex-1 flex flex-col gap-4">
        <h3 class="text-amber-600 font-bold tracking-widest uppercase text-sm border-b border-stone-800 pb-2">Настройки Зоны</h3>
        
        <div>
          <label class="block text-xs uppercase tracking-widest text-stone-500 mb-1">Тип зоны</label>
          <select v-model="selectedHotspot.type" class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200">
            <option value="transition">Переход (Дверь)</option>
            <option value="evidence">Улика (Поиск)</option>
          </select>
        </div>

        <div v-if="selectedHotspot.type === 'transition'">
          <label class="block text-xs uppercase tracking-widest text-stone-500 mb-1">Куда ведет переход?</label>
          <select v-model="selectedHotspot.targetRoomId" class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200">
            <option disabled value="">Выберите комнату...</option>
            <!-- Показываем все комнаты кроме текущей -->
            <option v-for="room in store.rooms.filter(r => r.id !== selectedRoomId)" :key="room.id" :value="room.id">
              {{ room.name }}
            </option>
          </select>
        </div>

        <div v-if="selectedHotspot.type === 'evidence'">
          <label class="block text-xs uppercase tracking-widest text-stone-500 mb-1">ID Улики</label>
          <input type="text" v-model="selectedHotspot.evidenceId" placeholder="например: ev1" class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200" />
        </div>

        <button @click="deleteHotspot(selectedHotspot.id)" class="mt-4 py-2 bg-red-900/40 text-red-400 border border-red-900/50 hover:bg-red-900/80 hover:text-red-200 transition-colors">
          УДАЛИТЬ ЗОНУ
        </button>
      </div>
      
      <div v-else-if="editorMode === 'room'" class="flex-1 flex items-center justify-center text-stone-600 italic text-sm text-center">
        Выберите зону на картинке для настройки
      </div>

      <div v-if="editorMode === 'room'" class="mt-4 flex flex-col gap-2">
        <button @click="saveHotspots" class="py-3 bg-amber-700 hover:bg-amber-600 text-stone-900 font-bold tracking-widest uppercase transition-colors">
          Применить
        </button>
        <button @click="exportJSON" class="py-3 bg-stone-800 hover:bg-stone-700 text-amber-500 font-bold tracking-widest uppercase border border-stone-700 transition-colors">
          Экспорт JSON
        </button>
      </div>

      <!-- Контролы режима карты -->
      <div v-if="editorMode === 'map'" class="flex-1 flex flex-col gap-4">
        <p class="text-xs text-stone-400 leading-relaxed mb-4">
          Перетаскивай комнаты (точки) на чертеже справа.
        </p>

        <div v-if="currentRoom" class="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <h3 class="text-amber-600 font-bold tracking-widest uppercase text-xs border-b border-stone-800 pb-2 mb-4">Связи (Двери)</h3>
          
          <div class="flex flex-col gap-2">
            <label 
              v-for="room in store.rooms.filter(r => r.id !== currentRoom.id)" 
              :key="room.id"
              class="flex items-center gap-3 cursor-pointer p-2 hover:bg-stone-900 border border-transparent hover:border-stone-800 transition-colors"
              @click.prevent="store.toggleConnection(currentRoom.id, room.id)"
            >
              <input 
                type="checkbox" 
                :checked="currentRoom.connectedRooms.includes(room.id)"
                class="accent-amber-700 w-4 h-4 pointer-events-none"
              >
              <span class="text-sm text-stone-300" :class="{'text-amber-500': currentRoom.connectedRooms.includes(room.id)}">
                {{ room.name }}
              </span>
            </label>
          </div>
        </div>

        <button @click="exportMapJSON" class="mt-4 py-3 bg-amber-700 hover:bg-amber-600 text-stone-900 font-bold tracking-widest uppercase transition-colors">
          Экспорт JSON Карты
        </button>
      </div>

      <!-- Контролы режима улик -->
      <div v-if="editorMode === 'evidence'" class="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2">
        <p class="text-xs text-stone-400 leading-relaxed mb-4">
          Управление уликами в выбранной комнате. Нажми на иконку глаза, чтобы показать улику игрокам.
        </p>

        <div v-if="currentRoom" class="space-y-4">
          <div 
            v-for="ev in currentRoom.evidence" 
            :key="ev.id"
            class="p-3 border flex flex-col gap-2 relative bg-stone-900"
            :class="ev.isHidden ? 'border-stone-800' : 'border-amber-700 shadow-[0_0_15px_rgba(180,83,9,0.3)]'"
          >
            <div class="flex justify-between items-start">
              <span class="text-sm font-bold text-stone-200">{{ ev.name }}</span>
              <button 
                @click="store.toggleEvidenceVisibility(currentRoom.id, ev.id)"
                class="text-xs px-2 py-1 rounded transition-colors uppercase tracking-widest font-bold"
                :class="ev.isHidden ? 'bg-stone-800 text-stone-500 hover:bg-stone-700 hover:text-stone-300' : 'bg-amber-600 text-stone-900 hover:bg-amber-500'"
              >
                {{ ev.isHidden ? 'Скрыто' : 'Видимо' }}
              </button>
            </div>
            <p class="text-xs text-stone-400 italic">{{ ev.description }}</p>
            <div class="text-[10px] uppercase text-stone-600 mt-1">Тип: {{ ev.type }}</div>
          </div>

          <div class="border-t border-stone-800 pt-4 mt-4">
            <h4 class="text-amber-600 font-bold tracking-widest uppercase text-[10px] mb-2">Создать кастомную улику</h4>
            <input type="text" v-model="customEvName" placeholder="Название..." class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200 text-xs mb-2" />
            <textarea v-model="customEvDesc" placeholder="Описание..." class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200 text-xs mb-2 resize-none custom-scrollbar h-20"></textarea>
            <button @click="addEvidence" class="w-full py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold text-xs uppercase tracking-widest border border-stone-700">
              Добавить в {{ currentRoom.name }}
            </button>
          </div>
        </div>
      </div>

      <!-- Контролы режима окружения (Reality Editor) -->
      <div v-if="editorMode === 'reality'" class="flex-1 flex flex-col gap-4">
        <p class="text-xs text-stone-400 leading-relaxed mb-4">
          Генерация и подмена фонов на лету. Вставь путь или URL картинки, чтобы подменить комнату.
        </p>

        <label class="block text-xs uppercase tracking-widest text-stone-500 mb-1 mt-2">Комната для подмены</label>
        <select 
          v-model="realityRoomId" 
          class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200"
        >
          <option v-for="room in store.rooms" :key="room.id" :value="room.id">
            {{ room.name }}
          </option>
        </select>

        <label class="block text-xs uppercase tracking-widest text-stone-500 mt-4 mb-1">URL Изображения / Ассета</label>
        <input 
          type="text" 
          v-model="newBgUrl" 
          placeholder="например: /assets/rooms/blood.jpg" 
          class="w-full bg-stone-900 border border-stone-700 p-2 text-stone-200" 
        />
        
        <div class="mt-4 flex flex-col gap-2">
          <button @click="applyReality" class="py-3 bg-red-900 hover:bg-red-800 text-stone-200 font-bold tracking-widest uppercase transition-colors border border-red-700">
            Изменить Фон
          </button>
        </div>
      </div>

      <!-- Мини-карта для удобства -->
      <div v-if="editorMode === 'room'" class="mt-6 border-t border-stone-800 pt-6">
        <h3 class="text-amber-600 font-bold tracking-widest uppercase text-xs mb-4">Ориентир (Карта Особняка)</h3>
        <div class="pointer-events-none transform scale-[0.8] origin-top-left -ml-4">
          <MiniMap />
        </div>
      </div>
    </div>

    <!-- Панель NPC / Досье -->
    <div v-if="editorMode === 'npc'" class="flex-1 flex flex-col bg-stone-950">
      <div class="p-4 bg-stone-900 border-b border-stone-800 flex items-center justify-between">
        <div class="flex gap-2">
          <button @click="editorMode = 'room'" class="py-2 px-4 text-xs uppercase tracking-widest font-bold bg-stone-800 text-stone-400 hover:bg-stone-700">← Назад в Редактор</button>
          <button @click="$router.push('/')" class="py-2 px-4 text-xs uppercase tracking-widest font-bold bg-stone-800 text-stone-400 hover:bg-stone-700 border border-stone-700">Перейти в Игру</button>
        </div>
        <div class="text-amber-500 text-xl tracking-widest font-serif uppercase">Пульт Мастера: Досье</div>
      </div>
      <div class="flex-1 overflow-hidden">
        <NpcPanel />
      </div>
    </div>

    <!-- Область редактирования (Картинка) -->
    <div v-else class="flex-1 bg-black relative flex items-center justify-center p-8 overflow-hidden select-none">
      
      <!-- РЕДАКТОР КОМНАТ / РЕАЛЬНОСТИ -->
      <div 
        v-if="(editorMode === 'room' || editorMode === 'reality') && currentRoom"
        ref="container"
        class="relative max-w-full max-h-full cursor-crosshair shadow-[0_0_50px_rgba(0,0,0,1)] ring-1 ring-stone-800"
        @mousedown="onMouseDown"
        @mousemove="onMouseMove"
        @mouseup="onMouseUp"
        @mouseleave="onMouseUp"
      >
        <img :src="currentRoom.bgImage" class="max-w-full max-h-full object-contain pointer-events-none" />
        
        <!-- Слой для захвата кликов поверх картинки -->
        <div class="absolute inset-0 hotspot-overlay"></div>

        <!-- Отрисовка зон -->
        <div 
          v-for="hs in hotspots" 
          :key="hs.id"
          @mousedown.stop="selectedHotspotId = hs.id"
          class="absolute border-2 transition-colors cursor-pointer group flex items-center justify-center backdrop-blur-sm"
          :class="{
            'border-amber-500 bg-amber-500/20 z-10': selectedHotspotId === hs.id,
            'border-stone-500 bg-stone-500/20 hover:bg-stone-500/40 hover:border-stone-300': selectedHotspotId !== hs.id
          }"
          :style="{
            left: `${hs.x}%`,
            top: `${hs.y}%`,
            width: `${hs.width}%`,
            height: `${hs.height}%`
          }"
        >
          <div class="bg-black/80 px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none">
            {{ hs.type === 'transition' ? `-> ${hs.targetRoomId || '?'}` : `Улика: ${hs.evidenceId || '?'}` }}
          </div>
        </div>
      </div>

      <!-- РЕДАКТОР КАРТЫ -->
      <div 
        v-else-if="editorMode === 'map'"
        ref="mapContainer"
        class="relative w-[1200px] max-w-full aspect-video bg-stone-900 border-2 border-stone-800 shadow-[0_0_50px_rgba(0,0,0,1)]"
        @mousemove="onMapMouseMove"
        @mouseup="onMapMouseUp"
        @mouseleave="onMapMouseUp"
      >
        <!-- Подложка чертежа -->
        <div class="absolute inset-0 bg-cover bg-center opacity-40 pointer-events-none" style="background-image: url('/assets/ui/map_blueprint.png');"></div>
        <div class="absolute inset-0 bg-stone-900/40 pointer-events-none mix-blend-multiply"></div>

        <!-- Линии связи -->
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

        <!-- Комнаты -->
        <div 
          v-for="room in store.rooms" 
          :key="room.id"
          @mousedown.stop="onMapMouseDown(room.id)"
          class="absolute w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-amber-900 bg-stone-950 flex items-center justify-center cursor-move transition-transform hover:scale-125 z-10"
          :class="{'border-amber-500 bg-amber-900 shadow-[0_0_15px_rgba(217,119,6,0.5)] z-20': draggingRoomId === room.id}"
          :style="{ left: `${room.x}%`, top: `${room.y}%` }"
        >
          <div class="absolute top-10 whitespace-nowrap px-2 py-1 bg-black/80 text-xs font-serif tracking-widest text-stone-300 border border-stone-800 pointer-events-none">
            {{ room.name }}
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
