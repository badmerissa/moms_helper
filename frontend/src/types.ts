export interface UserProfile {
  name: string
  babyDob: string         // YYYY-MM-DD
  timezone: string
  checkinTime: string     // HH:MM
  quietStart: string      // HH:MM
  quietEnd: string        // HH:MM
}

export interface CheckIn {
  id: string
  date: string            // YYYY-MM-DD local date
  mood: number            // 1–5
  note: string | null
  createdAt: string       // ISO timestamp
}

export interface Reminder {
  id: string
  type: 'medication' | 'water' | 'food' | 'rest'
  label: string
  time: string            // HH:MM
  days: string            // '1111111' (Mon–Sun)
  active: boolean
  createdAt: string
}

export interface Appointment {
  id: string
  type: 'mom' | 'baby'
  title: string
  date: string            // YYYY-MM-DD
  time: string | null     // HH:MM
  notes: string | null
  createdAt: string
}

export interface Resource {
  id: string
  category: 'mental_health' | 'physical_recovery' | 'your_body' | 'getting_help'
  title: string
  description: string
  sourceName: string
  url: string
}

export interface PendingCheckIn {
  tempId: string
  mood: number
  note?: string
  submittedAt: number
}
