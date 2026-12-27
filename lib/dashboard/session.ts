import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

/** Signed session cookie: "<expiry>.<signature>". Holds no personal data, and can't be made without the server's keys. */
export const SESSION_COOKIE = 'dashboard_session'
export const SESSION_SECONDS = 60 * 60 * 24 * 30
export const MIN_PASSWORD = 12

const sha = (s: string) => createHash('sha256').update(s).digest()
const mac = (key: string, body: string) => createHmac('sha256', sha(key)).update(body).digest('base64url')
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b))

export function createSession(key: string, now = Date.now()) {
  const expires = String(now + SESSION_SECONDS * 1000)
  return `${expires}.${mac(key, expires)}`
}

export function verifySession(key: string, token: string | undefined, now = Date.now()) {
  const [expires, signature, ...rest] = (token ?? '').split('.')
  if (!expires || !signature || rest.length) return false
  return same(signature, mac(key, expires)) && /^\d+$/.test(expires) && Number(expires) > now
}

export const passwordMatches = (typed: string, real: string) => same(typed, real)
