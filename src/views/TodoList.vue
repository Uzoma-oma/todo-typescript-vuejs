<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { useRoute } from 'vue-router'
import { useOfflineStore } from '@/stores/offlineStore'
import { useRealtimeStore } from '@/stores/realtimeStore'
import { useAIStore, useAISuggestions } from '@/stores/aiStore'
import { useAuthStore } from '@/stores/authStore'

// API Configuration
const BASE = 'https://api.oluwasetemi.dev/todos'
const FALLBACK_BASE = 'https://dummyjson.com/todos'

// Type definitions
interface Todo {
  id: number
  todo: string
  completed: boolean
  userId: number
  createdAt?: string
  updatedAt?: string
  lastModified?: number
  syncStatus?: 'synced' | 'pending' | 'conflict'
}

interface NewTodo {
  todo: string
  completed: boolean
  userId: number
}

interface TodoStats {
  total: number
  completed: number
  pending: number
  completionRate: number
}

// Stores
const route = useRoute()
const queryClient = useQueryClient()
const offlineStore = useOfflineStore()
const realtimeStore = useRealtimeStore()
const aiStore = useAIStore()
const authStore = useAuthStore()

// Component state
const page = ref(Number(route.query.page) || 1)
const searchQuery = ref('')
const filterStatus = ref(route.query.filter ? String(route.query.filter) : 'all')
const sortBy = ref('created_desc')
const newTitle = ref('')
const editingTodo = ref<Todo | null>(null)
const editTitle = ref('')
const isEditOpen = ref(false)
const deleteTodoId = ref<number | null>(null)
const isDeleteOpen = ref(false)
const productivityAnalysis = ref('')
const isAnalyzing = ref(false)

const todosPerPage = 10

// AI Suggestions
const { suggestions: aiSuggestions, isLoading: aiLoading } = useAISuggestions(newTitle)

// Watch for real-time updates
watch(() => realtimeStore.todoUpdates.length, () => {
  if (realtimeStore.todoUpdates.length > 0) {
    const latestUpdate = realtimeStore.todoUpdates[realtimeStore.todoUpdates.length - 1]
    if (latestUpdate.userId !== authStore.user?.id?.toString()) {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    }
  }
})

// Fetch Todos Query
const { data: todosData, isLoading, isError, error } = useQuery({
  queryKey: computed(() => ['todos', offlineStore.isOffline ? 'offline' : 'online']),
  queryFn: async (): Promise<Todo[]> => {
    const cached = localStorage.getItem('todos')
    if (offlineStore.isOffline && cached) {
      return JSON.parse(cached)
    }

    try {
      const res = await fetch(`${BASE}?limit=150`)
      if (!res.ok) throw new Error(`API Error: ${res.status}`)
      const data = await res.json()
      const todos = Array.isArray(data) ? data : data.todos || []
      localStorage.setItem('todos', JSON.stringify(todos))
      return todos
    } catch (error) {
      console.log('Primary API failed, trying fallback:', error)
      const res = await fetch(`${FALLBACK_BASE}/?limit=150`)
      const data = await res.json()
      const todos = data.todos.map((todo: any) => ({
        ...todo,
        syncStatus: 'synced' as const
      }))
      localStorage.setItem('todos', JSON.stringify(todos))
      return todos
    }
  },
  staleTime: offlineStore.isOffline ? Infinity : 1000 * 60 * 5,
  refetchOnWindowFocus: !offlineStore.isOffline,
})

// Create Todo Mutation
const createTodoMutation = useMutation({
  mutationFn: async (newTodo: NewTodo): Promise<Todo> => {
    const todoWithMeta = {
      ...newTodo,
      id: Date.now(),
      lastModified: Date.now(),
      syncStatus: offlineStore.isOffline ? 'pending' as const : 'synced' as const,
    }

    if (offlineStore.isOffline) {
      offlineStore.addToSyncQueue({ action: 'create', data: todoWithMeta })
      return todoWithMeta as Todo
    }

    // Always use fallback since main API is down
    const res = await fetch(`${FALLBACK_BASE}/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTodo),
    })
    if (!res.ok) throw new Error('Failed to add todo')
    return res.json()
  },
  onSuccess: (added: Todo) => {
    const currentData = queryClient.getQueryData(['todos', offlineStore.isOffline ? 'offline' : 'online']) as Todo[] || []
    queryClient.setQueryData(['todos', offlineStore.isOffline ? 'offline' : 'online'], [added, ...currentData])
    newTitle.value = ''
    
    if (realtimeStore.isConnected && !offlineStore.isOffline) {
      realtimeStore.emitTodoChange('create', added)
    }
    
    const updated = [added, ...currentData]
    localStorage.setItem('todos', JSON.stringify(updated))
  },
  onError: (error) => {
    console.error('Create todo error:', error)
  }
})

// Update Todo Mutation
const updateTodoMutation = useMutation({
  mutationFn: async (todo: Todo): Promise<Todo> => {
    const updatedTodo = {
      ...todo,
      lastModified: Date.now(),
      syncStatus: offlineStore.isOffline ? 'pending' as const : 'synced' as const,
    }

    if (offlineStore.isOffline) {
      offlineStore.addToSyncQueue({ action: 'update', data: updatedTodo })
      return updatedTodo
    }

    try {
      const res = await fetch(`${BASE}/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todo),
      })
      if (!res.ok) throw new Error('Failed to update todo')
      return res.json()
    } catch (error) {
      const res = await fetch(`${FALLBACK_BASE}/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todo),
      })
      if (!res.ok) throw new Error('Failed to update todo')
      return res.json()
    }
  },
  onSuccess: (updated: Todo) => {
    queryClient.setQueryData(['todos', offlineStore.isOffline ? 'offline' : 'online'], (old: Todo[] = []) =>
      old.map((t) => (t.id === updated.id ? updated : t))
    )
    isEditOpen.value = false
    editingTodo.value = null
    
    if (realtimeStore.isConnected && !offlineStore.isOffline) {
      realtimeStore.emitTodoChange('update', updated)
    }
    
    const updatedData = (todosData.value || []).map(t => t.id === updated.id ? updated : t)
    localStorage.setItem('todos', JSON.stringify(updatedData))
  },
})

// Delete Todo Mutation
const deleteTodoMutation = useMutation({
  mutationFn: async (id: number): Promise<number> => {
    if (offlineStore.isOffline) {
      offlineStore.addToSyncQueue({ action: 'delete', data: { id } })
      return id
    }

    try {
      const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      return id
    } catch (error) {
      const res = await fetch(`${FALLBACK_BASE}/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      return id
    }
  },
  onSuccess: (id: number) => {
    queryClient.setQueryData(['todos', offlineStore.isOffline ? 'offline' : 'online'], (old: Todo[] = []) =>
      old.filter((t) => t.id !== id)
    )
    isDeleteOpen.value = false
    deleteTodoId.value = null
    
    if (realtimeStore.isConnected && !offlineStore.isOffline) {
      realtimeStore.emitTodoChange('delete', { id })
    }
    
    const filtered = (todosData.value || []).filter(t => t.id !== id)
    localStorage.setItem('todos', JSON.stringify(filtered))
  },
})

// Toggle Completed Mutation
const toggleCompletedMutation = useMutation({
  mutationFn: async (todo: Todo): Promise<Todo> => {
    const updatedTodo = {
      ...todo,
      completed: !todo.completed,
      lastModified: Date.now(),
      syncStatus: offlineStore.isOffline ? 'pending' as const : 'synced' as const,
    }

    if (offlineStore.isOffline) {
      offlineStore.addToSyncQueue({ action: 'update', data: updatedTodo })
      return updatedTodo
    }

    try {
      const res = await fetch(`${BASE}/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      })
      if (!res.ok) throw new Error('Failed to toggle completion')
      return res.json()
    } catch (error) {
      const res = await fetch(`${FALLBACK_BASE}/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      })
      if (!res.ok) throw new Error('Failed to toggle completion')
      return res.json()
    }
  },
  onSuccess: (updated: Todo) => {
    queryClient.setQueryData(['todos', offlineStore.isOffline ? 'offline' : 'online'], (old: Todo[] = []) =>
      old.map((t) => (t.id === updated.id ? updated : t))
    )
    
    if (realtimeStore.isConnected && !offlineStore.isOffline) {
      realtimeStore.emitTodoChange('toggle', updated)
    }
    
    const updatedData = (todosData.value || []).map(t => t.id === updated.id ? updated : t)
    localStorage.setItem('todos', JSON.stringify(updatedData))
  },
})

// Event handlers
const handleEdit = (todo: Todo) => {
  editingTodo.value = todo
  editTitle.value = todo.todo
  isEditOpen.value = true
}

const handleDelete = (todo: Todo) => {
  deleteTodoId.value = todo.id
  isDeleteOpen.value = true
}

const handleAISuggestionClick = (suggestion: string) => {
  newTitle.value = suggestion
}

const handleProductivityAnalysis = async () => {
  if (!aiStore.isAIEnabled) return
  
  isAnalyzing.value = true
  try {
    const analysis = await aiStore.analyzeProductivity(todosData.value || [])
    productivityAnalysis.value = analysis
  } catch (error) {
    console.error('Error analyzing productivity:', error)
  } finally {
    isAnalyzing.value = false
  }
}

const handleSubmit = () => {
  if (!newTitle.value.trim()) return
  createTodoMutation.mutate({ todo: newTitle.value, completed: false, userId: 1 })
}

const handleUpdateSubmit = () => {
  if (editingTodo.value) {
    updateTodoMutation.mutate({ ...editingTodo.value, todo: editTitle.value })
  }
}

// Filtering and sorting
const filtered = computed(() => {
  const data = todosData.value
  if (!data || !Array.isArray(data)) return []
  
  return data.filter((todo: Todo) => {
    const matchesSearch = todo.todo.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesStatus =
      filterStatus.value === 'all' ||
       filterStatus.value === '' ||
      (filterStatus.value === 'completed' && todo.completed) ||
      (filterStatus.value === 'incomplete' && !todo.completed) ||
      (filterStatus.value === 'pending' && todo.syncStatus === 'pending')
    return matchesSearch && matchesStatus
  })
})

const sorted = computed(() => {
  if (!filtered.value || !Array.isArray(filtered.value)) return []
  
  return [...filtered.value].sort((a, b) => {
    switch (sortBy.value) {
      case 'created_desc':
        return (b.createdAt || b.id) > (a.createdAt || a.id) ? 1 : -1
      case 'created_asc':
        return (a.createdAt || a.id) > (b.createdAt || b.id) ? 1 : -1
      case 'title_asc':
        return a.todo.localeCompare(b.todo)
      case 'title_desc':
        return b.todo.localeCompare(a.todo)
      case 'status':
        return a.completed === b.completed ? 0 : a.completed ? 1 : -1
      default:
        return 0
    }
  })
})

const totalPages = computed(() => {
  if (!sorted.value || sorted.value.length === 0) return 1
  return Math.ceil(sorted.value.length / todosPerPage)
})

const start = computed(() => (page.value - 1) * todosPerPage)

const paginated = computed(() => {
  if (!sorted.value || !Array.isArray(sorted.value)) return []
  return sorted.value.slice(start.value, start.value + todosPerPage)
})

// Statistics
const stats = computed<TodoStats>(() => {
  const data = todosData.value
  if (!data || !Array.isArray(data)) {
    return { total: 0, completed: 0, pending: 0, completionRate: 0 }
  }
  
  return {
    total: data.length,
    completed: data.filter(t => t.completed).length,
    pending: data.filter(t => !t.completed).length,
    completionRate: data.length > 0 
      ? Math.round((data.filter(t => t.completed).length / data.length) * 100) 
      : 0,
  }
})
</script>

<template>
  <main
    role="main"
    class="relative z-10 p-4 min-h-screen pb-32 bg-pink-950 text-white"
    aria-label="Advanced Todo App Main Area"
  >
    <section class="mb-6 max-w-6xl mx-auto">
      <!-- Real-time Status Banner -->
      <div
        v-if="realtimeStore.isConnected && realtimeStore.onlineCount > 1"
        class="mb-4 bg-green-500/20 backdrop-blur rounded-lg p-3 flex items-center justify-between"
      >
        <div class="flex items-center gap-2">
          <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span class="text-green-200 text-sm">
            Live collaboration active • {{ realtimeStore.onlineCount }} users online
          </span>
        </div>
        <router-link
          to="/collaborate"
          class="text-green-300 hover:text-green-200 text-sm underline"
        >
          View collaboration room
        </router-link>
      </div>

      <!-- Stats Section -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-white/10 backdrop-blur rounded-lg p-4 text-center">
          <div class="text-2xl font-bold">{{ stats.total }}</div>
          <div class="text-pink-200 text-sm">Total Todos</div>
        </div>
        <div class="bg-green-500/20 backdrop-blur rounded-lg p-4 text-center">
          <div class="text-2xl font-bold">{{ stats.completed }}</div>
          <div class="text-green-200 text-sm">Completed</div>
        </div>
        <div class="bg-amber-500/20 backdrop-blur rounded-lg p-4 text-center">
          <div class="text-2xl font-bold">{{ stats.pending }}</div>
          <div class="text-amber-200 text-sm">Pending</div>
        </div>
        <div class="bg-purple-500/20 backdrop-blur rounded-lg p-4 text-center">
          <div class="text-2xl font-bold">{{ stats.completionRate }}%</div>
          <div class="text-purple-200 text-sm">Success Rate</div>
        </div>
      </div>

      <!-- AI Productivity Analysis Panel -->
      <div v-if="aiStore.isAIEnabled" class="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur rounded-lg p-4 mb-6">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-lg font-semibold">AI Productivity Insights</h3>
          <button
            @click="handleProductivityAnalysis"
            :disabled="isAnalyzing || !todosData || todosData.length === 0"
            class="border border-purple-400 text-purple-200 hover:bg-purple-800/30 px-4 py-2 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ isAnalyzing ? 'Analyzing...' : 'Analyze' }}
          </button>
        </div>
        <div v-if="productivityAnalysis" class="text-sm text-purple-100 whitespace-pre-line bg-black/20 rounded p-3">
          {{ productivityAnalysis }}
        </div>
        <p v-else class="text-purple-200 text-sm">
          Get AI-powered insights about your productivity patterns and suggestions for improvement.
        </p>
      </div>
    </section>

    <section class="mb-6 max-w-6xl mx-auto flex flex-col lg:flex-row justify-between gap-6">
      <!-- Search & Filter -->
      <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 bg-white p-4 rounded-xl shadow-md w-full max-w-full lg:w-1/2">
        <input
          v-model="searchQuery"
          @input="page = 1"
          aria-label="Search Todos"
          placeholder="Search todos..."
          class="flex-1 min-w-0 px-4 py-2 border border-pink-400 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-800 w-full sm:w-auto"
        />
        <select
          v-model="filterStatus"
          @change="page = 1"
          aria-label="Filter by status"
          class="px-4 py-2 border border-pink-400 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-800 w-full sm:w-auto"
        >
          <option value="all">All</option>
          <option value="completed">Completed</option>
          <option value="incomplete">Incomplete</option>
          <option value="pending">Pending Sync</option>
        </select>
        <select
          v-model="sortBy"
          aria-label="Sort by"
          class="px-4 py-2 border border-pink-400 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-800 w-full sm:w-auto"
        >
          <option value="created_desc">Newest First</option>
          <option value="created_asc">Oldest First</option>
          <option value="title_asc">A-Z</option>
          <option value="title_desc">Z-A</option>
          <option value="status">By Status</option>
        </select>
      </div>

      <!-- Add Todo with AI -->
      <div class="relative w-full max-w-full lg:w-1/2">
        <form
          @submit.prevent="handleSubmit"
          class="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl shadow-md"
        >
          <div class="relative flex-1">
            <input
              v-model="newTitle"
              type="text"
              aria-label="Todo input"
              :placeholder="aiStore.isAIEnabled ? 'Enter a todo... (AI suggestions enabled)' : 'Enter a todo...'"
              class="w-full px-4 py-2 border border-pink-400 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-800"
            />
            <div v-if="aiStore.isAIEnabled" class="absolute right-2 top-2 text-purple-500 flex items-center gap-1">
              <div v-if="aiLoading" class="animate-spin w-3 h-3 border border-purple-400 border-t-transparent rounded-full"></div>
              <span class="text-sm">🤖</span>
            </div>
          </div>
          <button
            type="submit"
            :disabled="createTodoMutation.status.value === 'pending'"
            class="bg-pink-800 text-white px-4 py-2 rounded-md hover:bg-pink-900 focus:outline-none focus:ring-2 focus:ring-pink-500 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ createTodoMutation.status.value === 'pending' ? 'Adding...' : 'Add Todo' }}
          </button>
        </form>

        <!-- AI Suggestions Dropdown -->
        <div v-if="aiSuggestions.length > 0" class="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-pink-200 z-50">
          <div class="p-2">
            <div class="text-xs text-purple-600 font-medium mb-2 flex items-center gap-1">
              <span>🤖</span> AI Suggestions
              <div v-if="aiLoading" class="animate-spin w-3 h-3 border border-purple-400 border-t-transparent rounded-full ml-1"></div>
            </div>
            <button
              v-for="(suggestion, index) in aiSuggestions"
              :key="index"
              @click="handleAISuggestionClick(suggestion)"
              class="w-full text-left px-3 py-2 text-sm text-gray-800 hover:bg-pink-50 rounded transition-colors border-b border-gray-100 last:border-b-0"
            >
              <div class="font-medium">{{ suggestion }}</div>
              <div class="text-xs text-gray-500 mt-1">AI-generated suggestion</div>
            </button>
            <div class="pt-2 mt-2 border-t border-gray-100">
              <router-link
                to="/ai-chat?context=todo-suggestions"
                class="block w-full text-center px-3 py-2 text-xs text-purple-600 hover:bg-purple-50 rounded transition-colors"
              >
                Need more help? Chat with AI →
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Todo List -->
    <section aria-live="polite" class="overflow-x-hidden">
      <div v-if="isLoading" class="text-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p>Loading your todos...</p>
      </div>

      <div v-else-if="isError" class="text-center py-12">
        <p class="text-red-400 mb-4">Error loading todos</p>
        <button
          @click="queryClient.invalidateQueries({ queryKey: ['todos'] })"
          class="bg-white text-pink-950 px-4 py-2 rounded hover:bg-gray-100"
        >
          Retry
        </button>
      </div>

      <template v-else>
        <ul class="space-y-3 max-w-4xl mx-auto px-2">
          <li
            v-for="todo in paginated"
            :key="todo.id"
            :class="[
              'bg-pink-100 border rounded-lg p-4 transition-all duration-200 hover:shadow-md',
              todo.syncStatus === 'pending' ? 'border-amber-400 bg-amber-50' :
              todo.syncStatus === 'conflict' ? 'border-red-400 bg-red-50' :
              'border-pink-300'
            ]"
          >
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div class="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                <input
                  type="checkbox"
                  :checked="todo.completed"
                  @change="toggleCompletedMutation.mutate(todo)"
                  :disabled="toggleCompletedMutation.status.value === 'pending'"
                  class="h-4 w-4 accent-pink-800 focus:outline focus:ring shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  :aria-label="`Mark ${todo.todo} as ${todo.completed ? 'incomplete' : 'completed'}`"
                />
                <div class="min-w-0 flex-1">
                  <router-link
                    :to="`/todos/${todo.id}`"
                    class="text-pink-800 underline hover:text-pink-900 focus:outline focus:ring break-words font-medium"
                  >
                    {{ todo.todo }}
                  </router-link>
                  <div class="flex flex-wrap items-center gap-2 mt-1">
                    <span :class="[
                      'text-sm px-2 py-1 rounded-full',
                      todo.completed ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    ]">
                      {{ todo.completed ? '✅ Completed' : '⏳ Pending' }}
                    </span>
                    <span v-if="todo.syncStatus === 'pending'" class="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
                      🔄 Syncing
                    </span>
                    <span v-if="todo.syncStatus === 'conflict'" class="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full">
                      ⚠️ Conflict
                    </span>
                    <span v-if="!realtimeStore.isConnected" class="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                      📱 Offline
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex gap-2 flex-wrap justify-end">
                <router-link
                  v-if="aiStore.isAIEnabled"
                  to="/ai-chat?context=todo"
                  class="p-2 text-purple-600 hover:bg-purple-100 rounded transition-colors"
                  title="AI Chat about this todo"
                >
                  🤖
                </router-link>
                <button
                  @click="handleEdit(todo)"
                  :disabled="updateTodoMutation.status.value === 'pending'"
                  class="px-3 py-1 text-pink-800 border border-pink-700 rounded hover:bg-pink-200 disabled:opacity-50"
                >
                  ✏️
                </button>
                <button
                  @click="handleDelete(todo)"
                  :disabled="deleteTodoMutation.status.value === 'pending'"
                  class="px-3 py-1 bg-pink-800 text-white rounded hover:bg-pink-900 disabled:opacity-50"
                >
                  🗑️
                </button>
              </div>
            </div>
          </li>
        </ul>

        <!-- Pagination -->
        <nav v-if="totalPages > 1" aria-label="Pagination" class="relative z-20 flex justify-center items-center gap-2 mt-8 flex-wrap px-2">
          <button
            @click="page = Math.max(1, page - 1)"
            :disabled="page === 1"
            class="bg-white text-pink-950 border border-pink-500 hover:bg-pink-100 px-4 py-2 rounded text-sm disabled:opacity-50"
          >
            ← Prev
          </button>

          <div class="flex items-center gap-1">
            <template v-for="i in Math.min(5, totalPages)" :key="i">
              <button
                v-if="(page <= 3 ? i : page - 3 + i) <= totalPages"
                @click="page = (page <= 3 ? i : page - 3 + i)"
                :aria-current="page === (page <= 3 ? i : page - 3 + i) ? 'page' : undefined"
                :class="[
                  'min-w-[40px] px-3 py-2 rounded text-sm',
                  page === (page <= 3 ? i : page - 3 + i)
                    ? 'bg-pink-800 text-white'
                    : 'bg-white text-pink-950 border border-pink-500 hover:bg-pink-100'
                ]"
              >
                {{ page <= 3 ? i : page - 3 + i }}
              </button>
            </template>
          </div>

          <button
            @click="page = Math.min(totalPages, page + 1)"
            :disabled="page === totalPages"
            class="bg-white text-pink-950 border border-pink-500 hover:bg-pink-100 px-4 py-2 rounded text-sm disabled:opacity-50"
          >
            Next →
          </button>
        </nav>
      </template>
    </section>

    <!-- Edit Dialog -->
    <div v-if="isEditOpen" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="isEditOpen = false">
      <div class="bg-white rounded-lg p-6 shadow-lg max-h-[90vh] overflow-y-auto max-w-[95vw] sm:max-w-md w-full">
        <h3 class="text-lg font-semibold mb-4 text-gray-900">Edit Todo</h3>
        <form @submit.prevent="handleUpdateSubmit" class="space-y-4">
          <input
            v-model="editTitle"
            class="border border-pink-500 rounded px-3 py-2 w-full text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-500"
            required
          />
          <div class="flex flex-col sm:flex-row justify-end gap-2 w-full">
            <button
              type="button"
              @click="isEditOpen = false"
              class="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-100 w-full sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="updateTodoMutation.status.value === 'pending'"
              class="px-4 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 disabled:opacity-50 w-full sm:w-auto"
            >
              {{ updateTodoMutation.status.value === 'pending' ? 'Updating...' : 'Update' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Dialog -->
    <div v-if="isDeleteOpen" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="isDeleteOpen = false">
      <div class="bg-white rounded-lg p-6 shadow-lg max-h-[90vh] overflow-y-auto w-full max-w-[95vw] sm:max-w-md">
        <h3 class="text-lg font-semibold mb-4 text-gray-900">Delete Todo?</h3>
        <p class="text-gray-700 mb-3">
          Are you sure you want to delete this todo? This action cannot be undone.
        </p>
        <p v-if="offlineStore.isOffline" class="text-amber-600 text-sm mb-6">
          You're offline. This will be deleted when you reconnect.
        </p>
        <div class="flex justify-end gap-2 mt-4 flex-wrap">
          <button
            type="button"
            @click="isDeleteOpen = false"
            class="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-100 w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="deleteTodoId && deleteTodoMutation.mutate(deleteTodoId)"
            :disabled="deleteTodoMutation.status.value === 'pending'"
            class="px-4 py-2 bg-pink-800 text-white rounded hover:bg-pink-900 disabled:opacity-50 w-full sm:w-auto"
          >
            {{ deleteTodoMutation.status.value === 'pending' ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  </main>
</template>