<script setup lang="ts">
import { ref, onMounted, watch, nextTick, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import { useAIStore } from '@/stores/aiStore'
import { aiService, ChatMessage } from '@/services/aiService'

interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  context?: {
    type: 'general' | 'todo' | 'productivity'
    todoId?: number
  }
}

const router = useRouter()
const route = useRoute()
const aiStore = useAIStore()

// Chat state
const messages = ref<ChatMessage[]>([])
const inputMessage = ref('')
const isLoading = ref(false)
const isStreaming = ref(false)
const streamingMessage = ref('')
const sessions = ref<ChatSession[]>([])
const currentSessionId = ref('')
const chatType = ref<'general' | 'todo-suggestions' | 'productivity' | 'help'>('general')

// Refs
const messagesEndRef = ref<HTMLDivElement>()
const textareaRef = ref<HTMLTextAreaElement>()

// Load todos for context
const { data: todos } = useQuery({
  queryKey: ['todos'],
  queryFn: async () => {
    const cached = localStorage.getItem('todos')
    return cached ? JSON.parse(cached) : []
  },
})

// Auto-scroll to bottom
const scrollToBottom = () => {
  nextTick(() => {
    messagesEndRef.value?.scrollIntoView({ behavior: 'smooth' })
  })
}

watch([messages, streamingMessage], () => {
  scrollToBottom()
})

// Save sessions to localStorage
const saveSessions = (updatedSessions: ChatSession[]) => {
  localStorage.setItem('ai-chat-sessions', JSON.stringify(updatedSessions))
  sessions.value = updatedSessions
}

// Create new chat session
const createNewSession = () => {
  const newSession: ChatSession = {
    id: `session-${Date.now()}`,
    title: 'New Chat',
    messages: [{
      id: 'welcome',
      role: 'assistant',
      content: "Hi! I'm your AI assistant. I can help you with:\n\n• Creating and organizing todos\n• Productivity tips and strategies\n• Breaking down complex tasks\n• Time management advice\n• General task management\n\nHow can I help you today?",
      timestamp: Date.now(),
    }],
    createdAt: Date.now(),
    context: { type: 'general' },
  }

  currentSessionId.value = newSession.id
  messages.value = newSession.messages
  
  const updatedSessions = [newSession, ...sessions.value]
  saveSessions(updatedSessions)
}

// Switch between sessions
const switchSession = (sessionId: string) => {
  const session = sessions.value.find(s => s.id === sessionId)
  if (session) {
    currentSessionId.value = sessionId
    messages.value = session.messages
  }
}

// Delete session
const deleteSession = (sessionId: string) => {
  const updatedSessions = sessions.value.filter(s => s.id !== sessionId)
  saveSessions(updatedSessions)
  
  if (sessionId === currentSessionId.value) {
    if (updatedSessions.length > 0) {
      switchSession(updatedSessions[0].id)
    } else {
      createNewSession()
    }
  }
}

// Update session title based on first user message
const updateSessionTitle = (sessionId: string, firstMessage: string) => {
  const updatedSessions = sessions.value.map(session => {
    if (session.id === sessionId && session.title === 'New Chat') {
      return {
        ...session,
        title: firstMessage.slice(0, 30) + (firstMessage.length > 30 ? '...' : ''),
      }
    }
    return session
  })
  saveSessions(updatedSessions)
}

// Send message with streaming support
const sendMessage = async (useStreaming: boolean = false) => {
  if (!inputMessage.value.trim() || isLoading.value) return

  const userMessage: ChatMessage = {
    id: `user-${Date.now()}`,
    role: 'user',
    content: inputMessage.value,
    timestamp: Date.now(),
  }

  const newMessages = [...messages.value, userMessage]
  messages.value = newMessages
  inputMessage.value = ''
  isLoading.value = true

  // Update session title if this is the first user message
  if (messages.value.length === 2) { // 1 welcome + 1 user message
    updateSessionTitle(currentSessionId.value, userMessage.content)
  }

  try {
    let aiResponse: ChatMessage
    
    if (useStreaming) {
      isStreaming.value = true
      streamingMessage.value = ''
      
      aiResponse = await aiService.streamMessage(
        newMessages,
        {
          todoContext: todos.value,
          chatType: chatType.value,
        },
        (chunk: string) => {
          streamingMessage.value += chunk
        }
      )
      
      isStreaming.value = false
      streamingMessage.value = ''
    } else {
      aiResponse = await aiService.sendMessage(newMessages, {
        todoContext: todos.value,
        chatType: chatType.value,
      })
    }

    const finalMessages = [...newMessages, aiResponse]
    messages.value = finalMessages

    // Update session in storage
    const updatedSessions = sessions.value.map(session => {
      if (session.id === currentSessionId.value) {
        return { ...session, messages: finalMessages }
      }
      return session
    })
    saveSessions(updatedSessions)

  } catch (error) {
    console.error('Error sending message:', error)
    const errorMessage: ChatMessage = {
      id: `error-${Date.now()}`,
      role: 'assistant',
      content: 'Sorry, I encountered an error. Please try again.',
      timestamp: Date.now(),
    }
    messages.value = [...newMessages, errorMessage]
  } finally {
    isLoading.value = false
  }
}

// Handle textarea resize
const adjustTextareaHeight = () => {
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto'
    textareaRef.value.style.height = textareaRef.value.scrollHeight + 'px'
  }
}

// Handle keyboard shortcuts
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

// Quick action buttons
const quickActions = [
  {
    label: 'Analyze my productivity',
    action: () => inputMessage.value = 'Can you analyze my current todos and give me productivity insights?'
  },
  {
    label: 'Suggest todo improvements',
    action: () => inputMessage.value = 'Can you suggest ways to improve my current todos?'
  },
  {
    label: 'Time management tips',
    action: () => inputMessage.value = 'Give me some time management tips for handling my tasks better'
  },
  {
    label: 'Break down complex task',
    action: () => inputMessage.value = 'Help me break down a complex task into smaller steps'
  }
]

const goToSettings = () => {
  router.push({ path: '/settings', query: { tab: 'ai' } })
}

const chatTypeDescription = computed(() => {
  switch (chatType.value) {
    case 'general': return 'General productivity and task management help'
    case 'todo-suggestions': return 'Specialized in todo creation and optimization'
    case 'productivity': return 'Focused on productivity tips and strategies'
    case 'help': return 'Help and support for using the app'
    default: return ''
  }
})

// Load saved sessions on mount
onMounted(() => {
  const savedSessions = localStorage.getItem('ai-chat-sessions')
  if (savedSessions) {
    const parsed = JSON.parse(savedSessions)
    sessions.value = parsed
    
    if (parsed.length > 0) {
      const latestSession = parsed[0]
      currentSessionId.value = latestSession.id
      messages.value = latestSession.messages
    } else {
      createNewSession()
    }
  } else {
    createNewSession()
  }
})
</script>

<template>
  <!-- AI Disabled State -->
  <div v-if="!aiStore.isAIEnabled" class="min-h-screen bg-pink-950 text-white flex items-center justify-center p-4">
    <div class="text-center max-w-md">
      <div class="text-6xl mb-4">🤖</div>
      <h1 class="text-2xl font-bold mb-4">AI Assistant Disabled</h1>
      <p class="text-pink-200 mb-6">
        The AI assistant is currently disabled. Enable it in settings to start chatting.
      </p>
      <button
        @click="goToSettings"
        class="px-6 py-3 bg-pink-600 hover:bg-pink-700 rounded-md transition-colors"
      >
        Go to Settings
      </button>
    </div>
  </div>

  <!-- Main Chat Interface -->
  <div v-else class="min-h-screen bg-pink-950 text-white flex">
    <!-- Sidebar - Chat Sessions -->
    <div class="w-80 bg-pink-900/50 border-r border-pink-800 flex flex-col">
      <div class="p-4 border-b border-pink-800">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold">AI Assistant</h2>
          <button
            @click="createNewSession"
            class="px-3 py-1 bg-pink-800 border border-pink-700 hover:bg-pink-700 text-white rounded text-sm"
          >
            + New Chat
          </button>
        </div>
        
        <!-- Chat Type Selector -->
        <select
          v-model="chatType"
          class="w-full px-3 py-2 bg-pink-800 border border-pink-700 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
        >
          <option value="general">General Assistant</option>
          <option value="todo-suggestions">Todo Helper</option>
          <option value="productivity">Productivity Coach</option>
          <option value="help">Help & Support</option>
        </select>
      </div>

      <!-- Session List -->
      <div class="flex-1 overflow-y-auto">
        <div
          v-for="session in sessions"
          :key="session.id"
          :class="[
            'p-3 border-b border-pink-800/50 cursor-pointer hover:bg-pink-800/30 transition-colors group',
            session.id === currentSessionId ? 'bg-pink-800/50' : ''
          ]"
          @click="switchSession(session.id)"
        >
          <div class="flex items-start justify-between">
            <div class="flex-1 min-w-0">
              <div class="font-medium text-sm truncate">{{ session.title }}</div>
              <div class="text-xs text-pink-300 mt-1">
                {{ new Date(session.createdAt).toLocaleDateString() }}
              </div>
            </div>
            <button
              @click.stop="deleteSession(session.id)"
              class="text-pink-400 hover:text-red-400 ml-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              ×
            </button>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="p-4 border-t border-pink-800 text-xs text-pink-300">
        <div>Sessions: {{ sessions.length }}</div>
        <div>Current: {{ messages.length }} messages</div>
      </div>
    </div>

    <!-- Main Chat Area -->
    <div class="flex-1 flex flex-col">
      <!-- Header -->
      <div class="bg-pink-900/30 px-6 py-4 border-b border-pink-800">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-xl font-bold">AI Chat Assistant</h1>
            <p class="text-pink-200 text-sm">{{ chatTypeDescription }}</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="flex items-center gap-1 text-xs text-green-400">
              <div class="w-2 h-2 bg-green-400 rounded-full"></div>
              AI Online
            </div>
          </div>
        </div>
      </div>

      <!-- Messages -->
      <div class="flex-1 overflow-y-auto px-6 py-4">
        <div class="max-w-4xl mx-auto space-y-6">
          <div
            v-for="message in messages"
            :key="message.id"
            :class="[
              'flex gap-4',
              message.role === 'user' ? 'justify-end' : 'justify-start'
            ]"
          >
            <div v-if="message.role === 'assistant'" class="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span class="text-white text-sm">🤖</span>
            </div>
            
            <div
              :class="[
                'max-w-3xl px-4 py-3 rounded-lg',
                message.role === 'user'
                  ? 'bg-pink-600 text-white ml-auto'
                  : 'bg-white/10 backdrop-blur'
              ]"
            >
              <div class="prose prose-invert max-w-none">
                <pre class="whitespace-pre-wrap text-sm font-sans">{{ message.content }}</pre>
              </div>
              <div v-if="message.tokens" class="text-xs text-pink-300 mt-2 opacity-70">
                {{ message.tokens }} tokens
              </div>
            </div>

            <div v-if="message.role === 'user'" class="w-8 h-8 bg-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span class="text-white text-sm">👤</span>
            </div>
          </div>

          <!-- Streaming message -->
          <div v-if="isStreaming && streamingMessage" class="flex gap-4 justify-start">
            <div class="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span class="text-white text-sm">🤖</span>
            </div>
            <div class="max-w-3xl px-4 py-3 rounded-lg bg-white/10 backdrop-blur">
              <div class="prose prose-invert max-w-none">
                <pre class="whitespace-pre-wrap text-sm font-sans">{{ streamingMessage }}<span class="animate-pulse">▋</span></pre>
              </div>
            </div>
          </div>

          <!-- Loading indicator -->
          <div v-if="isLoading && !isStreaming" class="flex gap-4 justify-start">
            <div class="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span class="text-white text-sm">🤖</span>
            </div>
            <div class="px-4 py-3 rounded-lg bg-white/10 backdrop-blur">
              <div class="flex items-center gap-2">
                <div class="animate-spin w-4 h-4 border-2 border-pink-400 border-t-transparent rounded-full"></div>
                <span class="text-sm text-pink-200">AI is thinking...</span>
              </div>
            </div>
          </div>

          <div ref="messagesEndRef" />
        </div>
      </div>

      <!-- Quick Actions -->
      <div v-if="messages.length <= 1" class="px-6 py-2">
        <div class="max-w-4xl mx-auto">
          <div class="text-sm text-pink-200 mb-3">Quick actions:</div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="(action, index) in quickActions"
              :key="index"
              @click="action.action"
              class="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
            >
              {{ action.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Input Area -->
      <div class="bg-pink-900/30 px-6 py-4 border-t border-pink-800">
        <div class="max-w-4xl mx-auto">
          <div class="flex gap-4">
            <div class="flex-1 relative">
              <textarea
                ref="textareaRef"
                v-model="inputMessage"
                @input="adjustTextareaHeight"
                @keydown="handleKeyDown"
                placeholder="Ask me anything about todos, productivity, or task management..."
                :disabled="isLoading"
                class="w-full px-4 py-3 bg-white/10 backdrop-blur border border-pink-700 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none min-h-[48px] max-h-32"
              />
              <div class="absolute right-2 top-2 text-xs text-pink-400">
                Enter to send • Shift+Enter for new line
              </div>
            </div>
            <div class="flex flex-col gap-2">
              <button
                @click="sendMessage(false)"
                :disabled="!inputMessage.trim() || isLoading"
                class="bg-pink-600 hover:bg-pink-700 text-white min-w-[80px] px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ isLoading ? '...' : 'Send' }}
              </button>
              <button
                @click="sendMessage(true)"
                :disabled="!inputMessage.trim() || isLoading"
                class="border border-pink-600 text-pink-300 hover:bg-pink-800 min-w-[80px] px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                title="Send with streaming response"
              >
                Stream
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>