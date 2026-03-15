import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/db'
import { useUserStore } from './user'
import type { CheckIn } from '@/types'

export const useCheckInStore = defineStore('checkin', () => {
  const checkIns = ref<CheckIn[]>([])
  const loading = ref(false)
  const submitting = ref(false)

  const todayCheckIn = computed(() => {
    const user = useUserStore()
    return checkIns.value.find(c => c.date === user.localDate) ?? null
  })

  const hasCheckedInToday = computed(() => !!todayCheckIn.value)

  async function load(): Promise<void> {
    loading.value = true
    try {
      checkIns.value = await db.getCheckIns()
    } finally {
      loading.value = false
    }
  }

  async function submit(mood: number, note?: string): Promise<CheckIn> {
    submitting.value = true
    try {
      const item = await db.addCheckIn(mood, note)
      checkIns.value.unshift(item)
      return item
    } finally {
      submitting.value = false
    }
  }

  return { checkIns, loading, submitting, todayCheckIn, hasCheckedInToday, load, submit }
})
