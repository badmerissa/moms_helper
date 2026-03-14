import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, type Appointment, type AppointmentCreate } from '@/api'
import { localDB } from '@/db'
import { useAuthStore } from './auth'

export const useAppointmentStore = defineStore('appointments', () => {
  const appointments = ref<Appointment[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const errorToast = ref<string | null>(null)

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

  const upcomingToday = computed(() =>
    appointments.value
      .filter((a) => a.date === todayLocalDate.value)
      .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  )

  const upcoming = computed(() =>
    appointments.value
      .filter((a) => a.date >= todayLocalDate.value)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
  )

  async function load(): Promise<void> {
    loading.value = true
    try {
      const data = await api.appointments.list()
      appointments.value = data
      await localDB.saveAppointments(data)
    } catch {
      const cached = await localDB.getAppointments()
      if (cached.length > 0) appointments.value = cached
    } finally {
      loading.value = false
    }
  }

  async function create(data: AppointmentCreate): Promise<Appointment> {
    saving.value = true
    try {
      const appt = await api.appointments.create(data)
      appointments.value.push(appt)
      appointments.value.sort((a, b) => a.date.localeCompare(b.date))
      await localDB.saveAppointments(appointments.value)
      return appt
    } catch {
      errorToast.value = 'Could not save appointment. Please try again.'
      throw new Error('Save failed')
    } finally {
      saving.value = false
    }
  }

  async function update(id: string, data: Partial<AppointmentCreate>): Promise<void> {
    saving.value = true
    try {
      const updated = await api.appointments.update(id, data)
      const idx = appointments.value.findIndex((a) => a.id === id)
      if (idx !== -1) appointments.value[idx] = updated
      await localDB.saveAppointments(appointments.value)
    } catch {
      errorToast.value = 'Could not update appointment.'
      throw new Error('Update failed')
    } finally {
      saving.value = false
    }
  }

  async function remove(id: string): Promise<void> {
    await api.appointments.delete(id)
    appointments.value = appointments.value.filter((a) => a.id !== id)
    await localDB.saveAppointments(appointments.value)
  }

  function clearError(): void {
    errorToast.value = null
  }

  return {
    appointments,
    loading,
    saving,
    errorToast,
    upcomingToday,
    upcoming,
    load,
    create,
    update,
    remove,
    clearError,
  }
})
