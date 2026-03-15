/**
 * Browser notification scheduler.
 * Schedules setTimeout-based notifications for active reminders today.
 * Runs when the app is open; reschedules on visibility change.
 * No server required — uses the Notifications API directly.
 */
import type { Reminder, UserProfile } from './types'

const scheduled = new Map<string, ReturnType<typeof setTimeout>>()

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function isQuietHours(nowMin: number, quietStart: string, quietEnd: string): boolean {
  const start = toMinutes(quietStart)
  const end = toMinutes(quietEnd)
  if (start > end) return nowMin >= start || nowMin < end
  return nowMin >= start && nowMin < end
}

function getDayOfWeekIndex(timezone: string): number {
  const day = new Intl.DateTimeFormat('en-AU', { timeZone: timezone, weekday: 'short' }).format(new Date())
  return ({ Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 } as Record<string, number>)[day] ?? 0
}

function getCurrentMinutes(timezone: string): number {
  const time = new Intl.DateTimeFormat('en-AU', {
    timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date())
  return toMinutes(time)
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  const result = await Notification.requestPermission()
  return result === 'granted'
}

export function getNotificationPermission(): NotificationPermission {
  if (!('Notification' in window)) return 'denied'
  return Notification.permission
}

function reminderIcon(type: string): string {
  return type === 'water' ? '💧' : type === 'medication' ? '💊' : type === 'food' ? '🍽️' : '🌸'
}

export function scheduleReminders(reminders: Reminder[], profile: UserProfile): void {
  // Clear previously scheduled
  for (const t of scheduled.values()) clearTimeout(t)
  scheduled.clear()

  if (Notification.permission !== 'granted') return

  const tz = profile.timezone
  const nowMin = getCurrentMinutes(tz)
  const dayIdx = getDayOfWeekIndex(tz)

  for (const r of reminders) {
    if (!r.active) continue
    if (r.days[dayIdx] !== '1') continue

    const reminderMin = toMinutes(r.time)
    if (reminderMin <= nowMin) continue  // already passed today

    if (isQuietHours(reminderMin, profile.quietStart, profile.quietEnd)) continue

    const msUntil = (reminderMin - nowMin) * 60 * 1000

    const t = setTimeout(() => {
      new Notification(`${r.label} ${reminderIcon(r.type)}`, {
        body: 'Just a gentle reminder.',
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        silent: false,
      })
      scheduled.delete(r.id)
    }, msUntil)

    scheduled.set(r.id, t)
  }
}

export function scheduleCheckinReminder(profile: UserProfile): void {
  if (Notification.permission !== 'granted') return

  const tz = profile.timezone
  const nowMin = getCurrentMinutes(tz)
  const checkinMin = toMinutes(profile.checkinTime)

  if (checkinMin <= nowMin) return
  if (isQuietHours(checkinMin, profile.quietStart, profile.quietEnd)) return

  const existing = scheduled.get('__checkin__')
  if (existing) clearTimeout(existing)

  const msUntil = (checkinMin - nowMin) * 60 * 1000
  const t = setTimeout(() => {
    new Notification(`How are you doing? 💜`, {
      body: 'Take a moment for yourself — your daily check-in is ready.',
      icon: '/icon-192.png',
      badge: '/badge-72.png',
    })
    scheduled.delete('__checkin__')
  }, msUntil)

  scheduled.set('__checkin__', t)
}

export function clearAllScheduled(): void {
  for (const t of scheduled.values()) clearTimeout(t)
  scheduled.clear()
}
