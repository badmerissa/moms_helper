import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('@/views/OnboardingView.vue'),
    },
    {
      path: '/checkin',
      name: 'checkin',
      component: () => import('@/views/CheckInView.vue'),
    },
    {
      path: '/help',
      name: 'help',
      component: () => import('@/views/HelpView.vue'),
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
    },
    {
      path: '/settings/appointments',
      name: 'appointments',
      component: () => import('@/views/AppointmentsView.vue'),
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: () => import('@/views/PrivacyView.vue'),
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const user = useUserStore()

  if (!user.initialized) {
    await user.load()
  }

  // First-time user — send to onboarding (except if already going there or to privacy)
  if (user.needsOnboarding && to.name !== 'onboarding' && to.name !== 'privacy') {
    return { name: 'onboarding' }
  }

  // Onboarded user trying to hit /onboarding — send home
  if (!user.needsOnboarding && to.name === 'onboarding') {
    return { name: 'home' }
  }
})

export default router
