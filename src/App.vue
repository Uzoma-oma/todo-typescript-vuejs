<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterView, RouterLink, useRoute } from 'vue-router'
import { useOfflineStore } from '@/stores/offlineStore'
import { useRealtimeStore } from '@/stores/realtimeStore'
import { useAIStore } from '@/stores/aiStore'
import { useAuthStore } from '@/stores/authStore'
import logo from '@/assets/logo.png'

const route = useRoute()
const isMenuOpen = ref(false)
const showUserMenu = ref(false)

// Stores (replacing Context API)
const offlineStore = useOfflineStore()
const realtimeStore = useRealtimeStore()
const aiStore = useAIStore()
const authStore = useAuthStore()

// Computed properties
const isActive = (path: string) => route.path === path
const showLayout = computed(() => route.path !== '/auth')

const navigationItems = [
  { path: '/', label: 'Todos', icon: '📝' },
  { path: '/ai-chat', label: 'AI Chat', icon: '🤖', premium: true },
  { path: '/collaborate', label: 'Collaborate', icon: '👥', premium: true },
  { path: '/features', label: 'Features', icon: '🚀' },
]

const handleLogout = () => {
  authStore.logout()
  showUserMenu.value = false
}
</script>

<template>
  <!-- Show only RouterView on auth page -->
  <RouterView v-if="!showLayout" />

  <!-- Full layout for authenticated pages -->
  <div v-else class="min-h-screen bg-pink-950 text-white">
    <!-- Enhanced Status Bar with Real-time Info -->
    <div v-if="authStore.isAuthenticated" class="bg-pink-900/50 px-4 py-2 text-sm">
      <div class="max-w-6xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-4 flex-wrap">
          <!-- Offline Status -->
          <div v-if="offlineStore.isOffline" class="flex items-center gap-2 text-amber-300">
            <div class="w-2 h-2 rounded-full bg-amber-300 animate-pulse"></div>
            <span>Offline Mode</span>
            <span 
              v-if="offlineStore.syncQueue.length > 0" 
              class="bg-amber-300 text-pink-950 px-2 py-1 rounded text-xs"
            >
              {{ offlineStore.syncQueue.length }} pending
            </span>
          </div>

          <!-- Real-time Connection Status -->
          <div v-if="!offlineStore.isOffline" class="flex items-center gap-2">
            <div 
              :class="[
                'w-2 h-2 rounded-full',
                realtimeStore.isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
              ]"
            ></div>
            <span class="text-pink-200">
              {{ realtimeStore.isConnected ? 'Real-time Connected' : 'Connecting...' }}
            </span>
            <span 
              v-if="realtimeStore.isConnected && realtimeStore.activeUsers.length > 0"
              class="bg-green-400 text-pink-950 px-2 py-1 rounded text-xs flex items-center gap-1"
            >
              <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
              {{ realtimeStore.activeUsers.length + 1 }} online
            </span>
          </div>

          <!-- Activity Indicator -->
          <div v-if="realtimeStore.todoUpdates.length > 0" class="flex items-center gap-2 text-blue-300">
            <svg class="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span class="text-xs">Live updates</span>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <!-- AI Status -->
          <div v-if="aiStore.isAIEnabled" class="flex items-center gap-1 text-purple-300">
            <span class="text-xs">🤖 AI Ready</span>
          </div>

          <!-- Quick Links -->
          <div class="flex items-center gap-2">
            <RouterLink
              v-if="realtimeStore.isConnected"
              to="/collaborate"
              class="text-xs text-green-300 hover:text-green-200 underline"
            >
              Collaboration Room
            </RouterLink>
            <RouterLink to="/features" class="text-xs text-pink-300 hover:text-white">
              All Features
            </RouterLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Enhanced Header -->
    <header class="w-full bg-pink-50 py-6 px-4 shadow-lg">
      <div class="max-w-6xl mx-auto">
        <div class="flex items-center justify-between">
          <!-- Logo and Title -->
          <RouterLink to="/" class="flex items-center gap-4 hover:opacity-80 transition-opacity">
            <img :src="logo" alt="Todo App Logo" class="h-10 sm:h-12" />
            <div class="text-left">
              <h1 class="text-2xl sm:text-4xl font-bold text-pink-950">Todo App</h1>
              <p class="text-sm text-pink-700 hidden sm:block">
                AI-Powered • Real-time • Offline-Ready
              </p>
            </div>
          </RouterLink>

          <!-- User Menu & Navigation -->
          <div v-if="authStore.isAuthenticated" class="flex items-center gap-4">
            <!-- Desktop Navigation -->
            <nav class="hidden lg:flex items-center gap-2">
              <RouterLink
                v-for="item in navigationItems"
                :key="item.path"
                :to="item.path"
                :class="[
                  'relative px-4 py-2 rounded-lg font-medium transition-all duration-200',
                  isActive(item.path)
                    ? 'bg-pink-200 text-pink-950'
                    : 'text-pink-700 hover:bg-pink-100 hover:text-pink-950'
                ]"
              >
                <span class="flex items-center gap-2">
                  <span>{{ item.icon }}</span>
                  <span class="hidden xl:inline">{{ item.label }}</span>
                  <span 
                    v-if="item.premium"
                    class="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-1 py-0.5 rounded"
                  >
                    PRO
                  </span>
                </span>
              </RouterLink>
            </nav>

            <!-- User Menu -->
            <div class="relative">
              <button
                @click="showUserMenu = !showUserMenu"
                class="flex items-center gap-2 px-3 py-2 bg-pink-200 hover:bg-pink-300 rounded-lg transition-colors"
              >
                <div class="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                  {{ authStore.user?.name?.[0]?.toUpperCase() || authStore.user?.email?.[0]?.toUpperCase() || 'U' }}
                </div>
                <span class="text-pink-950 font-medium hidden md:block">
                  {{ authStore.user?.name || authStore.user?.email }}
                </span>
                <svg class="w-4 h-4 text-pink-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <!-- Dropdown Menu -->
              <div
                v-if="showUserMenu"
                class="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-pink-200 z-50"
              >
                <div class="p-4 border-b border-pink-200">
                  <p class="text-sm font-medium text-pink-950">{{ authStore.user?.name || 'User' }}</p>
                  <p class="text-xs text-gray-600">{{ authStore.user?.email }}</p>
                </div>
                <div class="py-2">
                  <button
                    @click="showUserMenu = false"
                    class="w-full text-left px-4 py-2 text-sm text-pink-950 hover:bg-pink-50 transition-colors"
                  >
                    ⚙️ Settings
                  </button>
                  <button
                    @click="handleLogout"
                    class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    🚪 Logout
                  </button>
                </div>
              </div>
            </div>

            <!-- Mobile Menu Button -->
            <button
              @click="isMenuOpen = !isMenuOpen"
              class="lg:hidden border border-pink-300 text-pink-700 hover:bg-pink-100 px-3 py-2 rounded"
            >
              {{ isMenuOpen ? '✕' : '☰' }}
            </button>
          </div>
        </div>

        <!-- Mobile Navigation -->
        <nav v-if="isMenuOpen && authStore.isAuthenticated" class="lg:hidden mt-4 pt-4 border-t border-pink-200">
          <div class="grid grid-cols-2 gap-2">
            <RouterLink
              v-for="item in navigationItems"
              :key="item.path"
              :to="item.path"
              @click="isMenuOpen = false"
              :class="[
                'relative p-3 rounded-lg font-medium text-center transition-all duration-200',
                isActive(item.path)
                  ? 'bg-pink-200 text-pink-950'
                  : 'text-pink-700 hover:bg-pink-100 hover:text-pink-950'
              ]"
            >
              <div class="flex flex-col items-center gap-1">
                <span class="text-lg">{{ item.icon }}</span>
                <span class="text-sm">{{ item.label }}</span>
                <span 
                  v-if="item.premium"
                  class="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-1 py-0.5 rounded"
                >
                  PRO
                </span>
              </div>
            </RouterLink>
          </div>
        </nav>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="flex-1">
      <div class="max-w-7xl mx-auto">
        <RouterView />
      </div>
    </main>

    <!-- Floating AI Button -->
    <RouterLink
      v-if="aiStore.isAIEnabled && authStore.isAuthenticated && route.path !== '/ai-chat'"
      to="/ai-chat"
      class="fixed bottom-6 right-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 z-50"
      title="Quick AI Chat"
    >
      <span class="text-xl">🤖</span>
    </RouterLink>

    <!-- Collaboration Indicator -->
    <div
      v-if="realtimeStore.activeUsers.length > 0 && authStore.isAuthenticated && route.path === '/'"
      class="fixed bottom-6 left-6 bg-green-500 text-white px-4 py-2 rounded-full shadow-lg z-40"
    >
      <div class="flex items-center gap-2">
        <div class="flex -space-x-2">
          <div
            v-for="i in Math.min(realtimeStore.activeUsers.length, 3)"
            :key="i"
            class="w-6 h-6 bg-white text-green-500 rounded-full flex items-center justify-center text-xs font-bold border-2 border-green-500"
          >
            {{ i }}
          </div>
          <div
            v-if="realtimeStore.activeUsers.length > 3"
            class="w-6 h-6 bg-white text-green-500 rounded-full flex items-center justify-center text-xs font-bold border-2 border-green-500"
          >
            +{{ realtimeStore.activeUsers.length - 3 }}
          </div>
        </div>
        <span class="text-sm font-medium">collaborating</span>
      </div>
    </div>

    <!-- Sync Progress Indicator -->
    <div
      v-if="offlineStore.syncQueue.length > 0 && authStore.isAuthenticated"
      class="fixed bottom-20 right-6 bg-amber-500 text-white px-4 py-2 rounded-lg shadow-lg z-40"
    >
      <div class="flex items-center gap-2">
        <div class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
        <span class="text-sm">Syncing {{ offlineStore.syncQueue.length }} items...</span>
      </div>
    </div>
  </div>
</template>