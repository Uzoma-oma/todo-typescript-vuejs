import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import router from './router/index'
import App from './App.vue'
import './index.css'

// Create Vue Query client with same configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: (failureCount, error: any) => {
        if (error?.status >= 400 && error?.status < 500) {
          return false
        }
        return failureCount < 3
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
      onError: (error: any) => {
        console.error('Mutation error:', error)
      },
    },
  },
})

// Service Worker registration
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration)
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError)
      })
  })
}

// Handle online/offline status changes
const handleOnlineStatusChange = () => {
  if (navigator.onLine) {
    queryClient.resumePausedMutations()
    queryClient.invalidateQueries()
  }
}

window.addEventListener('online', handleOnlineStatusChange)
window.addEventListener('offline', handleOnlineStatusChange)

// Create Vue app
const app = createApp(App)

// Install plugins
app.use(createPinia()) // Replaces Context Providers
app.use(router)
app.use(VueQueryPlugin, { queryClient })

// Global error handler (replaces ErrorBoundary)
app.config.errorHandler = (err, instance, info) => {
  console.error('Global error:', err)
  console.error('Component:', instance)
  console.error('Error info:', info)
}

// Mount app
app.mount('#root')