<script setup lang="ts">
import { ref } from 'vue'
import { useAIStore } from '@/stores/aiStore'

const aiStore = useAIStore()

const tempApiKey = ref(aiStore.settings.apiKey || '')
const isValidating = ref(false)
const validationMessage = ref('')

const handleApiKeyValidation = async () => {
  if (!tempApiKey.value.trim()) {
    validationMessage.value = 'Please enter an API key'
    return
  }

  isValidating.value = true
  validationMessage.value = ''

  try {
    const isValid = await aiStore.validateApiKey(tempApiKey.value)
    if (isValid) {
      aiStore.updateSettings({ apiKey: tempApiKey.value })
      validationMessage.value = 'API key is valid and saved!'
    } else {
      validationMessage.value = 'Invalid API key. Please check and try again.'
    }
  } catch (error) {
    validationMessage.value = 'Error validating API key. Please try again.'
  } finally {
    isValidating.value = false
  }
}

const handleSettingChange = (key: string, value: any) => {
  aiStore.updateSettings({ [key]: value })
}
</script>

<template>
  <div class="min-h-screen bg-pink-950 text-white p-6">
    <div class="max-w-4xl mx-auto space-y-6">
      <h1 class="text-4xl font-bold text-center mb-8">Settings</h1>

      <!-- AI Enable/Disable -->
      <div class="bg-white/10 backdrop-blur rounded-lg p-6">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="text-lg font-semibold">AI Assistant</h3>
            <p class="text-pink-200 text-sm">Enable or disable AI-powered features</p>
          </div>
          <button
            @click="aiStore.isAIEnabled ? aiStore.disableAI() : aiStore.enableAI()"
            :class="[
              'px-4 py-2 rounded-md font-medium transition-colors',
              aiStore.isAIEnabled 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-pink-600 hover:bg-pink-700'
            ]"
          >
            {{ aiStore.isAIEnabled ? 'Disable AI' : 'Enable AI' }}
          </button>
        </div>
        
        <div :class="['transition-opacity', aiStore.isAIEnabled ? 'opacity-100' : 'opacity-50']">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div class="bg-white/5 rounded p-4">
              <div class="text-2xl font-bold">{{ aiStore.usageStats.messagesCount }}</div>
              <div class="text-sm text-pink-200">Messages Sent</div>
            </div>
            <div class="bg-white/5 rounded p-4">
              <div class="text-2xl font-bold">{{ aiStore.usageStats.tokensUsed }}</div>
              <div class="text-sm text-pink-200">Tokens Used</div>
            </div>
            <div class="bg-white/5 rounded p-4">
              <div class="text-2xl font-bold">{{ aiStore.usageStats.sessionsCount }}</div>
              <div class="text-sm text-pink-200">Chat Sessions</div>
            </div>
          </div>
        </div>
      </div>

      <!-- API Configuration -->
      <div v-if="aiStore.isAIEnabled" class="bg-white/10 backdrop-blur rounded-lg p-6">
        <h3 class="text-lg font-semibold mb-4">OpenAI Configuration</h3>
        
        <div class="space-y-4">
          <!-- API Key -->
          <div>
            <label class="block text-sm font-medium mb-2">
              OpenAI API Key
              <span class="text-pink-300 ml-1">
                {{ aiStore.isApiKeyValid ? '✓ Valid' : '⚠ Not validated' }}
              </span>
            </label>
            <div class="flex gap-2">
              <input
                v-model="tempApiKey"
                type="password"
                placeholder="sk-..."
                class="flex-1 px-3 py-2 bg-white/10 border border-pink-700 rounded text-white placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <button
                @click="handleApiKeyValidation"
                :disabled="isValidating || !tempApiKey.trim()"
                class="px-4 py-2 border border-pink-600 text-pink-300 hover:bg-pink-800 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ isValidating ? 'Validating...' : 'Validate' }}
              </button>
            </div>
            <p v-if="validationMessage" :class="[
              'text-sm mt-2',
              validationMessage.includes('valid') ? 'text-green-400' : 'text-red-400'
            ]">
              {{ validationMessage }}
            </p>
            <p class="text-xs text-pink-300 mt-1">
              Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" class="underline">OpenAI Platform</a>
            </p>
          </div>

          <!-- Model Selection -->
          <div>
            <label class="block text-sm font-medium mb-2">AI Model</label>
            <select
              :value="aiStore.settings.model"
              @change="handleSettingChange('model', ($event.target as HTMLSelectElement).value)"
              class="w-full px-3 py-2 bg-white/10 border border-pink-700 rounded text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Fast & Cost-effective)</option>
              <option value="gpt-4">GPT-4 (Most Capable)</option>
              <option value="gpt-4-turbo">GPT-4 Turbo (Latest)</option>
            </select>
          </div>

          <!-- Temperature -->
          <div>
            <label class="block text-sm font-medium mb-2">
              Creativity Level: {{ aiStore.settings.temperature }}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              :value="aiStore.settings.temperature"
              @input="handleSettingChange('temperature', parseFloat(($event.target as HTMLInputElement).value))"
              class="w-full h-2 bg-pink-700 rounded-lg appearance-none cursor-pointer"
            />
            <div class="flex justify-between text-xs text-pink-300 mt-1">
              <span>Focused</span>
              <span>Creative</span>
            </div>
          </div>

          <!-- Max Tokens -->
          <div>
            <label class="block text-sm font-medium mb-2">
              Response Length: {{ aiStore.settings.maxTokens }} tokens
            </label>
            <input
              type="range"
              min="100"
              max="1000"
              step="50"
              :value="aiStore.settings.maxTokens"
              @input="handleSettingChange('maxTokens', parseInt(($event.target as HTMLInputElement).value))"
              class="w-full h-2 bg-pink-700 rounded-lg appearance-none cursor-pointer"
            />
            <div class="flex justify-between text-xs text-pink-300 mt-1">
              <span>Short</span>
              <span>Long</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Feature Toggles -->
      <div v-if="aiStore.isAIEnabled" class="bg-white/10 backdrop-blur rounded-lg p-6">
        <h3 class="text-lg font-semibold mb-4">AI Features</h3>
        
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <div class="font-medium">Streaming Responses</div>
              <div class="text-sm text-pink-200">See responses as they're generated</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                :checked="aiStore.settings.enableStreaming"
                @change="handleSettingChange('enableStreaming', ($event.target as HTMLInputElement).checked)"
                class="sr-only peer"
              />
              <div class="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <div class="font-medium">Auto Suggestions</div>
              <div class="text-sm text-pink-200">Get AI suggestions while typing todos</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                :checked="aiStore.settings.autoSuggestions"
                @change="handleSettingChange('autoSuggestions', ($event.target as HTMLInputElement).checked)"
                class="sr-only peer"
              />
              <div class="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <div class="font-medium">Context Awareness</div>
              <div class="text-sm text-pink-200">AI considers your existing todos for better suggestions</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                :checked="aiStore.settings.contextAwareness"
                @change="handleSettingChange('contextAwareness', ($event.target as HTMLInputElement).checked)"
                class="sr-only peer"
              />
              <div class="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>
        </div>
      </div>

      <!-- Usage Management -->
      <div v-if="aiStore.isAIEnabled" class="bg-white/10 backdrop-blur rounded-lg p-6">
        <h3 class="text-lg font-semibold mb-4">Usage Management</h3>
        
        <div class="flex items-center justify-between">
          <div>
            <div class="font-medium">Reset Usage Statistics</div>
            <div class="text-sm text-pink-200">Clear all usage data and chat history</div>
          </div>
          <button
            @click="aiStore.resetUsageStats()"
            class="px-4 py-2 border border-red-600 text-red-400 hover:bg-red-900/20 rounded"
          >
            Reset Stats
          </button>
        </div>
      </div>

      <!-- Information -->
      <div class="bg-blue-500/10 backdrop-blur rounded-lg p-6">
        <h3 class="text-lg font-semibold mb-2">About AI Features</h3>
        <div class="text-sm text-blue-200 space-y-2">
          <p>• AI features require an OpenAI API key for full functionality</p>
          <p>• Without an API key, you'll get demo responses for testing</p>
          <p>• Your API key is stored locally and never shared</p>
          <p>• Usage costs are based on OpenAI's current pricing</p>
          <p>• All chat data is stored locally in your browser</p>
        </div>
      </div>

      <div class="text-center mt-8">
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