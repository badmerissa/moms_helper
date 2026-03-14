import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, type CheckIn } from '@/api'
import { localDB } from '@/db'
import { useAuthStore } from './auth'

export const useCheckInStore = defineStore('checkin', () => {
  const checkIns = ref<CheckIn[]>([])
  const loading = ref(false)
  const submitting = ref(false)

  const todayLocalDate = computed(() => {
    const auth = useAuthStore()
    const tz = auth.user?.timezone ?? 'Australia/Sydney'
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  })

  const todayCheckIn = computed(() =>
    checkIns.value.find((c) => c.date === todayLocalDate.value) ?? null
  )

  const hasCheckedInToday = computed(() => !!todayCheckIn.value)

  async function load(): Promise<void> {
    loading.value = true
    try {
      const data = await api.checkIns.list()
      checkIns.value = data
      await localDB.saveCheckIns(data)
    } catch {
      // Offline — use cache
      const cached = await localDB.getCheckIns()
      if (cached.length > 0) checkIns.value = cached
    } finally {
      loading.value = false
    }
  }

  async function submit(mood: number, note?: string): Promise<CheckIn | null> {
    submitting.value = true
    try {
      const result = await api.checkIns.submit({ mood, note })
      checkIns.value.unshift(result)
      await localDB.saveCheckIns(checkIns.value)
      return result
    } catch (err: unknown) {
      // Offline — save to pending queue
      const e = err as { status?: number }
      if (!e.status) {
        await localDB.savePendingCheckIn(mood, note)

        // Register background sync
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
          const reg = await navigator.serviceWorker.ready
          await (reg as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } })
            .sync?.register('sync-check-ins')
        }

        return null
      }
      throw err
    } finally {
      submitting.value = false
    }
  }

  /** Retry pending check-ins (called on reconnect / foreground) */
  async function syncPending(): Promise<void> {
    const pending = await localDB.getPendingCheckIns()
    for (const p of pending) {
      try {
        const result = await api.checkIns.submit({ mood: p.mood, note: p.note })
        checkIns.value.unshift(result)
        await localDB.deletePendingCheckIn(p.tempId)
      } catch (err: unknown) {
        const e = err as { status?: number; code?: string }
        // If conflict (already submitted), delete pending
        if (e.code === 'ALREADY_CHECKED_IN') {
          await localDB.deletePendingCheckIn(p.tempId)
        }
        // Otherwise leave in queue for next retry
      }
    }
    await localDB.saveCheckIns(checkIns.value)
  }

  return {
    checkIns,
    loading,
    submitting,
    todayCheckIn,
    hasCheckedInToday,
    todayLocalDate,
    load,
    submit,
    syncPending,
  }
})
