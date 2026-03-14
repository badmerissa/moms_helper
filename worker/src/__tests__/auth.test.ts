import { describe, it, expect, beforeEach } from 'vitest'
import {
  createMagicLinkToken,
  verifyMagicLinkToken,
  createSession,
  getSession,
  deleteSession,
  getSessionTokenFromRequest,
} from '../auth'

// Mock KV namespace
function mockKV() {
  const store = new Map<string, { value: string; ttl?: number }>()
  return {
    async put(key: string, value: string, opts?: { expirationTtl?: number }) {
      store.set(key, { value, ttl: opts?.expirationTtl })
    },
    async get(key: string) {
      return store.get(key)?.value ?? null
    },
    async delete(key: string) {
      store.delete(key)
    },
  } as unknown as KVNamespace
}

describe('magic link tokens', () => {
  it('creates and verifies a token', async () => {
    const kv = mockKV()
    const token = await createMagicLinkToken(kv, 'test@example.com')
    expect(token).toHaveLength(64)

    const email = await verifyMagicLinkToken(kv, token)
    expect(email).toBe('test@example.com')
  })

  it('invalidates token after use', async () => {
    const kv = mockKV()
    const token = await createMagicLinkToken(kv, 'test@example.com')
    await verifyMagicLinkToken(kv, token)
    const again = await verifyMagicLinkToken(kv, token)
    expect(again).toBeNull()
  })

  it('returns null for unknown token', async () => {
    const kv = mockKV()
    const result = await verifyMagicLinkToken(kv, 'nonexistent')
    expect(result).toBeNull()
  })
})

describe('sessions', () => {
  it('creates and retrieves a session', async () => {
    const kv = mockKV()
    const token = await createSession(kv, 'user_123', 'test@example.com')
    expect(token).toHaveLength(64)

    const session = await getSession(kv, token)
    expect(session).not.toBeNull()
    expect(session?.userId).toBe('user_123')
    expect(session?.email).toBe('test@example.com')
  })

  it('deletes a session', async () => {
    const kv = mockKV()
    const token = await createSession(kv, 'user_123', 'test@example.com')
    await deleteSession(kv, token)
    const session = await getSession(kv, token)
    expect(session).toBeNull()
  })
})

describe('getSessionTokenFromRequest', () => {
  it('extracts session token from cookie', () => {
    const req = new Request('https://example.com', {
      headers: { Cookie: 'session=abc123; other=val' },
    })
    expect(getSessionTokenFromRequest(req)).toBe('abc123')
  })

  it('returns null with no cookie', () => {
    const req = new Request('https://example.com')
    expect(getSessionTokenFromRequest(req)).toBeNull()
  })
})
