import { Hono } from 'hono'
import type { Env, Variables, Reminder } from '../types'
import { requireAuth } from '../middleware'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

app.use('*', requireAuth)

/** GET /api/reminders */
app.get('/', async (c) => {
  const user = c.get('user')
  const { results } = await c.env.DB.prepare(
    'SELECT * FROM reminders WHERE user_id = ? ORDER BY type, time'
  ).bind(user.id).all<Reminder>()
  return c.json(results)
})

/** PATCH /api/reminders/:id — toggle active, update label/time */
app.patch('/:id', async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')

  const reminder = await c.env.DB.prepare(
    'SELECT * FROM reminders WHERE id = ? AND user_id = ?'
  ).bind(id, user.id).first<Reminder>()

  if (!reminder) {
    return c.json({ error: 'Reminder not found', code: 'NOT_FOUND' }, 404)
  }

  const body = await c.req.json<{
    label?: string
    time?: string
    active?: boolean
  }>().catch(() => ({}))

  const updates: string[] = []
  const values: unknown[] = []

  if (body.label !== undefined) {
    if (!body.label.trim())
      return c.json({ error: 'Label required', code: 'LABEL_REQUIRED' }, 400)
    updates.push('label = ?')
    values.push(body.label.trim())
  }
  if (body.time !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(body.time))
      return c.json({ error: 'Invalid time format (HH:MM)', code: 'INVALID_TIME' }, 400)
    updates.push('time = ?')
    values.push(body.time)
  }
  if (body.active !== undefined) {
    updates.push('active = ?')
    values.push(body.active ? 1 : 0)
  }

  if (updates.length === 0) {
    return c.json({ error: 'No fields to update', code: 'NO_UPDATES' }, 400)
  }

  values.push(id, user.id)
  await c.env.DB.prepare(
    `UPDATE reminders SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`
  ).bind(...values).run()

  const updated = await c.env.DB.prepare('SELECT * FROM reminders WHERE id = ?').bind(id).first<Reminder>()
  return c.json(updated)
})

export default app
