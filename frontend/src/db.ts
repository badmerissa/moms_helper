/**
 * IndexedDB client for offline support.
 * Caches check-ins, reminders, appointments.
 * Pending check-ins (offline submissions) are stored with pending_sync: true.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { CheckIn, Reminder, Appointment } from './api'

interface PendingCheckIn {
  tempId: string
  mood: number
  note?: string
  submittedAt: number
  pending_sync: true
}

interface AppDB extends DBSchema {
  check_ins: { key: string; value: CheckIn }
  pending_check_ins: { key: string; value: PendingCheckIn }
  reminders: { key: string; value: Reminder }
  appointments: { key: string; value: Appointment }
}

let _db: IDBPDatabase<AppDB> | null = null

async function getDb(): Promise<IDBPDatabase<AppDB>> {
  if (_db) return _db
  _db = await openDB<AppDB>('moms-helper', 1, {
    upgrade(db) {
      db.createObjectStore('check_ins', { keyPath: 'id' })
      db.createObjectStore('pending_check_ins', { keyPath: 'tempId' })
      db.createObjectStore('reminders', { keyPath: 'id' })
      db.createObjectStore('appointments', { keyPath: 'id' })
    },
  })
  return _db
}

export const localDB = {
  // Check-ins
  async getCheckIns(): Promise<CheckIn[]> {
    const db = await getDb()
    return db.getAll('check_ins')
  },
  async saveCheckIns(items: CheckIn[]): Promise<void> {
    const db = await getDb()
    const tx = db.transaction('check_ins', 'readwrite')
    for (const item of items) await tx.store.put(item)
    await tx.done
  },
  async savePendingCheckIn(mood: number, note?: string): Promise<string> {
    const db = await getDb()
    const tempId = `pending_${Date.now()}`
    await db.put('pending_check_ins', { tempId, mood, note, submittedAt: Date.now(), pending_sync: true })
    return tempId
  },
  async getPendingCheckIns(): Promise<PendingCheckIn[]> {
    const db = await getDb()
    return db.getAll('pending_check_ins')
  },
  async deletePendingCheckIn(tempId: string): Promise<void> {
    const db = await getDb()
    await db.delete('pending_check_ins', tempId)
  },

  // Reminders
  async getReminders(): Promise<Reminder[]> {
    const db = await getDb()
    return db.getAll('reminders')
  },
  async saveReminders(items: Reminder[]): Promise<void> {
    const db = await getDb()
    const tx = db.transaction('reminders', 'readwrite')
    await tx.store.clear()
    for (const item of items) await tx.store.put(item)
    await tx.done
  },

  // Appointments
  async getAppointments(): Promise<Appointment[]> {
    const db = await getDb()
    return db.getAll('appointments')
  },
  async saveAppointments(items: Appointment[]): Promise<void> {
    const db = await getDb()
    const tx = db.transaction('appointments', 'readwrite')
    await tx.store.clear()
    for (const item of items) await tx.store.put(item)
    await tx.done
  },

  // Clear all data (on logout)
  async clearAll(): Promise<void> {
    const db = await getDb()
    await Promise.all([
      db.clear('check_ins'),
      db.clear('pending_check_ins'),
      db.clear('reminders'),
      db.clear('appointments'),
    ])
  },
}
