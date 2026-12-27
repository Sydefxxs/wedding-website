import 'server-only'
import { createHash } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { isSanityConfigured } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'
import { MIN_PASSWORD, SESSION_COOKIE, SESSION_SECONDS, createSession, passwordMatches, verifySession } from './session'

const password = () => process.env.DASHBOARD_PASSWORD ?? ''

/** The dashboard stays locked until a long enough password is set on the server. */
export const isDashboardReady = () => password().length >= MIN_PASSWORD

/** So the guests' site password can never be the one that opens the dashboard. */
export const isDashboardPassword = (typed: string) => passwordMatches(typed, password())

// Mixing in the write token means a stolen cookie can't be used to guess the password,
// and changing either one signs everybody out.
const signingKey = () => `${password()}\0${process.env.SANITY_API_WRITE_TOKEN ?? ''}`

export async function isOwner() {
  await connection() // the session's expiry is checked against the clock, so never at build time
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  return isDashboardReady() && verifySession(signingKey(), token)
}

/** Call first in EVERY dashboard page and server action. Sends anyone who isn't signed in to the login page. */
export async function requireOwner() {
  if (!(await isOwner())) redirect('/dashboard/login')
}

const WINDOW_MS = 15 * 60_000
const MAX_TRIES = 8
const local = new Map<string, { n: number; since: number }>()

/** Counts this try and says if there were too many. Kept in Sanity so it holds across servers. */
async function tooManyTries() {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  const slot = Math.floor(now / WINDOW_MS)
  const id = createHash('sha256').update(`${signingKey()}\0${ip}`).digest('hex').slice(0, 32)

  const rec = local.get(id)
  const fresh = !rec || now - rec.since > WINDOW_MS ? { n: 1, since: now } : { ...rec, n: rec.n + 1 }
  local.set(id, fresh)
  if (fresh.n > MAX_TRIES) return true
  if (!isSanityConfigured) return false

  try {
    // The dot in the ID keeps the record out of the public API
    const _id = `private.login.${id}.${slot}`
    await writeClient.createIfNotExists({ _id, _type: 'dashboardLogin', tries: 0 })
    const doc = await writeClient.patch(_id).inc({ tries: 1 }).commit<{ tries: number }>()
    return doc.tries > MAX_TRIES
  } catch (err) {
    console.error('[dashboard] could not store login attempt', err)
    return false // the per-server count above still applies
  }
}

export async function signIn(typed: string): Promise<string | null> {
  if (!isDashboardReady()) return 'The dashboard password isn’t set up yet.'
  if (await tooManyTries()) return 'Too many tries. Please wait 15 minutes and try again.'
  if (!passwordMatches(typed, password())) return 'That password isn’t right. Please try again.'
  ;(await cookies()).set(SESSION_COOKIE, createSession(signingKey()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/dashboard',
    maxAge: SESSION_SECONDS,
  })
  return null
}

export async function signOut() {
  ;(await cookies()).delete({ name: SESSION_COOKIE, path: '/dashboard' })
}
