/**
 * Web Push notification dispatch using VAPID.
 * Uses the Web Crypto API directly — edge compatible, no Node.js deps.
 */

function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let str = ''
  for (const byte of bytes) str += String.fromCharCode(byte)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    str.length + (4 - (str.length % 4)) % 4, '='
  )
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function generateVapidJWT(
  audience: string,
  subject: string,
  publicKeyB64: string,
  privateKeyB64: string
): Promise<string> {
  const header = { alg: 'ES256', typ: 'JWT' }
  const payload = {
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject,
  }

  const encode = (obj: object) =>
    base64UrlEncode(new TextEncoder().encode(JSON.stringify(obj)))

  const unsignedToken = `${encode(header)}.${encode(payload)}`

  // Import private key as JWK (VAPID private keys are raw P-256 private key bytes)
  const privateKeyBytes = base64UrlDecode(privateKeyB64)
  const publicKeyBytes = base64UrlDecode(publicKeyB64)

  // Build JWK from raw key material
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    d: base64UrlEncode(privateKeyBytes),
    x: base64UrlEncode(publicKeyBytes.slice(1, 33)),
    y: base64UrlEncode(publicKeyBytes.slice(33, 65)),
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    cryptoKey,
    new TextEncoder().encode(unsignedToken)
  )

  return `${unsignedToken}.${base64UrlEncode(signature)}`
}

async function generateEncryptionKeyPair(): Promise<{ publicKey: CryptoKey; privateKey: CryptoKey }> {
  return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
}

async function encryptPayload(
  subscription: { p256dh: string; auth: string },
  payload: string
): Promise<{ ciphertext: ArrayBuffer; serverPublicKey: Uint8Array; salt: Uint8Array }> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const { publicKey: serverPublicKey, privateKey: serverPrivateKey } = await generateEncryptionKeyPair()

  const clientPublicKey = await crypto.subtle.importKey(
    'raw',
    base64UrlDecode(subscription.p256dh),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  )

  const sharedSecret = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: clientPublicKey },
    serverPrivateKey,
    256
  )

  const authSecret = base64UrlDecode(subscription.auth)
  const serverPublicKeyBytes = new Uint8Array(
    await crypto.subtle.exportKey('raw', serverPublicKey)
  )
  const clientPublicKeyBytes = base64UrlDecode(subscription.p256dh)

  // HKDF for key derivation (RFC 8291)
  const prk = await hkdf(
    new Uint8Array(sharedSecret),
    authSecret,
    concat(new TextEncoder().encode('WebPush: info\x00'), clientPublicKeyBytes, serverPublicKeyBytes),
    32
  )

  const cek = await hkdf(prk, salt, buildInfo('aesgcm128'), 16)
  const nonce = await hkdf(prk, salt, buildInfo('nonce'), 12)

  const cryptoKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])

  const plaintext = new TextEncoder().encode(payload)
  const paddedPlaintext = new Uint8Array(plaintext.length + 2)
  paddedPlaintext.set([0, 0])  // zero padding
  paddedPlaintext.set(plaintext, 2)

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    cryptoKey,
    paddedPlaintext
  )

  return { ciphertext, serverPublicKey: serverPublicKeyBytes, salt }
}

function buildInfo(type: string): Uint8Array {
  return concat(
    new TextEncoder().encode(`Content-Encoding: ${type}\x00`)
  )
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0)
  const result = new Uint8Array(total)
  let offset = 0
  for (const arr of arrays) {
    result.set(arr, offset)
    offset += arr.length
  }
  return result
}

async function hkdf(
  ikm: Uint8Array,
  salt: Uint8Array,
  info: Uint8Array,
  length: number
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  )
  return new Uint8Array(bits)
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  icon?: string
  badge?: string
}

export async function sendPushNotification(
  subscription: { endpoint: string; p256dh_key: string; auth_key: string },
  payload: PushPayload,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  vapidSubject: string
): Promise<{ success: boolean; shouldDelete: boolean }> {
  const url = new URL(subscription.endpoint)
  const audience = `${url.protocol}//${url.host}`

  const jwt = await generateVapidJWT(audience, vapidSubject, vapidPublicKey, vapidPrivateKey)

  const payloadStr = JSON.stringify(payload)
  const { ciphertext, serverPublicKey, salt } = await encryptPayload(
    { p256dh: subscription.p256dh_key, auth: subscription.auth_key },
    payloadStr
  )

  const response = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `vapid t=${jwt},k=${vapidPublicKey}`,
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aesgcm',
      'Crypto-Key': `dh=${base64UrlEncode(serverPublicKey)}`,
      'Encryption': `salt=${base64UrlEncode(salt)}`,
      'TTL': '86400',
    },
    body: ciphertext,
  })

  return {
    success: response.status === 201 || response.status === 200,
    shouldDelete: response.status === 404 || response.status === 410,
  }
}
