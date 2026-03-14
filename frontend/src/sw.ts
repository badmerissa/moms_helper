/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
}

// Precache Vite build artifacts
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// App shell — network first, fall back to cache
registerRoute(
  new NavigationRoute(
    new NetworkFirst({
      cacheName: 'app-shell',
      networkTimeoutSeconds: 3,
    })
  )
)

// API resources (help page) — stale-while-revalidate
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/resources'),
  new StaleWhileRevalidate({ cacheName: 'api-resources' })
)

// API calls — network first (offline uses IndexedDB fallback in app)
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    networkTimeoutSeconds: 5,
    plugins: [
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 60 * 60 }),
    ],
  })
)

// Static assets — cache first
registerRoute(
  ({ request }) =>
    request.destination === 'image' ||
    request.destination === 'font' ||
    request.destination === 'style' ||
    request.destination === 'script',
  new CacheFirst({
    cacheName: 'static-assets',
    plugins: [
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 }),
    ],
  })
)

// ---- Push notification handling ----
self.addEventListener('push', (event: PushEvent) => {
  if (!event.data) return

  let payload: { title?: string; body?: string; url?: string; icon?: string; badge?: string }
  try {
    payload = event.data.json()
  } catch {
    payload = { title: 'Moms Helper', body: event.data.text() }
  }

  const title = payload.title ?? 'Moms Helper'
  const options: NotificationOptions = {
    body: payload.body ?? '',
    icon: payload.icon ?? '/icon-192.png',
    badge: payload.badge ?? '/badge-72.png',
    data: { url: payload.url ?? '/' },
    vibrate: [100, 50, 100],
    silent: false,
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

// ---- Notification click — navigate to deep link ----
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close()
  const url = (event.notification.data?.url as string) ?? '/'

  event.waitUntil(
    (self.clients as Clients).matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('navigate' in client && 'focus' in client) {
            return (client as WindowClient).focus().then((c) => c.navigate(url))
          }
        }
        return (self.clients as Clients).openWindow(url)
      })
  )
})

// ---- Background Sync — retry pending check-ins ----
self.addEventListener('sync', (event: SyncEvent) => {
  if (event.tag === 'sync-check-ins') {
    event.waitUntil(syncPendingCheckIns())
  }
})

async function syncPendingCheckIns(): Promise<void> {
  // Signal the app to retry — the actual retry logic lives in checkin store
  const clients = await (self.clients as Clients).matchAll({ type: 'window' })
  for (const client of clients) {
    client.postMessage({ type: 'SYNC_CHECK_INS' })
  }
}
