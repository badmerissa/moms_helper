/**
 * Notification cron — runs every minute.
 * Finds users whose reminders or check-in time falls in the current UTC minute,
 * converts to local time, respects quiet hours, enqueues push messages.
 */
import type { Env, NotificationMessage } from '../types'

interface ReminderRow {
  reminder_id: string
  user_id: string
  user_name: string
  label: string
  type: string
  reminder_time: string
  timezone: string
  quiet_start: string
  quiet_end: string
  days: string
  endpoint: string
  p256dh_key: string
  auth_key: string
}

interface CheckinRow {
  user_id: string
  user_name: string
  checkin_time: string
  timezone: string
  quiet_start: string
  quiet_end: string
  endpoint: string
  p256dh_key: string
  auth_key: string
  today_checkin: number
}

/** Returns 'HH:MM' of the current time in a given timezone */
function getCurrentTimeInZone(timezone: string): string {
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date())
}

/** Returns day-of-week index (0=Mon, 6=Sun) in a given timezone */
function getDayOfWeekInZone(timezone: string): number {
  const dayName = new Intl.DateTimeFormat('en-AU', { timeZone: timezone, weekday: 'short' }).format(new Date())
  const dayMap: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }
  return dayMap[dayName] ?? 0
}

/** Returns today's local date (YYYY-MM-DD) in a given timezone */
function getLocalDate(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** Returns true if currentTime is within quiet hours (quiet_start inclusive, quiet_end exclusive) */
function isQuietHours(currentTime: string, quietStart: string, quietEnd: string): boolean {
  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  const current = toMinutes(currentTime)
  const start = toMinutes(quietStart)
  const end = toMinutes(quietEnd)

  // Quiet period wraps midnight (e.g. 22:00 – 07:00)
  if (start > end) {
    return current >= start || current < end
  }
  return current >= start && current < end
}

export async function handleNotificationCron(env: Env): Promise<void> {
  const currentUTCMinute = new Date()
  currentUTCMinute.setSeconds(0, 0)

  // ---- Reminder notifications ----
  // Join reminders → users → push_subscriptions
  const { results: reminderRows } = await env.DB.prepare(`
    SELECT
      r.id        AS reminder_id,
      r.user_id,
      u.name      AS user_name,
      r.label,
      r.type,
      r.time      AS reminder_time,
      r.days,
      u.timezone,
      u.quiet_start,
      u.quiet_end,
      ps.endpoint,
      ps.p256dh_key,
      ps.auth_key
    FROM reminders r
    JOIN users u ON r.user_id = u.id
    JOIN push_subscriptions ps ON ps.user_id = u.id
    WHERE r.active = 1
  `).all<ReminderRow>()

  const reminderMessages: NotificationMessage[] = []

  for (const row of reminderRows) {
    const localTime = getCurrentTimeInZone(row.timezone)
    if (localTime !== row.reminder_time) continue

    if (isQuietHours(localTime, row.quiet_start, row.quiet_end)) continue

    const dayIdx = getDayOfWeekInZone(row.timezone)
    if (row.days[dayIdx] !== '1') continue

    reminderMessages.push({
      type: 'reminder',
      userId: row.user_id,
      userName: row.user_name,
      reminderId: row.reminder_id,
      reminderLabel: row.label,
      reminderType: row.type,
      subscriptionEndpoint: row.endpoint,
      subscriptionP256dh: row.p256dh_key,
      subscriptionAuth: row.auth_key,
    })
  }

  // ---- Check-in notifications ----
  // Only send if not already checked in today
  const { results: checkinRows } = await env.DB.prepare(`
    SELECT
      u.id        AS user_id,
      u.name      AS user_name,
      u.checkin_time,
      u.timezone,
      u.quiet_start,
      u.quiet_end,
      ps.endpoint,
      ps.p256dh_key,
      ps.auth_key,
      COUNT(ci.id) AS today_checkin
    FROM users u
    JOIN push_subscriptions ps ON ps.user_id = u.id
    LEFT JOIN check_ins ci ON ci.user_id = u.id AND ci.date = date('now')
    GROUP BY u.id, ps.id
    HAVING today_checkin = 0
  `).all<CheckinRow>()

  const checkinMessages: NotificationMessage[] = []

  for (const row of checkinRows) {
    const localTime = getCurrentTimeInZone(row.timezone)
    if (localTime !== row.checkin_time) continue
    if (isQuietHours(localTime, row.quiet_start, row.quiet_end)) continue

    checkinMessages.push({
      type: 'checkin',
      userId: row.user_id,
      userName: row.user_name,
      subscriptionEndpoint: row.endpoint,
      subscriptionP256dh: row.p256dh_key,
      subscriptionAuth: row.auth_key,
    })
  }

  // Enqueue all messages
  const allMessages = [...reminderMessages, ...checkinMessages]
  if (allMessages.length === 0) return

  // Cloudflare Queues batch send
  await env.NOTIFICATION_QUEUE.sendBatch(
    allMessages.map((msg) => ({ body: msg }))
  )
}

/** Weekly cron — prune stale subscriptions (last_used_at > 30 days ago) */
export async function handlePruneSubscriptions(env: Env): Promise<void> {
  await env.DB.prepare(`
    DELETE FROM push_subscriptions
    WHERE last_used_at IS NOT NULL
      AND last_used_at < datetime('now', '-30 days')
  `).run()
}
