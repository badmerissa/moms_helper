import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '@/db'
import { useUserStore } from './user'
import type { Appointment } from '@/types'

export const useAppointmentStore = defineStore('appointments', () => {
  const appointments = ref<Appointment[]>([])
  const loading = ref(false)
  const saving = ref(false)

  const upcomingToday = computed(() => {
    const user = useUserStore()
    return appointments.value.filter(a => a.date === user.localDate)
  })

  const upcoming = computed(() => {
    const user = useUserStore()
    return appointments.value.filter(a => a.date >= user.localDate)
  })

  async function load(): Promise<void> {
    loading.value = true
    try {
      appointments.value = await db.getAppointments()
    } finally {
      loading.value = false
    }
  }

  async function create(data: Omit<Appointment, 'id' | 'createdAt'>): Promise<Appointment> {
    saving.value = true
    try {
      const appt = await db.addAppointment(data)
      appointments.value.push(appt)
      appointments.value.sort((a, b) => a.date.localeCompare(b.date))
      return appt
    } finally {
      saving.value = false
    }
  }

  async function update(id: string, changes: Partial<Omit<Appointment, 'id' | 'createdAt'>>): Promise<void> {
    saving.value = true
    try {
      const updated = await db.updateAppointment(id, changes)
      const idx = appointments.value.findIndex(a => a.id === id)
      if (idx !== -1) appointments.value[idx] = updated
    } finally {
      saving.value = false
    }
  }

  async function remove(id: string): Promise<void> {
    await db.deleteAppointment(id)
    appointments.value = appointments.value.filter(a => a.id !== id)
  }

  return { appointments, loading, saving, upcomingToday, upcoming, load, create, update, remove }
})
