import { Hono } from 'hono'
import type { Env, Variables, CheckIn } from '../types'
import { requireAuth } from '../middleware'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

app.use('*', requireAuth)

/** Returns today's local date for the user based on their timezone */
function getUserLocalDate(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** GET /api/check-ins — list check-ins with optional ?from=&to= */
app.get('/', async (c) => {
  const user = c.get('user')
  const from = c.req.query('from')
  const to = c.req.query('to')

  let query = 'SELECT * FROM check_ins WHERE user_id = ?'
  const params: unknown[] = [user.id]

  if (from) { query += ' AND date >= ?'; params.push(from) }
  if (to) { query += ' AND date <= ?'; params.push(to) }
  query += ' ORDER BY date DESC'

  const { results } = await c.env.DB.prepare(query).bind(...params).all<CheckIn>()
  return c.json(results)
})

/** POST /api/check-ins — submit today's check-in */
app.post('/', async (c) => {
  const user = c.get('user')
  const body = await c.req.json<{ mood: number; note?: string }>().catch(() => ({}))

  if (!body.mood || typeof body.mood !== 'number' || body.mood < 1 || body.mood > 5) {
    return c.json({ error: 'Mood must be between 1 and 5', code: 'INVALID_MOOD' }, 400)
  }

  const date = getUserLocalDate(user.timezone)

  // Check for existing check-in today
  const existing = await c.env.DB.prepare(
    'SELECT id FROM check_ins WHERE user_id = ? AND date = ?'
  ).bind(user.id, date).first()

  if (existing) {
    return c.json({ error: 'Check-in already submitted for today', code: 'ALREADY_CHECKED_IN' }, 409)
  }

  const { customAlphabet } = await import('nanoid')
  const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 21)
  const id = `ci_${nanoid()}`

  await c.env.DB.prepare(
    'INSERT INTO check_ins (id, user_id, date, mood, note) VALUES (?, ?, ?, ?, ?)'
  ).bind(id, user.id, date, body.mood, body.note || null).run()

  const checkin = await c.env.DB.prepare('SELECT * FROM check_ins WHERE id = ?').bind(id).first<CheckIn>()
  return c.json(checkin, 201)
})

export default app
