import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/db'
import type { Reminder } from '@/types'

export const useReminderStore = defineStore('reminders', () => {
  const reminders = ref<Reminder[]>([])
  const loading = ref(false)

  const activeReminders = computed(() => reminders.value.filter(r => r.active))
  const hasMedicationReminder = computed(() => activeReminders.value.some(r => r.type === 'medication'))
  const hasFoodReminder = computed(() => activeReminders.value.some(r => r.type === 'food'))
  const hasWaterReminder = computed(() => activeReminders.value.some(r => r.type === 'water'))

  async function load(): Promise<void> {
    loading.value = true
    try {
      reminders.value = await db.getReminders()
    } finally {
      loading.value = false
    }
  }

  async function update(id: string, changes: Partial<Pick<Reminder, 'label' | 'time' | 'active'>>): Promise<void> {
    const updated = await db.updateReminder(id, changes)
    const idx = reminders.value.findIndex(r => r.id === id)
    if (idx !== -1) reminders.value[idx] = updated
  }

  return { reminders, loading, activeReminders, hasMedicationReminder, hasFoodReminder, hasWaterReminder, load, update }
})
