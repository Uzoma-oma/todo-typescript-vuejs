import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService, User, LoginCredentials, SignupCredentials } from '../services/authService'

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<User | null>(null)
  const isLoading = ref<boolean>(true)

  // Getters (computed)
  const isAuthenticated = computed(() => !!user.value)

  // Actions
  const checkAuthStatus = async () => {
    isLoading.value = true
    try {
      if (authService.isAuthenticated()) {
        const currentUser = await authService.getCurrentUser()
        user.value = currentUser
      }
    } catch (error) {
      console.error('Auth check error:', error)
      authService.logout()
      user.value = null
    } finally {
      isLoading.value = false
    }
  }

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await authService.login(credentials)
      user.value = response.user
    } catch (error) {
      console.error('Login error:', error)
      throw error
    }
  }

  const signup = async (credentials: SignupCredentials) => {
    try {
      const response = await authService.signup(credentials)
      user.value = response.user
    } catch (error) {
      console.error('Signup error:', error)
      throw error
    }
  }

  const logout = () => {
    authService.logout()
    user.value = null
    // Clear all local data
    localStorage.removeItem('todos')
    localStorage.removeItem('ai-chat-sessions')
  }

  const updateProfile = async (updates: Partial<User>) => {
    try {
      const updatedUser = await authService.updateProfile(updates)
      user.value = updatedUser
    } catch (error) {
      console.error('Profile update error:', error)
      throw error
    }
  }

  const refreshUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser()
      user.value = currentUser
    } catch (error) {
      console.error('Refresh user error:', error)
    }
  }

  // Initialize on store creation
  checkAuthStatus()

  return {
    // State
    user,
    isLoading,
    // Getters
    isAuthenticated,
    // Actions
    login,
    signup,
    logout,
    updateProfile,
    refreshUser,
    checkAuthStatus,
  }
})