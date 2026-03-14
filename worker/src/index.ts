import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import type { Env } from './types'
import authRoutes from './routes/auth'
import usersRoutes from './routes/users'
import checkinsRoutes from './routes/checkins'
import remindersRoutes from './routes/reminders'
import appointmentsRoutes from './routes/appointments'
import resourcesRoutes from './routes/resources'
import pushRoutes from './routes/push'
import { handleNotificationCron, handlePruneSubscriptions } from './notifications/cron'
import { handleQueueBatch } from './notifications/queue'
import type { NotificationMessage } from './types'

const app = new Hono<{ Bindings: Env }>()

app.use('*', logger())

app.use('/api/*', cors({
  origin: (origin) => origin,  // Reflect origin — Cloudflare Pages domain
  credentials: true,
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Cookie'],
  exposeHeaders: ['Set-Cookie'],
}))

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok' }))

// Routes
app.route('/api/auth', authRoutes)
app.route('/api/users', usersRoutes)
app.route('/api/check-ins', checkinsRoutes)
app.route('/api/reminders', remindersRoutes)
app.route('/api/appointments', appointmentsRoutes)
app.route('/api/resources', resourcesRoutes)
app.route('/api/push', pushRoutes)

// 404 handler for /api/*
app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'Not found', code: 'NOT_FOUND' }, 404)
  }
  // Non-API 404s — let Cloudflare Pages handle SPA routing
  return c.notFound()
})

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err)
  return c.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, 500)
})

const worker = {
  fetch: app.fetch,

  async scheduled(event: ScheduledEvent, env: Env, _ctx: ExecutionContext): Promise<void> {
    if (event.cron === '* * * * *') {
      await handleNotificationCron(env)
    } else if (event.cron === '0 2 * * 0') {
      await handlePruneSubscriptions(env)
    }
  },

  async queue(batch: MessageBatch<NotificationMessage>, env: Env): Promise<void> {
    await handleQueueBatch(batch, env)
  },
}

export default worker
