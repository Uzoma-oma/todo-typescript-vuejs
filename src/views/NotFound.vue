<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goHome = () => {
  router.push('/')
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 px-4 text-center">
    <h1 class="text-5xl sm:text-6xl font-bold text-red-600 mb-4">404</h1>
    <h2 class="text-xl sm:text-2xl font-semibold mb-2">Page Not Found</h2>
    <p class="text-gray-600 mb-6 max-w-md">
      The page you're looking for doesn't exist or has been moved.
    </p>
    <button
      @click="goHome"
      class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm sm:text-base"
    >
      Go back home
    </button>
  </div>
</template>