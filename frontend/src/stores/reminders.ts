import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, type Reminder } from '@/api'
import { localDB } from '@/db'

export const useReminderStore = defineStore('reminders', () => {
  const reminders = ref<Reminder[]>([])
  const loading = ref(false)

  const activeReminders = computed(() => reminders.value.filter((r) => r.active === 1))

  const hasMedicationReminder = computed(() =>
    activeReminders.value.some((r) => r.type === 'medication')
  )
  const hasFoodReminder = computed(() =>
    activeReminders.value.some((r) => r.type === 'food')
  )
  const hasWaterReminder = computed(() =>
    activeReminders.value.some((r) => r.type === 'water')
  )

  async function load(): Promise<void> {
    loading.value = true
    try {
      const data = await api.reminders.list()
      reminders.value = data
      await localDB.saveReminders(data)
    } catch {
      const cached = await localDB.getReminders()
      if (cached.length > 0) reminders.value = cached
    } finally {
      loading.value = false
    }
  }

  async function update(id: string, data: { label?: string; time?: string; active?: boolean }): Promise<void> {
    const updated = await api.reminders.update(id, data)
    const idx = reminders.value.findIndex((r) => r.id === id)
    if (idx !== -1) reminders.value[idx] = updated
    await localDB.saveReminders(reminders.value)
  }

  return {
    reminders,
    loading,
    activeReminders,
    hasMedicationReminder,
    hasFoodReminder,
    hasWaterReminder,
    load,
    update,
  }
})
