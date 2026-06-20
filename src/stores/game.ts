import { defineStore } from 'pinia'
import evidenceData from '../data/evidence.json'

export interface Hotspot {
  id: string
  type: 'transition' | 'evidence'
  x: number
  y: number
  width: number
  height: number
  targetRoomId?: string
  evidenceId?: string
}

export interface Evidence {
  id: string
  name: string
  description: string
  type: 'plot' | 'fake' | 'atmosphere'
  isHidden: boolean
}

export interface Room {
  id: string
  name: string
  bgImage: string
  connectedRooms: string[]
  evidence: Evidence[]
  hotspots?: Hotspot[]
  x?: number // For minimap
  y?: number // For minimap
}

export interface Player {
  id: string
  name: string
  avatar: string
  roomId: string | null
  isSpeaking: boolean
  hasVideo: boolean
  isDead: boolean
  notebookData?: string
  isMovingTo?: string
  stress: number
}

// Load evidence from JSON into rooms
const loadRoomsWithEvidence = () => {
  const rooms: Room[] = [
    { id: 'hall', name: 'Главный Холл', bgImage: '/assets/rooms/hall.jpg', connectedRooms: ['library', 'kitchen', 'dining', 'study', 'conservatory', 'bedroom'], x: 50, y: 50, evidence: [] },
    { id: 'library', name: 'Библиотека', bgImage: '/assets/rooms/library.jpg', connectedRooms: ['hall', 'study'], x: 25, y: 50, evidence: [] },
    { id: 'kitchen', name: 'Кухня', bgImage: '/assets/rooms/kitchen.jpg', connectedRooms: ['hall', 'dining', 'basement'], x: 75, y: 50, evidence: [] },
    { id: 'dining', name: 'Столовая', bgImage: '/assets/rooms/dining.jpg', connectedRooms: ['hall', 'kitchen'], x: 75, y: 30, evidence: [] },
    { id: 'study', name: 'Кабинет', bgImage: '/assets/rooms/study.jpg', connectedRooms: ['hall', 'library'], x: 25, y: 30, evidence: [] },
    { id: 'bedroom', name: 'Спальня', bgImage: '/assets/rooms/bedroom.jpg', connectedRooms: ['hall', 'bathroom', 'attic'], x: 50, y: 25, evidence: [] },
    { id: 'bathroom', name: 'Ванная', bgImage: '/assets/rooms/bathroom.jpg', connectedRooms: ['bedroom'], x: 35, y: 15, evidence: [] },
    { id: 'attic', name: 'Чердак', bgImage: '/assets/rooms/attic.jpg', connectedRooms: ['bedroom'], x: 65, y: 15, evidence: [] },
    { id: 'basement', name: 'Подвал', bgImage: '/assets/rooms/basement.jpg', connectedRooms: ['kitchen', 'cellar'], x: 85, y: 70, evidence: [] },
    { id: 'cellar', name: 'Винный погреб', bgImage: '/assets/rooms/cellar.jpg', connectedRooms: ['basement'], x: 85, y: 85, evidence: [] },
    { id: 'conservatory', name: 'Оранжерея', bgImage: '/assets/rooms/conservatory.jpg', connectedRooms: ['hall', 'garden'], x: 50, y: 75, evidence: [] },
    { id: 'garden', name: 'Сад', bgImage: '/assets/rooms/garden.jpg', connectedRooms: ['conservatory'], x: 50, y: 90, evidence: [] },
    { id: 'billiard', name: 'Бильярдная', bgImage: '/assets/rooms/billiard.jpg', connectedRooms: ['library'], x: 15, y: 70, evidence: [] },
    { id: 'garage', name: 'Гараж', bgImage: '/assets/rooms/garage.jpg', connectedRooms: ['kitchen'], x: 90, y: 50, evidence: [] }
  ]

  // Inject evidence
  rooms.forEach(room => {
    if (evidenceData[room.id as keyof typeof evidenceData]) {
      room.evidence = [...evidenceData[room.id as keyof typeof evidenceData]] as Evidence[]
    }
  })

  return rooms
}

export const useGameStore = defineStore('game', {
  state: () => ({
    currentPlayer: {
      id: 'p1',
    },
    currentRoomId: 'hall',
    movingProgress: 0,
    isSearching: false,
    searchProgress: 0,
    
    rooms: loadRoomsWithEvidence(),
    
    players: [
      { id: 'p1', name: 'Томас Уэйн', avatar: '/assets/ui/p1.png', roomId: 'hall', isSpeaking: false, hasVideo: true, isDead: false, stress: 0 },
      { id: 'p2', name: 'Элеонора', avatar: '/assets/ui/p2.png', roomId: 'hall', isSpeaking: false, hasVideo: false, isDead: false, stress: 0 },
      { id: 'p3', name: 'Виктор Франк', avatar: '/assets/ui/p3.png', roomId: 'library', isSpeaking: false, hasVideo: true, isDead: false, stress: 0 },
      { id: 'p4', name: 'Алиса Кларк', avatar: '/assets/ui/p2.png', roomId: 'kitchen', isSpeaking: false, hasVideo: true, isDead: false, stress: 0 },
      { id: 'p5', name: 'Альберт', avatar: '/assets/ui/p1.png', roomId: 'bedroom', isSpeaking: false, hasVideo: true, isDead: false, stress: 0 },
    ] as Player[],
    
    gmNotes: JSON.parse(localStorage.getItem('gmNotes') || '{}') as Record<string, string>,
  }),

  getters: {
    me: (state) => state.players.find(p => p.id === state.currentPlayer.id),
    currentRoom: (state) => state.rooms.find(r => r.id === state.currentRoomId),
    playersInCurrentRoom: (state) => state.players.filter(p => p.roomId === state.currentRoomId && p.id !== state.currentPlayer.id),
    incomingPlayers: (state) => state.players.filter(p => p.isMovingTo === state.currentRoomId && p.id !== state.currentPlayer.id),
    isDead: (state) => state.players.find(p => p.id === state.currentPlayer.id)?.isDead || false,
    visibleEvidenceInCurrentRoom: (state) => {
      const room = state.rooms.find(r => r.id === state.currentRoomId)
      return room ? room.evidence.filter(e => !e.isHidden) : []
    }
  },

  actions: {
    saveGmNote(npcId: string, note: string) {
      this.gmNotes[npcId] = note
      localStorage.setItem('gmNotes', JSON.stringify(this.gmNotes))
    },
    
    updateRoomBackground(roomId: string, newBgImage: string) {
      const room = this.rooms.find(r => r.id === roomId)
      if (room) {
        room.bgImage = newBgImage
      }
    },

    toggleEvidenceVisibility(roomId: string, evidenceId: string) {
      const room = this.rooms.find(r => r.id === roomId)
      if (room) {
        const ev = room.evidence.find(e => e.id === evidenceId)
        if (ev) {
          ev.isHidden = !ev.isHidden
        }
      }
    },

    addCustomEvidence(roomId: string, name: string, description: string) {
      const room = this.rooms.find(r => r.id === roomId)
      if (room) {
        room.evidence.push({
          id: 'custom_' + Date.now(),
          name,
          description,
          type: 'plot',
          isHidden: false
        })
      }
    },
    
    goToRoom(roomId: string) {
      const me = this.players.find(p => p.id === this.currentPlayer.id)
      if (me?.isDead || me?.isMovingTo || this.isSearching) return
      
      if (me) {
        me.isMovingTo = roomId
        me.roomId = null // Исчезаем из старой комнаты
      }
      
      this.movingProgress = 0
      
      const interval = setInterval(() => {
        this.movingProgress += 2
        if (this.movingProgress >= 100) {
          clearInterval(interval)
          if (me) {
            me.roomId = roomId
            me.isMovingTo = undefined
          }
          this.currentRoomId = roomId
          this.movingProgress = 0
        }
      }, 60) // Переход занимает 3 секунды
    },

    searchEvidence(): Promise<boolean> {
      return new Promise((resolve) => {
        if (this.isSearching || this.isDead) {
          resolve(false)
          return
        }
        
        this.isSearching = true
        this.searchProgress = 0
        
        const interval = setInterval(() => {
          this.searchProgress += 2.5
          if (this.searchProgress >= 100) {
            clearInterval(interval)
            this.isSearching = false
            this.searchProgress = 0
            resolve(true)
          }
        }, 50)
      })
    },
    
    saveHotspots(roomId: string, hotspots: Hotspot[]) {
      const room = this.rooms.find(r => r.id === roomId)
      if (room) {
        room.hotspots = hotspots
      }
    },
    
    saveRoomCoordinates(roomId: string, x: number, y: number) {
      const room = this.rooms.find(r => r.id === roomId)
      if (room) {
        room.x = x
        room.y = y
      }
    },
    
    toggleConnection(roomAId: string, roomBId: string) {
      const roomA = this.rooms.find(r => r.id === roomAId)
      const roomB = this.rooms.find(r => r.id === roomBId)
      if (!roomA || !roomB) return
      
      const aHasB = roomA.connectedRooms.includes(roomBId)
      
      if (aHasB) {
        roomA.connectedRooms = roomA.connectedRooms.filter(id => id !== roomBId)
        roomB.connectedRooms = roomB.connectedRooms.filter(id => id !== roomAId)
      } else {
        roomA.connectedRooms.push(roomBId)
        roomB.connectedRooms.push(roomAId)
      }
    },
    
    saveNotebook(data: string) {
      const me = this.players.find(p => p.id === this.currentPlayer.id)
      if (me) me.notebookData = data
    },
    
    // Simulating background events
    simulateWorld() {
      setInterval(() => {
        // Randomly move bots
        const aliveBots = this.players.filter(p => p.id !== this.currentPlayer.id && !p.isDead && !p.isMovingTo)
        aliveBots.forEach(bot => {
          if (Math.random() > 0.6 && bot.roomId) {
            const currentRoom = this.rooms.find(r => r.id === bot.roomId)
            if (currentRoom && currentRoom.connectedRooms.length > 0) {
              const nextRoom = currentRoom.connectedRooms[Math.floor(Math.random() * currentRoom.connectedRooms.length)]
              
              bot.isMovingTo = nextRoom
              bot.roomId = null // исчезаем из текущей
              
              setTimeout(() => {
                bot.roomId = nextRoom
                bot.isMovingTo = undefined
              }, 3000)
            }
          }
        })
      }, 5000)
    }
  }
})
