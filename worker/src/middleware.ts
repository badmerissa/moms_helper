import { createMiddleware } from 'hono/factory'
import type { Env, Variables, User } from './types'
import { getSession, getSessionTokenFromRequest } from './auth'

/** Require a valid session cookie; attaches user to context */
export const requireAuth = createMiddleware<{ Bindings: Env; Variables: Variables }>(
  async (c, next) => {
    const token = getSessionTokenFromRequest(c.req.raw)
    if (!token) {
      return c.json({ error: 'Unauthorised', code: 'UNAUTHORISED' }, 401)
    }

    const session = await getSession(c.env.KV, token)
    if (!session) {
      return c.json({ error: 'Session expired or invalid', code: 'SESSION_INVALID' }, 401)
    }

    const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
      .bind(session.userId)
      .first<User>()

    if (!user) {
      // Session exists but no user row — user deleted or not yet onboarded
      return c.json({ error: 'User not found', code: 'USER_NOT_FOUND' }, 404)
    }

    c.set('user', user)
    await next()
  }
)

/** Entitlement check — always returns true in v1; gates in v2 */
export function checkEntitlement(_user: User, _feature: string): boolean {
  return true
}
