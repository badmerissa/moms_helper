import { Hono } from 'hono'
import type { Env, Variables } from '../types'
import { requireAuth } from '../middleware'
import { deleteSession, getSessionTokenFromRequest } from '../auth'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

app.use('*', requireAuth)

/** GET /api/users/me */
app.get('/me', (c) => {
  const user = c.get('user')
  return c.json({
    id: user.id,
    email: user.email,
    name: user.name,
    baby_dob: user.baby_dob,
    timezone: user.timezone,
    checkin_time: user.checkin_time,
    quiet_start: user.quiet_start,
    quiet_end: user.quiet_end,
    plan: user.plan,
    created_at: user.created_at,
  })
})

/** PATCH /api/users/me — update profile and settings */
app.patch('/me', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{
    name?: string
    baby_dob?: string
    timezone?: string
    checkin_time?: string
    quiet_start?: string
    quiet_end?: string
  }>().catch(() => ({}))

  const updates: string[] = []
  const values: unknown[] = []

  if (body.name !== undefined) {
    if (!body.name.trim()) return c.json({ error: 'Name required', code: 'NAME_REQUIRED' }, 400)
    updates.push('name = ?')
    values.push(body.name.trim())
  }
  if (body.baby_dob !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.baby_dob))
      return c.json({ error: 'Invalid date format (YYYY-MM-DD)', code: 'INVALID_DATE' }, 400)
    updates.push('baby_dob = ?')
    values.push(body.baby_dob)
  }
  if (body.timezone !== undefined) {
    updates.push('timezone = ?')
    values.push(body.timezone)
  }
  if (body.checkin_time !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(body.checkin_time))
      return c.json({ error: 'Invalid time format (HH:MM)', code: 'INVALID_TIME' }, 400)
    updates.push('checkin_time = ?')
    values.push(body.checkin_time)
  }
  if (body.quiet_start !== undefined) {
    updates.push('quiet_start = ?')
    values.push(body.quiet_start)
  }
  if (body.quiet_end !== undefined) {
    updates.push('quiet_end = ?')
    values.push(body.quiet_end)
  }

  if (updates.length === 0) {
    return c.json({ error: 'No fields to update', code: 'NO_UPDATES' }, 400)
  }

  values.push(user.id)
  await c.env.DB.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`)
    .bind(...values)
    .run()

  const updated = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(user.id)
    .first()

  return c.json(updated)
})

/** PATCH /api/users/me/onboard — complete onboarding, seed defaults */
app.patch('/me/onboard', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{
    name: string
    baby_dob: string
    timezone?: string
    checkin_time?: string
  }>().catch(() => ({}))

  if (!body.name?.trim()) return c.json({ error: 'Name required', code: 'NAME_REQUIRED' }, 400)
  if (!body.baby_dob || !/^\d{4}-\d{2}-\d{2}$/.test(body.baby_dob))
    return c.json({ error: 'Valid baby date of birth required', code: 'INVALID_DATE' }, 400)

  const timezone = body.timezone || 'Australia/Sydney'
  const checkin_time = body.checkin_time || '10:00'

  // Update user
  await c.env.DB.prepare(
    'UPDATE users SET name = ?, baby_dob = ?, timezone = ?, checkin_time = ? WHERE id = ?'
  ).bind(body.name.trim(), body.baby_dob, timezone, checkin_time, user.id).run()

  // Seed default reminders — only if none exist yet
  const existing = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM reminders WHERE user_id = ?')
    .bind(user.id)
    .first<{ cnt: number }>()

  if (!existing || existing.cnt === 0) {
    const { customAlphabet } = await import('nanoid')
    const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 21)

    const defaults = [
      { type: 'medication', label: 'your medication', time: '09:00', active: 1 },
      { type: 'water', label: 'drink water', time: '09:00', active: 1 },
      { type: 'water', label: 'drink water', time: '12:00', active: 1 },
      { type: 'water', label: 'drink water', time: '15:00', active: 1 },
      { type: 'water', label: 'drink water', time: '18:00', active: 1 },
    ]

    const stmts = defaults.map((d) =>
      c.env.DB.prepare(
        'INSERT INTO reminders (id, user_id, type, label, time, active) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(`r_${nanoid()}`, user.id, d.type, d.label, d.time, d.active)
    )

    await c.env.DB.batch(stmts)
  }

  const updated = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first()
  return c.json(updated)
})

/** DELETE /api/users/me — hard delete all user data */
app.delete('/me', async (c) => {
  const user = c.get('user')

  // ON DELETE CASCADE handles all related tables
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run()

  // Delete session
  const token = getSessionTokenFromRequest(c.req.raw)
  if (token) await deleteSession(c.env.KV, token)

  return c.json({ message: 'Account deleted' })
})

export default app
