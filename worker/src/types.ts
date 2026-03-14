export interface Env {
  DB: D1Database
  KV: KVNamespace
  NOTIFICATION_QUEUE: Queue
  BETTER_AUTH_SECRET: string
  RESEND_API_KEY: string
  EMAIL_FROM: string
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string
  VAPID_SUBJECT: string  // e.g. mailto:admin@yourapp.com
  ENVIRONMENT?: string
}

export interface User {
  id: string
  email: string
  name: string
  baby_dob: string
  timezone: string
  checkin_time: string
  quiet_start: string
  quiet_end: string
  plan: string
  stripe_customer_id: string | null
  created_at: string
}

export interface CheckIn {
  id: string
  user_id: string
  date: string
  mood: number
  note: string | null
  created_at: string
}

export interface Reminder {
  id: string
  user_id: string
  type: 'medication' | 'water' | 'food' | 'rest'
  label: string
  time: string
  days: string
  active: number
  created_at: string
}

export interface Appointment {
  id: string
  user_id: string
  type: 'mom' | 'baby'
  title: string
  date: string
  time: string | null
  notes: string | null
  created_at: string
}

export interface Resource {
  id: string
  category: string
  title: string
  description: string
  source_name: string
  url: string
  active: number
  sort_order: number
}

export interface PushSubscription {
  id: string
  user_id: string
  endpoint: string
  p256dh_key: string
  auth_key: string
  created_at: string
  last_used_at: string | null
}

// KV session value
export interface Session {
  userId: string
  email: string
  expiresAt: number  // unix timestamp ms
}

// Queue message
export interface NotificationMessage {
  type: 'checkin' | 'reminder'
  userId: string
  userName: string
  reminderId?: string
  reminderLabel?: string
  reminderType?: string
  subscriptionEndpoint: string
  subscriptionP256dh: string
  subscriptionAuth: string
}

export type Variables = {
  user: User
}
