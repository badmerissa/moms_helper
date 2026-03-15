/**
 * User profile store — reads/writes from IndexedDB.
 * No login required. This is the primary identity store.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/db'
import type { UserProfile } from '@/types'

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  babyDob: '',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Australia/Sydney',
  checkinTime: '10:00',
  quietStart: '22:00',
  quietEnd: '07:00',
}

export const useUserStore = defineStore('user', () => {
  const profile = ref<UserProfile | null>(null)
  const initialized = ref(false)

  const needsOnboarding = computed(
    () => !profile.value?.name || !profile.value?.babyDob
  )

  const localDate = computed(() => {
    const tz = profile.value?.timezone ?? 'Australia/Sydney'
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date())
  })

  async function load(): Promise<void> {
    profile.value = (await db.getProfile()) ?? null
    initialized.value = true
  }

  async function save(updates: Partial<UserProfile>): Promise<void> {
    const current = profile.value ?? { ...DEFAULT_PROFILE }
    const updated = { ...current, ...updates }
    await db.saveProfile(updated)
    profile.value = updated
  }

  async function completeOnboarding(data: {
    name: string
    babyDob: string
    timezone?: string
    checkinTime?: string
  }): Promise<void> {
    const tz = data.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Australia/Sydney'
    await save({
      name: data.name.trim(),
      babyDob: data.babyDob,
      timezone: tz,
      checkinTime: data.checkinTime ?? '10:00',
      quietStart: profile.value?.quietStart ?? '22:00',
      quietEnd: profile.value?.quietEnd ?? '07:00',
    })
    await db.seedDefaultReminders()
  }

  async function clearAll(): Promise<void> {
    await db.clearAll()
    profile.value = null
  }

  return {
    profile,
    initialized,
    needsOnboarding,
    localDate,
    load,
    save,
    completeOnboarding,
    clearAll,
  }
})
