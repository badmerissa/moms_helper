<template>
  <div class="page">
    <div class="container">
      <!-- Greeting -->
      <header class="page-header home-header">
        <h1 class="home-greeting">{{ greeting }}, {{ firstName }} 🌸</h1>
        <p class="home-week">{{ postpartumWeek }}</p>
      </header>

      <!-- Hero card: check-in prompt or affirmation -->
      <section class="section">
        <div v-if="!checkin.hasCheckedInToday" class="card hero-card" @click="goCheckIn">
          <div class="hero-icon">💬</div>
          <div>
            <h2>How are you feeling today?</h2>
            <p>Your daily check-in takes under a minute.</p>
          </div>
          <span class="hero-arrow">→</span>
        </div>

        <div v-else class="card hero-card hero-done">
          <div class="hero-icon">💜</div>
          <div>
            <h2>You checked in today</h2>
            <p class="affirmation">{{ affirmation }}</p>
          </div>
        </div>
      </section>

      <!-- Up-next timeline -->
      <section v-if="timelineItems.length" class="section">
        <p class="section-title">Up next today</p>
        <div class="card" style="padding: 0 16px;">
          <div
            v-for="item in timelineItems"
            :key="item.id"
            class="timeline-item"
            :style="item.type === 'appointment' ? 'cursor:pointer' : ''"
            @click="item.type === 'appointment' && router.push('/settings/appointments')"
          >
            <div class="timeline-dot" :class="item.dotClass">{{ item.icon }}</div>
            <div class="timeline-info">
              <div class="timeline-title">{{ item.title }}</div>
              <div class="timeline-sub">{{ item.subtitle }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Empty state -->
      <section v-else-if="checkin.hasCheckedInToday" class="section">
        <div class="card empty-card">
          <p>Nothing else on for today. Rest when you can. 💤</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCheckInStore } from '@/stores/checkin'
import { useAppointmentStore } from '@/stores/appointments'
import { useReminderStore } from '@/stores/reminders'

const router = useRouter()
const auth = useAuthStore()
const checkin = useCheckInStore()
const appointments = useAppointmentStore()
const reminders = useReminderStore()

const firstName = computed(() => auth.user?.name?.split(' ')[0] ?? '')

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
})

const postpartumWeek = computed(() => {
  if (!auth.user?.baby_dob) return ''
  const dob = new Date(auth.user.baby_dob)
  const now = new Date()
  const days = Math.floor((now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24))
  const week = Math.floor(days / 7) + 1
  return `Week ${week}`
})

const affirmations = [
  'You\'re doing a brilliant job.',
  'Every day you show up is enough.',
  'Your baby is lucky to have you.',
  'You\'re stronger than you know.',
  'It\'s okay to take it one hour at a time.',
  'You deserve rest and kindness.',
  'Asking for help is a superpower.',
]
const affirmation = computed(() => {
  const idx = new Date().getDate() % affirmations.length
  return affirmations[idx]
})

interface TimelineItem {
  id: string
  type: 'appointment' | 'reminder'
  icon: string
  dotClass: string
  title: string
  subtitle: string
}

const timelineItems = computed<TimelineItem[]>(() => {
  const items: TimelineItem[] = []

  for (const appt of appointments.upcomingToday) {
    items.push({
      id: appt.id,
      type: 'appointment',
      icon: appt.type === 'mom' ? '👩' : '👶',
      dotClass: appt.type,
      title: appt.title,
      subtitle: [appt.time, appt.type === 'baby' ? 'Baby' : 'Your appointment'].filter(Boolean).join(' · '),
    })
  }

  // Active reminders as timeline items
  for (const r of reminders.activeReminders) {
    items.push({
      id: r.id,
      type: 'reminder',
      icon: r.type === 'water' ? '💧' : r.type === 'medication' ? '💊' : r.type === 'food' ? '🍽️' : '🌸',
      dotClass: 'reminder',
      title: r.label,
      subtitle: r.time,
    })
  }

  return items
    .sort((a, b) => {
      const timeA = a.type === 'appointment'
        ? appointments.upcomingToday.find(x => x.id === a.id)?.time ?? ''
        : reminders.reminders.find(x => x.id === a.id)?.time ?? ''
      const timeB = a.type === 'appointment'
        ? appointments.upcomingToday.find(x => x.id === b.id)?.time ?? ''
        : reminders.reminders.find(x => x.id === b.id)?.time ?? ''
      return timeA.localeCompare(timeB)
    })
    .slice(0, 6)
})

function goCheckIn() {
  router.push('/checkin')
}

onMounted(async () => {
  await Promise.all([
    checkin.load(),
    appointments.load(),
    reminders.load(),
  ])
})
</script>

<style scoped>
.home-header { margin-bottom: 20px; }
.home-greeting { font-size: 1.5rem; color: var(--color-text); }
.home-week { color: var(--color-text-muted); font-size: 0.9rem; margin-top: 2px; }

.hero-card {
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  border: 2px solid var(--color-primary-light);
  transition: border-color 0.15s;
}
.hero-card:hover { border-color: var(--color-primary); }
.hero-card h2 { font-size: 1.05rem; margin-bottom: 2px; }
.hero-card p { font-size: 0.85rem; }
.hero-icon { font-size: 1.75rem; flex-shrink: 0; }
.hero-arrow { font-size: 1.25rem; color: var(--color-primary); margin-left: auto; }

.hero-done { cursor: default; border-color: var(--color-border); }
.hero-done:hover { border-color: var(--color-border); }
.affirmation { font-style: italic; color: var(--color-primary); }

.empty-card { text-align: center; color: var(--color-text-muted); }
</style>
