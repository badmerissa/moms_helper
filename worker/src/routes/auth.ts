import { Hono } from 'hono'
import type { Env } from '../types'
import {
  createMagicLinkToken,
  verifyMagicLinkToken,
  createSession,
  deleteSession,
  sendMagicLinkEmail,
  setSessionCookie,
  clearSessionCookie,
  getSessionTokenFromRequest,
} from '../auth'

const app = new Hono<{ Bindings: Env }>()

/** POST /api/auth/magic-link — send magic link email */
app.post('/magic-link', async (c) => {
  const body = await c.req.json<{ email?: string }>().catch(() => ({}))
  const email = body.email?.trim().toLowerCase()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Valid email required', code: 'INVALID_EMAIL' }, 400)
  }

  const token = await createMagicLinkToken(c.env.KV, email)
  const baseUrl = new URL(c.req.url).origin

  await sendMagicLinkEmail(c.env, email, token, baseUrl)

  return c.json({ message: 'Magic link sent' })
})

/** GET /api/auth/verify?token=... — verify magic link, create session */
app.get('/verify', async (c) => {
  const token = c.req.query('token')
  if (!token) {
    return c.json({ error: 'Token required', code: 'TOKEN_REQUIRED' }, 400)
  }

  const email = await verifyMagicLinkToken(c.env.KV, token)
  if (!email) {
    return c.json({ error: 'Invalid or expired link', code: 'TOKEN_INVALID' }, 401)
  }

  // Look up or create user record
  let user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string; name: string }>()

  let isNewUser = false
  let userId: string

  if (!user) {
    // New user — create placeholder; onboarding will fill in name/baby_dob
    const { customAlphabet } = await import('nanoid')
    const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 21)
    userId = `u_${nanoid()}`
    isNewUser = true
    // Insert minimal record; name and baby_dob set during onboarding
    await c.env.DB.prepare(
      'INSERT INTO users (id, email, name, baby_dob, timezone) VALUES (?, ?, ?, ?, ?)'
    ).bind(userId, email, '', '2000-01-01', 'Australia/Sydney').run()
  } else {
    userId = user.id
  }

  const sessionToken = await createSession(c.env.KV, userId, email)
  const headers = new Headers()
  setSessionCookie(headers, sessionToken)

  // Redirect to app — frontend detects isNewUser via /api/users/me having empty name
  const frontendUrl = new URL(c.req.url).origin
  const redirectUrl = isNewUser
    ? `${frontendUrl}/?onboarding=1`
    : `${frontendUrl}/`

  return new Response(null, {
    status: 302,
    headers: { ...Object.fromEntries(headers), Location: redirectUrl },
  })
})

/** POST /api/auth/logout */
app.post('/logout', async (c) => {
  const token = getSessionTokenFromRequest(c.req.raw)
  if (token) {
    await deleteSession(c.env.KV, token)
  }

  const headers = new Headers()
  clearSessionCookie(headers)
  return new Response(JSON.stringify({ message: 'Logged out' }), {
    status: 200,
    headers: { ...Object.fromEntries(headers), 'Content-Type': 'application/json' },
  })
})

export default app
