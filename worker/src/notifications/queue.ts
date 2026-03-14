/**
 * Queue consumer — receives notification messages, dispatches Web Push.
 */
import type { Env, NotificationMessage } from '../types'
import { sendPushNotification, type PushPayload } from '../push'

function buildPayload(msg: NotificationMessage): PushPayload {
  if (msg.type === 'checkin') {
    return {
      title: `How are you doing, ${msg.userName}? 💜`,
      body: 'Take a moment for yourself — your daily check-in is ready.',
      url: '/checkin',
      icon: '/icon-192.png',
      badge: '/badge-72.png',
    }
  }

  const icon = msg.reminderType === 'water' ? '💧'
    : msg.reminderType === 'medication' ? '💊'
    : msg.reminderType === 'food' ? '🍽️'
    : '🌸'

  return {
    title: `${msg.reminderLabel} ${icon}`,
    body: 'Just a gentle reminder.',
    url: '/',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
  }
}

export async function handleQueueBatch(batch: MessageBatch<NotificationMessage>, env: Env): Promise<void> {
  const deleteEndpoints: string[] = []

  for (const message of batch.messages) {
    const msg = message.body

    const payload = buildPayload(msg)

    const result = await sendPushNotification(
      {
        endpoint: msg.subscriptionEndpoint,
        p256dh_key: msg.subscriptionP256dh,
        auth_key: msg.subscriptionAuth,
      },
      payload,
      env.VAPID_PUBLIC_KEY,
      env.VAPID_PRIVATE_KEY,
      env.VAPID_SUBJECT,
    )

    if (result.shouldDelete) {
      deleteEndpoints.push(msg.subscriptionEndpoint)
    }

    if (result.success || result.shouldDelete) {
      message.ack()

      // Update last_used_at on successful send
      if (result.success) {
        await env.DB.prepare(
          "UPDATE push_subscriptions SET last_used_at = datetime('now') WHERE endpoint = ?"
        ).bind(msg.subscriptionEndpoint).run()
      }
    } else {
      // Let the queue retry
      message.retry()
    }
  }

  // Delete stale subscriptions (410/404 responses)
  if (deleteEndpoints.length > 0) {
    const placeholders = deleteEndpoints.map(() => '?').join(',')
    await env.DB.prepare(
      `DELETE FROM push_subscriptions WHERE endpoint IN (${placeholders})`
    ).bind(...deleteEndpoints).run()
  }
}
