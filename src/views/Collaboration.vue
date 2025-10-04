<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useRealtimeStore } from '@/stores/realtimeStore'
import { useAuthStore } from '@/stores/authStore'

interface Message {
  user: string
  text: string
  timestamp: number
}

const route = useRoute()
const realtimeStore = useRealtimeStore()
const authStore = useAuthStore()

const roomId = ref((route.query.room as string) || 'default')
const roomInput = ref('')
const messages = ref<Message[]>([])
const messageInput = ref('')

// Join room on mount
onMounted(() => {
  if (roomId.value) {
    realtimeStore.joinRoom(roomId.value)
  }

  // Track cursor movement
  window.addEventListener('mousemove', handleMouseMove)
})

onUnmounted(() => {
  if (roomId.value) {
    realtimeStore.leaveRoom(roomId.value)
  }
  window.removeEventListener('mousemove', handleMouseMove)
})

// Track cursor movement
const handleMouseMove = (e: MouseEvent) => {
  if (realtimeStore.isConnected) {
    realtimeStore.emitCursorMove(e.clientX, e.clientY)
  }
}

const handleJoinRoom = () => {
  if (roomInput.value.trim()) {
    if (roomId.value) {
      realtimeStore.leaveRoom(roomId.value)
    }
    roomId.value = roomInput.value
    realtimeStore.joinRoom(roomInput.value)
    roomInput.value = ''
  }
}

const handleSendMessage = () => {
  if (messageInput.value.trim()) {
    const newMessage: Message = {
      user: authStore.user?.name || authStore.user?.email || 'Anonymous',
      text: messageInput.value,
      timestamp: Date.now(),
    }
    messages.value.push(newMessage)
    messageInput.value = ''
  }
}

const handleKeyDown = (e: KeyboardEvent, action: () => void) => {
  if (e.key === 'Enter') {
    action()
  }
}
</script>

<template>
  <div class="min-h-screen bg-pink-950 text-white p-6">
    <div class="max-w-6xl mx-auto">
      <!-- Header -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold mb-2">Real-time Collaboration</h1>
        <p class="text-pink-200">
          Collaborate with your team in real-time
        </p>
      </div>

      <!-- Connection Status -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div :class="[
          'bg-white/10 backdrop-blur rounded-lg p-6 border-2',
          realtimeStore.isConnected ? 'border-green-500' : 'border-red-500'
        ]">
          <div class="flex items-center gap-3">
            <div :class="[
              'w-4 h-4 rounded-full',
              realtimeStore.isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            ]"></div>
            <div>
              <div class="font-semibold">Connection Status</div>
              <div class="text-sm text-pink-200">
                {{ realtimeStore.isConnected ? 'Connected' : 'Disconnected' }}
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white/10 backdrop-blur rounded-lg p-6">
          <div class="flex items-center gap-3">
            <div class="text-2xl">👥</div>
            <div>
              <div class="font-semibold">Active Users</div>
              <div class="text-2xl font-bold text-green-400">{{ realtimeStore.onlineCount }}</div>
            </div>
          </div>
        </div>

        <div class="bg-white/10 backdrop-blur rounded-lg p-6">
          <div class="flex items-center gap-3">
            <div class="text-2xl">🏠</div>
            <div>
              <div class="font-semibold">Current Room</div>
              <div class="text-sm text-pink-200 truncate">{{ roomId }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Room Selection -->
      <div class="bg-white/10 backdrop-blur rounded-lg p-6 mb-8">
        <h2 class="text-2xl font-bold mb-4">Join or Create Room</h2>
        <div class="flex gap-3">
          <input
            v-model="roomInput"
            type="text"
            @keydown="(e) => handleKeyDown(e, handleJoinRoom)"
            placeholder="Enter room name..."
            class="flex-1 px-4 py-2 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
          <button
            @click="handleJoinRoom"
            :disabled="!roomInput.trim()"
            class="px-6 py-2 bg-pink-600 hover:bg-pink-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Join Room
          </button>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          <button
            @click="roomInput = 'general'"
            class="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-sm transition-colors"
          >
            #general
          </button>
          <button
            @click="roomInput = 'work'"
            class="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-sm transition-colors"
          >
            #work
          </button>
          <button
            @click="roomInput = 'team'"
            class="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-sm transition-colors"
          >
            #team
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Active Users Panel -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6">
          <h2 class="text-xl font-bold mb-4">Active Users</h2>
          <div class="space-y-3">
            <div v-if="realtimeStore.activeUsers.length === 0" class="text-center py-8 text-pink-300">
              <p>No other users online</p>
              <p class="text-sm mt-2">Invite your team to collaborate!</p>
            </div>
            
            <div
              v-for="activeUser in realtimeStore.activeUsers"
              :key="activeUser.userId"
              class="flex items-center gap-3 p-3 bg-white/5 rounded-lg"
            >
              <div class="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                {{ activeUser.userName[0]?.toUpperCase() }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="font-medium truncate">{{ activeUser.userName }}</div>
                <div class="text-xs text-green-400 flex items-center gap-1">
                  <div class="w-2 h-2 bg-green-400 rounded-full"></div>
                  {{ activeUser.status }}
                </div>
              </div>
            </div>
            
            <!-- Current User -->
            <div class="flex items-center gap-3 p-3 bg-pink-600/20 rounded-lg border border-pink-500">
              <div class="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                {{ authStore.user?.name?.[0]?.toUpperCase() || 'Y' }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="font-medium truncate">{{ authStore.user?.name || 'You' }}</div>
                <div class="text-xs text-pink-300">You (current user)</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Chat Panel -->
        <div class="lg:col-span-2 bg-white/10 backdrop-blur rounded-lg p-6 flex flex-col h-[600px]">
          <h2 class="text-xl font-bold mb-4">Team Chat</h2>
          
          <!-- Messages -->
          <div class="flex-1 overflow-y-auto mb-4 space-y-3">
            <div v-if="messages.length === 0" class="h-full flex items-center justify-center text-pink-300">
              <div class="text-center">
                <div class="text-4xl mb-2">💬</div>
                <p>No messages yet</p>
                <p class="text-sm mt-2">Start a conversation with your team!</p>
              </div>
            </div>
            
            <div
              v-for="(msg, index) in messages"
              :key="index"
              :class="[
                'p-3 rounded-lg',
                msg.user === (authStore.user?.name || authStore.user?.email)
                  ? 'bg-pink-600/30 ml-auto max-w-[80%]'
                  : 'bg-white/5 mr-auto max-w-[80%]'
              ]"
            >
              <div class="font-medium text-sm mb-1">{{ msg.user }}</div>
              <div>{{ msg.text }}</div>
              <div class="text-xs text-pink-300 mt-1">
                {{ new Date(msg.timestamp).toLocaleTimeString() }}
              </div>
            </div>
            
            <!-- Typing Indicator -->
            <div v-if="realtimeStore.typingUsers.size > 0" class="text-sm text-pink-300 italic">
              {{ Array.from(realtimeStore.typingUsers).length }} user(s) typing...
            </div>
          </div>

          <!-- Message Input -->
          <div class="flex gap-3">
            <input
              v-model="messageInput"
              type="text"
              @keydown="(e) => handleKeyDown(e, handleSendMessage)"
              placeholder="Type a message..."
              :disabled="!realtimeStore.isConnected"
              class="flex-1 px-4 py-2 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 disabled:opacity-50"
            />
            <button
              @click="handleSendMessage"
              :disabled="!messageInput.trim() || !realtimeStore.isConnected"
              class="px-6 py-2 bg-pink-600 hover:bg-pink-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      <!-- Collaborative Cursors Overlay -->
      <div
        v-for="[userId, cursor] in Array.from(realtimeStore.cursors.entries())"
        :key="userId"
        class="fixed pointer-events-none z-50"
        :style="{
          left: cursor.x + 'px',
          top: cursor.y + 'px',
          transform: 'translate(-50%, -50%)',
        }"
      >
        <div class="relative">
          <div class="w-4 h-4 bg-purple-500 rounded-full border-2 border-white shadow-lg"></div>
          <div class="absolute top-4 left-4 bg-purple-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap shadow-lg">
            {{ cursor.userName }}
          </div>
        </div>
      </div>

      <!-- Features Info -->
      <div class="mt-8 bg-blue-500/10 backdrop-blur rounded-lg p-6">
        <h3 class="text-lg font-semibold mb-3">Real-time Features</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div class="font-medium text-blue-300 mb-1">Live Presence</div>
            <p class="text-pink-200">See who's online and active in real-time</p>
          </div>
          <div>
            <div class="font-medium text-blue-300 mb-1">Cursor Tracking</div>
            <p class="text-pink-200">See where other users are working</p>
          </div>
          <div>
            <div class="font-medium text-blue-300 mb-1">Instant Sync</div>
            <p class="text-pink-200">Changes sync across all connected clients</p>
          </div>
          <div>
            <div class="font-medium text-blue-300 mb-1">Team Chat</div>
            <p class="text-pink-200">Communicate with your team in real-time</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>