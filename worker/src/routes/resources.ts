import { Hono } from 'hono'
import type { Env, Variables, Resource } from '../types'
import { requireAuth } from '../middleware'

const app = new Hono<{ Bindings: Env; Variables: Variables }>()

app.use('*', requireAuth)

/** GET /api/resources — optional ?category= */
app.get('/', async (c) => {
  const category = c.req.query('category')

  let query = 'SELECT * FROM resources WHERE active = 1'
  const params: unknown[] = []

  if (category) {
    query += ' AND category = ?'
    params.push(category)
  }

  query += ' ORDER BY category, sort_order ASC'

  const { results } = await c.env.DB.prepare(query).bind(...params).all<Resource>()
  return c.json(results)
})

export default app
