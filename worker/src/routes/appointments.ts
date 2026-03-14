import { Hono } from 'hono'
import type { Env, Variables, Appointment } from '../types'
import { requireAuth } from '../middleware'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

app.use('*', requireAuth)

/** GET /api/appointments — optional ?from=&to= */
app.get('/', async (c) => {
  const user = c.get('user')
  const from = c.req.query('from')
  const to = c.req.query('to')

  let query = 'SELECT * FROM appointments WHERE user_id = ?'
  const params: unknown[] = [user.id]

  if (from) { query += ' AND date >= ?'; params.push(from) }
  if (to) { query += ' AND date <= ?'; params.push(to) }
  query += ' ORDER BY date ASC, time ASC'

  const { results } = await c.env.DB.prepare(query).bind(...params).all<Appointment>()
  return c.json(results)
})

/** POST /api/appointments */
app.post('/', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{
    type: string
    title: string
    date: string
    time?: string
    notes?: string
  }>().catch(() => ({}))

  if (!body.type || !['mom', 'baby'].includes(body.type))
    return c.json({ error: 'Type must be mom or baby', code: 'INVALID_TYPE' }, 400)
  if (!body.title?.trim())
    return c.json({ error: 'Title required', code: 'TITLE_REQUIRED' }, 400)
  if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date))
    return c.json({ error: 'Valid date required (YYYY-MM-DD)', code: 'INVALID_DATE' }, 400)
  if (body.time && !/^\d{2}:\d{2}$/.test(body.time))
    return c.json({ error: 'Invalid time format (HH:MM)', code: 'INVALID_TIME' }, 400)

  const { customAlphabet } = await import('nanoid')
  const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 21)
  const id = `appt_${nanoid()}`

  await c.env.DB.prepare(
    'INSERT INTO appointments (id, user_id, type, title, date, time, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(id, user.id, body.type, body.title.trim(), body.date, body.time || null, body.notes || null).run()

  const appt = await c.env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first<Appointment>()
  return c.json(appt, 201)
})

/** PATCH /api/appointments/:id */
app.patch('/:id', async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')

  const appt = await c.env.DB.prepare(
    'SELECT * FROM appointments WHERE id = ? AND user_id = ?'
  ).bind(id, user.id).first<Appointment>()

  if (!appt) return c.json({ error: 'Appointment not found', code: 'NOT_FOUND' }, 404)

  const body = await c.req.json<{
    type?: string
    title?: string
    date?: string
    time?: string | null
    notes?: string | null
  }>().catch(() => ({}))

  const updates: string[] = []
  const values: unknown[] = []

  if (body.type !== undefined) {
    if (!['mom', 'baby'].includes(body.type))
      return c.json({ error: 'Type must be mom or baby', code: 'INVALID_TYPE' }, 400)
    updates.push('type = ?'); values.push(body.type)
  }
  if (body.title !== undefined) {
    if (!body.title.trim()) return c.json({ error: 'Title required', code: 'TITLE_REQUIRED' }, 400)
    updates.push('title = ?'); values.push(body.title.trim())
  }
  if (body.date !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date))
      return c.json({ error: 'Valid date required (YYYY-MM-DD)', code: 'INVALID_DATE' }, 400)
    updates.push('date = ?'); values.push(body.date)
  }
  if (body.time !== undefined) {
    updates.push('time = ?'); values.push(body.time || null)
  }
  if (body.notes !== undefined) {
    updates.push('notes = ?'); values.push(body.notes || null)
  }

  if (updates.length === 0) return c.json({ error: 'No fields to update', code: 'NO_UPDATES' }, 400)

  values.push(id, user.id)
  await c.env.DB.prepare(
    `UPDATE appointments SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`
  ).bind(...values).run()

  const updated = await c.env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first<Appointment>()
  return c.json(updated)
})

/** DELETE /api/appointments/:id */
app.delete('/:id', async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')

  const result = await c.env.DB.prepare(
    'DELETE FROM appointments WHERE id = ? AND user_id = ?'
  ).bind(id, user.id).run()

  if (!result.meta.changes) return c.json({ error: 'Appointment not found', code: 'NOT_FOUND' }, 404)

  return c.json({ message: 'Deleted' })
})

export default app
