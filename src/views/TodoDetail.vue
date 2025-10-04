<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { useRoute, useRouter } from 'vue-router'

const BASE = 'https://dummyjson.com/todos'

interface Todo {
  id: number
  todo: string
  completed: boolean
  userId: number
}

const route = useRoute()
const router = useRouter()
const id = route.params.id as string

const { data: todo, isLoading, isError } = useQuery<Todo>({
  queryKey: ['todo', id],
  queryFn: async (): Promise<Todo> => {
    const res = await fetch(`${BASE}/${id}`)
    if (!res.ok) throw new Error('Failed to fetch todo')
    return res.json()
  },
})

const goBack = () => {
  router.push('/')
}
</script>

<template>
  <div class="w-full max-w-md mx-auto px-4 py-6 border rounded shadow bg-white">
    <h1 class="text-2xl font-bold mb-4 text-pink-900">Todo Detail</h1>

    <div v-if="isLoading" class="text-center py-8">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-800 mx-auto mb-4"></div>
      <p>Loading...</p>
    </div>

    <div v-else-if="isError || !todo" class="text-center py-8">
      <p class="text-red-500">Error loading todo.</p>
    </div>

    <template v-else>
      <div class="space-y-2 text-pink-950 break-words">
        <p>
          <strong>ID:</strong> {{ todo.id }}
        </p>
        <p>
          <strong>Title:</strong> {{ todo.todo }}
        </p>
        <p>
          <strong>Status:</strong>
          {{ todo.completed ? '✅ Completed' : '❌ Incomplete' }}
        </p>
        <p>
          <strong>User ID:</strong> {{ todo.userId }}
        </p>
      </div>

      <div class="mt-6">
        <button
          @click="goBack"
          class="w-full sm:w-auto bg-pink-700 text-white hover:bg-pink-800 px-4 py-2 rounded-md transition-colors"
        >
          ⬅ Back to List
        </button>
      </div>
    </template>
  </div>
</template>