<script setup lang="ts">
// Features showcase component
</script>

<template>
  <div class="min-h-screen bg-pink-950 text-white p-6">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-4xl font-bold text-center mb-8">
        Advanced Features
      </h1>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Offline Support -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">📱</div>
          <h2 class="text-2xl font-semibold mb-2">Offline Support</h2>
          <p class="text-pink-200">
            Work seamlessly without internet. Your changes sync automatically when you're back online.
          </p>
        </div>

        <!-- Real-time Collaboration -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">🤝</div>
          <h2 class="text-2xl font-semibold mb-2">Real-time Collaboration</h2>
          <p class="text-pink-200">
            See changes from other users instantly. Perfect for team productivity.
          </p>
        </div>

        <!-- AI Assistant -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">🤖</div>
          <h2 class="text-2xl font-semibold mb-2">AI Assistant</h2>
          <p class="text-pink-200">
            Get intelligent suggestions and productivity insights powered by AI.
          </p>
        </div>

        <!-- Smart Filtering -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">🔍</div>
          <h2 class="text-2xl font-semibold mb-2">Smart Filtering</h2>
          <p class="text-pink-200">
            Search, filter, and sort your todos with powerful controls.
          </p>
        </div>

        <!-- Cloud Sync -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">☁️</div>
          <h2 class="text-2xl font-semibold mb-2">Cloud Sync</h2>
          <p class="text-pink-200">
            Access your todos from any device with automatic cloud synchronization.
          </p>
        </div>

        <!-- Advanced Analytics -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">📊</div>
          <h2 class="text-2xl font-semibold mb-2">Analytics Dashboard</h2>
          <p class="text-pink-200">
            Track your productivity with detailed statistics and completion rates.
          </p>
        </div>

        <!-- Conflict Resolution -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">⚡</div>
          <h2 class="text-2xl font-semibold mb-2">Conflict Resolution</h2>
          <p class="text-pink-200">
            Intelligent handling of sync conflicts when working offline or with teams.
          </p>
        </div>

        <!-- Progressive Web App -->
        <div class="bg-white/10 backdrop-blur rounded-lg p-6 hover:bg-white/15 transition-all">
          <div class="text-3xl mb-3">📲</div>
          <h2 class="text-2xl font-semibold mb-2">Progressive Web App</h2>
          <p class="text-pink-200">
            Install on your device and use like a native app with offline capabilities.
          </p>
        </div>
      </div>

      <div class="mt-8 text-center">
        <router-link
          to="/"
          class="inline-block bg-white text-pink-950 px-6 py-3 rounded-lg font-semibold hover:bg-pink-100 transition-colors"
        >
          Back to Todos
        </router-link>
      </div>
    </div>
  </div>
</template>