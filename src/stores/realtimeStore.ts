import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { realtimeService, TodoUpdate, UserPresence, CursorPosition } from '@/services/realtimeService'
import { useAuthStore } from './authStore'

export const useRealtimeStore = defineStore('realtime', () => {
  // State
  const isConnected = ref(false)
  const activeUsers = ref<UserPresence[]>([])
  const todoUpdates = ref<TodoUpdate[]>([])
  const cursors = ref<Map<string, CursorPosition>>(new Map())
  const typingUsers = ref<Set<string>>(new Set())

  // Getters
  const onlineCount = computed(() => activeUsers.value.length + 1)

  // Setup event listeners
  const setupEventListeners = () => {
    // Connection events
    realtimeService.on('connection', (data: any) => {
      isConnected.value = data.status === 'connected' || data.status === 'polling'
    })

    // Todo events
    realtimeService.on('todo:created', (data: TodoUpdate) => {
      todoUpdates.value.push(data)
    })

    realtimeService.on('todo:updated', (data: TodoUpdate) => {
      todoUpdates.value.push(data)
    })

    realtimeService.on('todo:deleted', (data: TodoUpdate) => {
      todoUpdates.value.push(data)
    })

    // User presence events
    realtimeService.on('user:joined', (data: UserPresence) => {
      activeUsers.value.push(data)
    })

    realtimeService.on('user:left', (data: UserPresence) => {
      activeUsers.value = activeUsers.value.filter(u => u.userId !== data.userId)
    })

    realtimeService.on('users:list', (data: UserPresence[]) => {
      activeUsers.value = data
    })

    // Cursor tracking
    realtimeService.on('cursor:move', (data: CursorPosition) => {
      cursors.value.set(data.userId, data)

      // Remove cursor after 3 seconds of inactivity
      setTimeout(() => {
        cursors.value.delete(data.userId)
      }, 3000)
    })

    // Typing indicators
    realtimeService.on('typing:start', (data: { userId: string; userName: string }) => {
      typingUsers.value.add(data.userId)
    })

    realtimeService.on('typing:stop', (data: { userId: string }) => {
      typingUsers.value.delete(data.userId)
    })
  }

  // Actions
  const connect = () => {
    realtimeService.connect()
  }

  const disconnect = () => {
    realtimeService.disconnect()
    isConnected.value = false
    activeUsers.value = []
    cursors.value = new Map()
    typingUsers.value = new Set()
  }

  const emitTodoChange = (type: TodoUpdate['type'], todo: any) => {
    realtimeService.emitTodoChange(type, todo)
  }

  const emitCursorMove = (x: number, y: number, todoId?: number) => {
    realtimeService.emitCursorPosition(x, y, todoId)
  }

  const emitTyping = (isTyping: boolean, todoId?: number) => {
    realtimeService.emitTyping(isTyping, todoId)
  }

  const joinRoom = (roomId: string) => {
    realtimeService.joinRoom(roomId)
  }

  const leaveRoom = (roomId: string) => {
    realtimeService.leaveRoom(roomId)
  }

  // Initialize event listeners
  setupEventListeners()

  // Watch for auth changes and connect/disconnect accordingly
  const authStore = useAuthStore()
  watch(
    () => authStore.isAuthenticated,
    (isAuthenticated) => {
      if (isAuthenticated) {
        connect()
      } else {
        disconnect()
      }
    },
    { immediate: true }
  )

  return {
    // State
    isConnected,
    activeUsers,
    todoUpdates,
    cursors,
    typingUsers,
    // Getters
    onlineCount,
    // Actions
    connect,
    disconnect,
    emitTodoChange,
    emitCursorMove,
    emitTyping,
    joinRoom,
    leaveRoom,
  }
})