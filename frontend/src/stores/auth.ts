/**
 * Optional auth store.
 * The app works fully without signing in.
 * Auth is a future hook for cloud sync / premium features.
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  // Whether the user has optionally signed in for cloud features (v2)
  const isSignedIn = ref(false)
  const signedInEmail = ref<string | null>(null)

  // Placeholder — sign-in flow is a future feature
  function signIn(_email: string) {
    // v2: trigger magic link, sync data to cloud
    console.info('Cloud sign-in coming soon')
  }

  function signOut() {
    isSignedIn.value = false
    signedInEmail.value = null
  }

  return { isSignedIn, signedInEmail, signIn, signOut }
})
