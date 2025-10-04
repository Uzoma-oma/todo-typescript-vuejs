<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import logo from '@/assets/logo.png'

type AuthMode = 'login' | 'signup' | 'forgot-password'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const mode = ref<AuthMode>('login')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const name = ref('')
const isLoading = ref(false)
const error = ref<string | null>(null)
const success = ref<string | null>(null)

// Get mode from query params on mount
onMounted(() => {
  if (route.query.mode) {
    mode.value = route.query.mode as AuthMode
  }
})

const handleSubmit = async (e: Event) => {
  e.preventDefault()
  error.value = null
  success.value = null
  isLoading.value = true

  try {
    if (mode.value === 'signup') {
      if (password.value !== confirmPassword.value) {
        throw new Error('Passwords do not match')
      }
      if (password.value.length < 6) {
        throw new Error('Password must be at least 6 characters')
      }
      await authStore.signup({ 
        email: email.value, 
        password: password.value, 
        name: name.value 
      })
      success.value = 'Account created successfully!'
      router.push('/')
    } else if (mode.value === 'login') {
      await authStore.login({ 
        email: email.value, 
        password: password.value 
      })
      success.value = 'Logged in successfully!'
      router.push('/')
    } else if (mode.value === 'forgot-password') {
      success.value = 'Password reset link sent to your email!'
      mode.value = 'login'
    }
  } catch (err: any) {
    error.value = err.message || 'An error occurred. Please try again.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-950 via-pink-900 to-purple-950 py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full">
      <!-- Logo and Title -->
      <div class="text-center mb-8">
        <img :src="logo" alt="Logo" class="h-10 mx-auto" />
        <h1 class="text-4xl font-bold text-white mb-2">Todo App</h1>
        <p class="text-pink-200">
          <template v-if="mode === 'login'">Welcome back! Sign in to continue</template>
          <template v-else-if="mode === 'signup'">Create your account to get started</template>
          <template v-else>Reset your password</template>
        </p>
      </div>

      <!-- Auth Form Card -->
      <div class="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
        <form @submit="handleSubmit" class="space-y-6">
          <!-- Name field (signup only) -->
          <div v-if="mode === 'signup'">
            <label for="name" class="block text-sm font-medium text-pink-100 mb-2">
              Full Name
            </label>
            <input
              id="name"
              v-model="name"
              type="text"
              autocomplete="name"
              class="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="John Doe"
            />
          </div>

          <!-- Email field -->
          <div>
            <label for="email" class="block text-sm font-medium text-pink-100 mb-2">
              Email Address
            </label>
            <input
              id="email"
              v-model="email"
              type="email"
              autocomplete="email"
              required
              class="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>

          <!-- Password field -->
          <div v-if="mode !== 'forgot-password'">
            <label for="password" class="block text-sm font-medium text-pink-100 mb-2">
              Password
            </label>
            <input
              id="password"
              v-model="password"
              type="password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              required
              class="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="••••••••"
            />
            <p v-if="mode === 'signup'" class="mt-1 text-xs text-pink-300">
              Must be at least 6 characters
            </p>
          </div>

          <!-- Confirm Password field (signup only) -->
          <div v-if="mode === 'signup'">
            <label for="confirmPassword" class="block text-sm font-medium text-pink-100 mb-2">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              required
              class="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-lg text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="••••••••"
            />
          </div>

          <!-- Error Message -->
          <div v-if="error" class="bg-red-500/20 border border-red-500/50 rounded-lg p-3">
            <p class="text-red-200 text-sm">{{ error }}</p>
          </div>

          <!-- Success Message -->
          <div v-if="success" class="bg-green-500/20 border border-green-500/50 rounded-lg p-3">
            <p class="text-green-200 text-sm">{{ success }}</p>
          </div>

          <!-- Submit Button -->
          <button
            type="submit"
            :disabled="isLoading"
            class="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white font-semibold py-3 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="isLoading" class="flex items-center justify-center gap-2">
              <div class="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
              Processing...
            </span>
            <template v-else>
              <span v-if="mode === 'login'">Sign In</span>
              <span v-else-if="mode === 'signup'">Create Account</span>
              <span v-else>Send Reset Link</span>
            </template>
          </button>
        </form>

        <!-- Mode Switcher -->
        <div class="mt-6 space-y-3">
          <template v-if="mode === 'login'">
            <div class="text-center">
              <button
                @click="mode = 'forgot-password'"
                class="text-pink-300 hover:text-pink-200 text-sm transition-colors"
              >
                Forgot your password?
              </button>
            </div>
            <div class="text-center">
              <span class="text-pink-200 text-sm">Don't have an account? </span>
              <button
                @click="mode = 'signup'"
                class="text-pink-300 hover:text-pink-200 font-medium transition-colors"
              >
                Sign up
              </button>
            </div>
          </template>

          <div v-else-if="mode === 'signup'" class="text-center">
            <span class="text-pink-200 text-sm">Already have an account? </span>
            <button
              @click="mode = 'login'"
              class="text-pink-300 hover:text-pink-200 font-medium transition-colors"
            >
              Sign in
            </button>
          </div>

          <div v-else class="text-center">
            <button
              @click="mode = 'login'"
              class="text-pink-300 hover:text-pink-200 text-sm transition-colors"
            >
              Back to login
            </button>
          </div>
        </div>

        <!-- Demo Credentials -->
        <div class="mt-6 pt-6 border-t border-white/20">
          <p class="text-xs text-center text-pink-300 mb-2">
            Demo Mode: No API key required
          </p>
          <p class="text-xs text-center text-pink-400">
            Use any email and password to try the app
          </p>
        </div>
      </div>

      <!-- Features Preview -->
      <div class="mt-8 grid grid-cols-3 gap-4 text-center">
        <div class="text-white/80">
          <div class="text-2xl mb-1">🤖</div>
          <p class="text-xs">AI Assistant</p>
        </div>
        <div class="text-white/80">
          <div class="text-2xl mb-1">🔄</div>
          <p class="text-xs">Real-time Sync</p>
        </div>
        <div class="text-white/80">
          <div class="text-2xl mb-1">📱</div>
          <p class="text-xs">Offline Mode</p>
        </div>
      </div>
    </div>
  </div>
</template>