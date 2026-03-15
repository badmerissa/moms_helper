<template>
  <div class="app-root">
    <!-- Notification enable banner (shown if permission not yet asked) -->
    <div v-if="showNotifBanner" class="notif-banner">
      <span>🔔 Enable notifications for your daily check-in reminder.</span>
      <button @click="enableNotifications">Enable</button>
    </div>

    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>

    <BottomNav v-if="showNav" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useReminderStore } from '@/stores/reminders'
import { useCheckInStore } from '@/stores/checkin'
import {
  getNotificationPermission,
  requestNotificationPermission,
  scheduleReminders,
  scheduleCheckinReminder,
} from '@/notifications'
import BottomNav from '@/components/BottomNav.vue'

const route = useRoute()
const user = useUserStore()
const reminders = useReminderStore()
const checkin = useCheckInStore()

const showNotifBanner = ref(false)

const noNavRoutes = new Set(['onboarding', 'privacy'])
const showNav = computed(
  () => !user.needsOnboarding && !noNavRoutes.has(route.name as string)
)

async function enableNotifications() {
  showNotifBanner.value = false
  const granted = await requestNotificationPermission()
  if (granted && user.profile) {
    scheduleReminders(reminders.reminders, user.profile)
    if (!checkin.hasCheckedInToday) scheduleCheckinReminder(user.profile)
  }
}

function maybeShowNotifBanner() {
  const perm = getNotificationPermission()
  showNotifBanner.value = perm === 'default' && !user.needsOnboarding
}

function rescheduleNotifications() {
  if (!user.profile || getNotificationPermission() !== 'granted') return
  scheduleReminders(reminders.reminders, user.profile)
  if (!checkin.hasCheckedInToday) scheduleCheckinReminder(user.profile)
}

onMounted(async () => {
  await user.load()
  if (!user.needsOnboarding) {
    await Promise.all([reminders.load(), checkin.load()])
    maybeShowNotifBanner()
    rescheduleNotifications()
  }

  // Reschedule when app comes back to foreground
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') rescheduleNotifications()
  })
})

// Re-run when user completes onboarding
watch(() => user.needsOnboarding, async (needs) => {
  if (!needs) {
    await Promise.all([reminders.load(), checkin.load()])
    maybeShowNotifBanner()
    rescheduleNotifications()
  }
})
</script>

<style>
.app-root {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
