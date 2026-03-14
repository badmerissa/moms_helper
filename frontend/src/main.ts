import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './style.css'

const pinia = createPinia()
const app = createApp(App)
app.use(pinia)
app.use(router)
app.mount('#app')

// Listen for Background Sync messages from the service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', async (event) => {
    if (event.data?.type === 'SYNC_CHECK_INS') {
      const { useCheckInStore } = await import('./stores/checkin')
      const checkin = useCheckInStore()
      await checkin.syncPending()
    }
  })
}
