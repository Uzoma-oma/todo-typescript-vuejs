import { defineStore } from 'pinia'
import { ref, onMounted, onUnmounted } from 'vue'

export const useOfflineStore = defineStore('offline', () => {
  // State
  const isOffline = ref(!navigator.onLine)
  const syncQueue = ref<any[]>([])

  // Event handlers
  const handleOnline = () => {
    isOffline.value = false
  }

  const handleOffline = () => {
    isOffline.value = true
  }

  // Initialize listeners
  const initializeListeners = () => {
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
  }

  // Cleanup listeners
  const cleanupListeners = () => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  }

  // Actions
  const addToSyncQueue = (item: any) => {
    syncQueue.value.push({ ...item, id: Date.now().toString() })
  }

  const removeFromSyncQueue = (id: string) => {
    syncQueue.value = syncQueue.value.filter(item => item.id !== id)
  }

  const processSyncQueue = async () => {
    console.log('Processing sync queue:', syncQueue.value)
  }

  // Initialize on store creation
  initializeListeners()

  return {
    // State
    isOffline,
    syncQueue,
    // Actions
    addToSyncQueue,
    removeFromSyncQueue,
    processSyncQueue,
    // Cleanup (can be called when needed)
    cleanupListeners,
  }
})