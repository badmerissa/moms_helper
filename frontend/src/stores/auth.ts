import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, type User, ApiError } from '@/api'
import { localDB } from '@/db'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isLoggedIn = computed(() => !!user.value)
  const needsOnboarding = computed(() => {
    if (!user.value) return false
    return !user.value.name || !user.value.baby_dob || user.value.baby_dob === '2000-01-01'
  })

  async function init(): Promise<void> {
    try {
      user.value = await api.users.me()
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
        user.value = null
      } else {
        // Network error — stay logged out
        user.value = null
      }
    } finally {
      initialized.value = true
    }
  }

  async function requestMagicLink(email: string): Promise<void> {
    await api.auth.requestMagicLink(email)
  }

  async function logout(): Promise<void> {
    await api.auth.logout()
    user.value = null
    await localDB.clearAll()
  }

  async function refreshUser(): Promise<void> {
    user.value = await api.users.me()
  }

  function setUser(u: User): void {
    user.value = u
  }

  return {
    user,
    initialized,
    loading,
    isLoggedIn,
    needsOnboarding,
    init,
    requestMagicLink,
    logout,
    refreshUser,
    setUser,
  }
})
