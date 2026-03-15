import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { UserProfile, CheckIn, Reminder, Appointment, PendingCheckIn } from './types'

interface AppDB extends DBSchema {
  profile:           { key: 'profile'; value: UserProfile }
  check_ins:         { key: string;    value: CheckIn }
  pending_check_ins: { key: string;    value: PendingCheckIn }
  reminders:         { key: string;    value: Reminder }
  appointments:      { key: string;    value: Appointment }
}

let _db: IDBPDatabase<AppDB> | null = null

async function getDb(): Promise<IDBPDatabase<AppDB>> {
  if (_db) return _db
  _db = await openDB<AppDB>('moms-helper', 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('check_ins',         { keyPath: 'id' })
        db.createObjectStore('pending_check_ins', { keyPath: 'tempId' })
        db.createObjectStore('reminders',         { keyPath: 'id' })
        db.createObjectStore('appointments',      { keyPath: 'id' })
      }
      if (oldVersion < 2) {
        db.createObjectStore('profile')
      }
    },
  })
  return _db
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`
}

export const db = {
  // ---- Profile ----
  async getProfile(): Promise<UserProfile | undefined> {
    const d = await getDb()
    return d.get('profile', 'profile')
  },
  async saveProfile(profile: UserProfile): Promise<void> {
    const d = await getDb()
    await d.put('profile', profile, 'profile')
  },

  // ---- Check-ins ----
  async getCheckIns(): Promise<CheckIn[]> {
    const d = await getDb()
    const all = await d.getAll('check_ins')
    return all.sort((a, b) => b.date.localeCompare(a.date))
  },
  async addCheckIn(mood: number, note?: string): Promise<CheckIn> {
    const d = await getDb()
    const profile = await db.getProfile()
    const tz = profile?.timezone ?? 'Australia/Sydney'
    const date = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date())

    const existing = await d.getFromIndex
      ? undefined
      : (await d.getAll('check_ins')).find(c => c.date === date)

    // Check uniqueness manually
    const all = await d.getAll('check_ins')
    if (all.find(c => c.date === date)) {
      throw new Error('ALREADY_CHECKED_IN')
    }

    const item: CheckIn = {
      id: newId('ci'),
      date,
      mood,
      note: note ?? null,
      createdAt: new Date().toISOString(),
    }
    await d.put('check_ins', item)
    return item
  },

  // ---- Pending check-ins (offline queue) ----
  async addPendingCheckIn(mood: number, note?: string): Promise<string> {
    const d = await getDb()
    const tempId = `pending_${Date.now()}`
    await d.put('pending_check_ins', { tempId, mood, note, submittedAt: Date.now() })
    return tempId
  },
  async getPendingCheckIns(): Promise<PendingCheckIn[]> {
    const d = await getDb()
    return d.getAll('pending_check_ins')
  },
  async deletePendingCheckIn(tempId: string): Promise<void> {
    const d = await getDb()
    await d.delete('pending_check_ins', tempId)
  },

  // ---- Reminders ----
  async getReminders(): Promise<Reminder[]> {
    const d = await getDb()
    const all = await d.getAll('reminders')
    return all.sort((a, b) => a.time.localeCompare(b.time))
  },
  async seedDefaultReminders(): Promise<void> {
    const existing = await db.getReminders()
    if (existing.length > 0) return
    const defaults: Omit<Reminder, 'id' | 'createdAt'>[] = [
      { type: 'medication', label: 'your medication', time: '09:00', days: '1111111', active: true },
      { type: 'water',      label: 'drink water',     time: '09:00', days: '1111111', active: true },
      { type: 'water',      label: 'drink water',     time: '12:00', days: '1111111', active: true },
      { type: 'water',      label: 'drink water',     time: '15:00', days: '1111111', active: true },
      { type: 'water',      label: 'drink water',     time: '18:00', days: '1111111', active: true },
    ]
    const d = await getDb()
    const tx = d.transaction('reminders', 'readwrite')
    for (const def of defaults) {
      await tx.store.put({ ...def, id: newId('r'), createdAt: new Date().toISOString() })
    }
    await tx.done
  },
  async updateReminder(id: string, changes: Partial<Pick<Reminder, 'label' | 'time' | 'active'>>): Promise<Reminder> {
    const d = await getDb()
    const existing = await d.get('reminders', id)
    if (!existing) throw new Error('NOT_FOUND')
    const updated = { ...existing, ...changes }
    await d.put('reminders', updated)
    return updated
  },

  // ---- Appointments ----
  async getAppointments(): Promise<Appointment[]> {
    const d = await getDb()
    const all = await d.getAll('appointments')
    return all.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
  },
  async addAppointment(data: Omit<Appointment, 'id' | 'createdAt'>): Promise<Appointment> {
    const d = await getDb()
    const item: Appointment = { ...data, id: newId('appt'), createdAt: new Date().toISOString() }
    await d.put('appointments', item)
    return item
  },
  async updateAppointment(id: string, changes: Partial<Omit<Appointment, 'id' | 'createdAt'>>): Promise<Appointment> {
    const d = await getDb()
    const existing = await d.get('appointments', id)
    if (!existing) throw new Error('NOT_FOUND')
    const updated = { ...existing, ...changes }
    await d.put('appointments', updated)
    return updated
  },
  async deleteAppointment(id: string): Promise<void> {
    const d = await getDb()
    await d.delete('appointments', id)
  },

  // ---- Wipe everything (for account deletion / reset) ----
  async clearAll(): Promise<void> {
    const d = await getDb()
    await Promise.all([
      d.clear('profile'),
      d.clear('check_ins'),
      d.clear('pending_check_ins'),
      d.clear('reminders'),
      d.clear('appointments'),
    ])
  },
}
