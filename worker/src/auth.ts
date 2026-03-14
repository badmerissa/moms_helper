/**
 * Custom magic-link auth implementation
 * - Magic link tokens stored in KV (15 min TTL)
 * - Sessions stored in KV (30 day sliding)
 */
import type { Env, Session } from './types'

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60  // 30 days
const MAGIC_LINK_TTL_SECONDS = 15 * 60           // 15 minutes

function randomToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export async function createMagicLinkToken(kv: KVNamespace, email: string): Promise<string> {
  const token = randomToken()
  await kv.put(`magic:${token}`, JSON.stringify({ email }), {
    expirationTtl: MAGIC_LINK_TTL_SECONDS,
  })
  return token
}

export async function verifyMagicLinkToken(kv: KVNamespace, token: string): Promise<string | null> {
  const raw = await kv.get(`magic:${token}`)
  if (!raw) return null
  const { email } = JSON.parse(raw)
  await kv.delete(`magic:${token}`)
  return email
}

export async function createSession(kv: KVNamespace, userId: string, email: string): Promise<string> {
  const sessionToken = randomToken()
  const session: Session = {
    userId,
    email,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  }
  await kv.put(`session:${sessionToken}`, JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SECONDS,
  })
  return sessionToken
}

export async function getSession(kv: KVNamespace, sessionToken: string): Promise<Session | null> {
  const raw = await kv.get(`session:${sessionToken}`)
  if (!raw) return null
  const session: Session = JSON.parse(raw)
  if (Date.now() > session.expiresAt) {
    await kv.delete(`session:${sessionToken}`)
    return null
  }
  // Slide expiry
  await kv.put(`session:${sessionToken}`, JSON.stringify({
    ...session,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  }), { expirationTtl: SESSION_TTL_SECONDS })
  return session
}

export async function deleteSession(kv: KVNamespace, sessionToken: string): Promise<void> {
  await kv.delete(`session:${sessionToken}`)
}

export async function sendMagicLinkEmail(
  env: Env,
  email: string,
  token: string,
  baseUrl: string
): Promise<void> {
  const url = `${baseUrl}/api/auth/verify?token=${token}`

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Your sign-in link for Moms Helper 💜',
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #333;">
  <h1 style="font-size: 24px; color: #7c3aed; margin-bottom: 8px;">Welcome back 💜</h1>
  <p style="color: #666; margin-bottom: 24px;">Click the button below to sign in. This link expires in 15 minutes.</p>
  <a href="${url}" style="display: inline-block; background: #7c3aed; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">Sign in to Moms Helper</a>
  <p style="color: #999; font-size: 13px; margin-top: 24px;">If you didn't request this, you can safely ignore this email.</p>
  <p style="color: #bbb; font-size: 12px;">Or copy this link: ${url}</p>
</body>
</html>`,
      text: `Sign in to Moms Helper: ${url}\n\nThis link expires in 15 minutes. If you didn't request this, ignore this email.`,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Resend API error: ${res.status} ${body}`)
  }
}

export function getSessionTokenFromRequest(req: Request): string | null {
  const cookie = req.headers.get('cookie')
  if (!cookie) return null
  const match = cookie.match(/(?:^|;\s*)session=([^;]+)/)
  return match ? match[1] : null
}

export function setSessionCookie(headers: Headers, token: string): void {
  headers.set(
    'Set-Cookie',
    `session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}; Secure`
  )
}

export function clearSessionCookie(headers: Headers): void {
  headers.set('Set-Cookie', 'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure')
}
