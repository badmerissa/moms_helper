<template>
  <div class="app-root">
    <!-- Offline banner -->
    <div v-if="!isOnline" class="offline-banner">
      You're offline — showing cached data
    </div>

    <!-- Notification re-enable banner -->
    <div
      v-if="showNotifBanner"
      class="notif-banner"
    >
      <span>🔔 Enable notifications to get your daily check-in reminder.</span>
      <button @click="enableNotifications">Enable</button>
    </div>

    <!-- Main router view -->
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>

    <!-- Bottom nav (only when logged in and onboarded) -->
    <BottomNav v-if="showNav" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCheckInStore } from '@/stores/checkin'
import { getNotificationPermission, registerPushSubscription, getExistingSubscription } from '@/push'
import BottomNav from '@/components/BottomNav.vue'

const auth = useAuthStore()
const checkin = useCheckInStore()
const route = useRoute()

const isOnline = ref(navigator.onLine)
const showNotifBanner = ref(false)

const showNav = computed(
  () => auth.isLoggedIn && !auth.needsOnboarding &&
    !['login', 'onboarding'].includes(route.name as string)
)

function onOnline() {
  isOnline.value = true
  if (auth.isLoggedIn) checkin.syncPending()
}
function onOffline() { isOnline.value = false }

async function checkNotificationBanner() {
  if (!auth.isLoggedIn || auth.needsOnboarding) return
  const perm = getNotificationPermission()
  if (perm === 'denied' || perm === 'default') {
    const sub = await getExistingSubscription()
    showNotifBanner.value = !sub
  }
}

async function enableNotifications() {
  showNotifBanner.value = false
  await registerPushSubscription()
}

onMounted(async () => {
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  await checkNotificationBanner()
})

onUnmounted(() => {
  window.removeEventListener('online', onOnline)
  window.removeEventListener('offline', onOffline)
})

watch(() => auth.isLoggedIn, async (v) => {
  if (v) await checkNotificationBanner()
})
</script>

<style>
.app-root {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
