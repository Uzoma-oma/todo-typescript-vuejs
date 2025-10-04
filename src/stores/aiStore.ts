import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { aiService, ChatMessage } from '@/services/aiService'

interface AISettings {
  apiKey?: string
  model: 'gpt-3.5-turbo' | 'gpt-4' | 'gpt-4-turbo'
  temperature: number
  maxTokens: number
  enableStreaming: boolean
  autoSuggestions: boolean
  contextAwareness: boolean
}

interface AIUsageStats {
  messagesCount: number
  tokensUsed: number
  sessionsCount: number
  lastUsed?: number
}

const DEFAULT_SETTINGS: AISettings = {
  model: 'gpt-3.5-turbo',
  temperature: 0.7,
  maxTokens: 500,
  enableStreaming: true,
  autoSuggestions: true,
  contextAwareness: true,
}

const DEFAULT_USAGE_STATS: AIUsageStats = {
  messagesCount: 0,
  tokensUsed: 0,
  sessionsCount: 0,
}

export const useAIStore = defineStore('ai', () => {
  // State
  const isAIEnabled = ref<boolean>(true)
  const settings = ref<AISettings>({ ...DEFAULT_SETTINGS })
  const usageStats = ref<AIUsageStats>({ ...DEFAULT_USAGE_STATS })
  const isApiKeyValid = ref<boolean>(false)

  // Load from localStorage
  const loadFromStorage = () => {
    const savedSettings = localStorage.getItem('ai-settings')
    const savedStats = localStorage.getItem('ai-usage-stats')
    const savedEnabled = localStorage.getItem('ai-enabled')

    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings)
        settings.value = { ...DEFAULT_SETTINGS, ...parsed }
      } catch (error) {
        console.error('Error loading AI settings:', error)
      }
    }

    if (savedStats) {
      try {
        const parsed = JSON.parse(savedStats)
        usageStats.value = { ...DEFAULT_USAGE_STATS, ...parsed }
      } catch (error) {
        console.error('Error loading AI usage stats:', error)
      }
    }

    if (savedEnabled !== null) {
      isAIEnabled.value = savedEnabled === 'true'
    }

    checkApiKeyOnStartup()
  }

  // Save to localStorage on changes
  watch(
    settings,
    (newSettings) => {
      localStorage.setItem('ai-settings', JSON.stringify(newSettings))
    },
    { deep: true }
  )

  watch(usageStats, (newStats) => {
    localStorage.setItem('ai-usage-stats', JSON.stringify(newStats))
  }, { deep: true })

  watch(isAIEnabled, (enabled) => {
    localStorage.setItem('ai-enabled', enabled.toString())
  })

  // Actions
  const checkApiKeyOnStartup = async () => {
    const apiKey = settings.value.apiKey
    if (apiKey) {
      const isValid = await validateApiKey(apiKey)
      isApiKeyValid.value = isValid
      if (!isValid) {
        console.warn('OpenAI API key is invalid. AI features will use mock responses.')
      }
    } else {
      console.info('No OpenAI API key found. AI features will use mock responses for demo.')
      isApiKeyValid.value = false
    }
  }

  const enableAI = () => {
    isAIEnabled.value = true
  }

  const disableAI = () => {
    isAIEnabled.value = false
  }

  const updateSettings = (newSettings: Partial<AISettings>) => {
    settings.value = { ...settings.value, ...newSettings }
    
    // Update AI service config
    aiService.updateConfig({
      apiKey: settings.value.apiKey,
      model: settings.value.model,
      temperature: settings.value.temperature,
      maxTokens: settings.value.maxTokens,
    })
    
    // If API key is updated, validate it
    if (newSettings.apiKey) {
      validateApiKey(newSettings.apiKey)
    }
  }

  const validateApiKey = async (apiKey: string): Promise<boolean> => {
    if (!apiKey || apiKey.trim() === '') {
      isApiKeyValid.value = false
      return false
    }

    try {
      // Test the API key with a minimal request
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      })

      const isValid = response.ok
      isApiKeyValid.value = isValid
      return isValid
    } catch (error) {
      console.error('API key validation error:', error)
      isApiKeyValid.value = false
      return false
    }
  }

  const generateTodoSuggestions = async (input: string): Promise<string[]> => {
    if (!isAIEnabled.value || !input.trim()) {
      return []
    }

    try {
      // Use the AI service to generate suggestions
      const suggestions = aiService.generateTodoSuggestions(input)
      
      // Update usage stats
      usageStats.value = {
        ...usageStats.value,
        messagesCount: usageStats.value.messagesCount + 1,
        lastUsed: Date.now(),
      }

      return suggestions
    } catch (error) {
      console.error('Error generating todo suggestions:', error)
      return []
    }
  }

  const analyzeProductivity = async (todos: any[]): Promise<string> => {
    if (!isAIEnabled.value) {
      return 'AI analysis is disabled. Enable AI features in settings to get productivity insights.'
    }

    try {
      const analysis = await aiService.analyzeProductivity(todos)
      
      // Update usage stats
      usageStats.value = {
        ...usageStats.value,
        messagesCount: usageStats.value.messagesCount + 1,
        lastUsed: Date.now(),
      }

      return analysis
    } catch (error) {
      console.error('Error analyzing productivity:', error)
      return 'Unable to analyze productivity at this time. Please try again later.'
    }
  }

  const resetUsageStats = () => {
    usageStats.value = { ...DEFAULT_USAGE_STATS }
  }

  // Initialize
  loadFromStorage()

  return {
    // State
    isAIEnabled,
    settings,
    usageStats,
    isApiKeyValid,
    // Actions
    enableAI,
    disableAI,
    updateSettings,
    validateApiKey,
    generateTodoSuggestions,
    analyzeProductivity,
    resetUsageStats,
  }
})

// Composable for AI suggestions with debouncing (Vue equivalent of useAISuggestions hook)
export function useAISuggestions(input: Ref<string> | string, delay: number = 500) {
  const suggestions = ref<string[]>([])
  const isLoading = ref(false)
  const aiStore = useAIStore()

  const inputRef = typeof input === 'string' ? ref(input) : input

  watch(
    inputRef,
    async (newInput) => {
      if (!aiStore.isAIEnabled || newInput.length < 3) {
        suggestions.value = []
        return
      }

      isLoading.value = true

      // Debounce
      await new Promise(resolve => setTimeout(resolve, delay))

      try {
        const newSuggestions = await aiStore.generateTodoSuggestions(newInput)
        suggestions.value = newSuggestions
      } catch (error) {
        console.error('Error getting AI suggestions:', error)
        suggestions.value = []
      } finally {
        isLoading.value = false
      }
    }
  )

  return { suggestions, isLoading }
}