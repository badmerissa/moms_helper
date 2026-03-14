/**
 * Typed API client wrapping fetch.
 * All requests are relative — Vite proxies /api to the Worker in dev.
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    let code = 'UNKNOWN_ERROR'
    let message = `HTTP ${res.status}`
    try {
      const json = await res.json() as { code?: string; error?: string }
      code = json.code ?? code
      message = json.error ?? message
    } catch { /* ignore */ }
    throw new ApiError(res.status, code, message)
  }

  // 204 No Content
  if (res.status === 204) return undefined as T

  return res.json()
}

const get = <T>(path: string) => request<T>('GET', path)
const post = <T>(path: string, body?: unknown) => request<T>('POST', path, body)
const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, body)
const del = <T>(path: string, body?: unknown) => request<T>('DELETE', path, body)

// ---- Auth ----
export const api = {
  auth: {
    requestMagicLink: (email: string) => post('/auth/magic-link', { email }),
    logout: () => post('/auth/logout'),
  },

  users: {
    me: () => get<User>('/users/me'),
    update: (data: Partial<UserUpdate>) => patch<User>('/users/me', data),
    onboard: (data: OnboardData) => patch<User>('/users/me/onboard', data),
    delete: () => del('/users/me'),
  },

  checkIns: {
    list: (from?: string, to?: string) => {
      const params = new URLSearchParams()
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const qs = params.toString()
      return get<CheckIn[]>(`/check-ins${qs ? `?${qs}` : ''}`)
    },
    submit: (data: { mood: number; note?: string }) => post<CheckIn>('/check-ins', data),
  },

  reminders: {
    list: () => get<Reminder[]>('/reminders'),
    update: (id: string, data: Partial<ReminderUpdate>) => patch<Reminder>(`/reminders/${id}`, data),
  },

  appointments: {
    list: (from?: string, to?: string) => {
      const params = new URLSearchParams()
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const qs = params.toString()
      return get<Appointment[]>(`/appointments${qs ? `?${qs}` : ''}`)
    },
    create: (data: AppointmentCreate) => post<Appointment>('/appointments', data),
    update: (id: string, data: Partial<AppointmentCreate>) => patch<Appointment>(`/appointments/${id}`, data),
    delete: (id: string) => del(`/appointments/${id}`),
  },

  resources: {
    list: (category?: string) => {
      const qs = category ? `?category=${encodeURIComponent(category)}` : ''
      return get<Resource[]>(`/resources${qs}`)
    },
  },

  push: {
    vapidPublicKey: () => get<{ publicKey: string }>('/push/vapid-public-key'),
    subscribe: (sub: PushSubscriptionJSON) => post('/push/subscribe', {
      endpoint: sub.endpoint,
      keys: { p256dh: sub.keys?.p256dh, auth: sub.keys?.auth },
    }),
    unsubscribe: (endpoint: string) => del('/push/subscribe', { endpoint }),
  },
}

// ---- Types ----
export interface User {
  id: string
  email: string
  name: string
  baby_dob: string
  timezone: string
  checkin_time: string
  quiet_start: string
  quiet_end: string
  plan: 'free' | 'premium'
  created_at: string
}

export interface UserUpdate {
  name: string
  baby_dob: string
  timezone: string
  checkin_time: string
  quiet_start: string
  quiet_end: string
}

export interface OnboardData {
  name: string
  baby_dob: string
  timezone?: string
  checkin_time?: string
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

export interface ReminderUpdate {
  label: string
  time: string
  active: boolean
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

export interface AppointmentCreate {
  type: 'mom' | 'baby'
  title: string
  date: string
  time?: string
  notes?: string
}

export interface Resource {
  id: string
  category: string
  title: string
  description: string
  source_name: string
  url: string
}

export interface PushSubscriptionJSON {
  endpoint: string
  keys?: { p256dh?: string; auth?: string } | null
}
