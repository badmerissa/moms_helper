import { Hono } from 'hono'
import type { Env, Variables } from '../types'
import { requireAuth } from '../middleware'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

/** GET /api/push/vapid-public-key — no auth required */
app.get('/vapid-public-key', (c) => {
  return c.json({ publicKey: c.env.VAPID_PUBLIC_KEY })
})

app.use('*', requireAuth)

/** POST /api/push/subscribe — register or update push subscription */
app.post('/subscribe', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{
    endpoint: string
    keys: { p256dh: string; auth: string }
  }>().catch(() => ({}))

  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return c.json({ error: 'Invalid subscription payload', code: 'INVALID_PAYLOAD' }, 400)
  }

  const { customAlphabet } = await import('nanoid')
  const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 21)

  // Upsert — endpoint is unique across all users (one device = one endpoint)
  await c.env.DB.prepare(`
    INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh_key, auth_key)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET
      user_id = excluded.user_id,
      p256dh_key = excluded.p256dh_key,
      auth_key = excluded.auth_key,
      last_used_at = CURRENT_TIMESTAMP
  `).bind(`ps_${nanoid()}`, user.id, body.endpoint, body.keys.p256dh, body.keys.auth).run()

  return c.json({ message: 'Subscription registered' }, 201)
})

/** DELETE /api/push/subscribe — remove push subscription */
app.delete('/subscribe', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{ endpoint?: string }>().catch(() => ({}))

  if (!body.endpoint) {
    return c.json({ error: 'Endpoint required', code: 'ENDPOINT_REQUIRED' }, 400)
  }

  await c.env.DB.prepare(
    'DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?'
  ).bind(body.endpoint, user.id).run()

  return c.json({ message: 'Subscription removed' })
})

export default app
