import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { apiVersion, dataset, projectId } from '@/sanity/env'

/** One password for the whole site. The dashboard writes it; proxy.ts asks for it. Server only. */
export const SITE_COOKIE = 'site_pass'
export const SITE_COOKIE_SECONDS = 60 * 60 * 24 * 365
// The dot keeps this record out of Sanity's public API
export const SITE_PASSWORD_ID = 'settings.sitePassword'
export const MIN_SITE_PASSWORD = 6

export type SitePassword = { on: boolean; password: string }
const OFF: SitePassword = { on: false, password: '' }

const token = () => process.env.SANITY_API_WRITE_TOKEN ?? ''

/** Guests type on phones: capitals, accents and spaces don't matter. */
export const normalizePassword = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase()

/** The cookie proves someone knew the password without holding it. A new password signs everybody out. */
export const passValue = (password: string, key = token()) => createHmac('sha256', key).update(`site\0${normalizePassword(password)}`).digest('base64url')

export function sameText(a: string, b: string) {
  const sha = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(sha(a), sha(b))
}

let saved: { value: SitePassword; at: number } | null = null
let loading: Promise<SitePassword> | null = null
const FRESH_MS = 30_000

async function load(): Promise<SitePassword> {
  const query = `*[_id == "${SITE_PASSWORD_ID}"][0]{ on, password }`
  const res = await fetch(`https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(3000),
  })
  if (!res.ok) throw new Error(`Sanity answered ${res.status}`)
  const { result } = (await res.json()) as { result: Partial<SitePassword> | null }
  const password = result?.password ?? ''
  return { on: Boolean(result?.on && normalizePassword(password)), password }
}

/**
 * The current password, remembered for 30 seconds. If Sanity can't be reached, the last known answer still counts;
 * a server that never got one lets people in, because a database hiccup must not lock every guest out on the wedding day.
 */
export async function getSitePassword(): Promise<SitePassword> {
  if (!projectId || !token()) return OFF
  if (saved && Date.now() - saved.at < FRESH_MS) return saved.value
  loading ??= load()
    .then((value) => { saved = { value, at: Date.now() }; return value })
    .catch((err) => {
      console.error('[site password] could not be read', err instanceof Error ? err.message : err)
      // Keep the old answer a little longer instead of asking again on every request
      if (saved) saved = { value: saved.value, at: Date.now() - FRESH_MS + 5000 }
      return saved?.value ?? OFF
    })
    .finally(() => { loading = null })
  return loading
}

/** Where to go after the password: only pages of this site, never another address. */
export function safeNext(next: unknown) {
  const s = typeof next === 'string' ? next : ''
  if (!/^\/(?![/\\])[^\\\s]*$/.test(s) || s.length > 500 || /^\/enter(?![\w-])/.test(s)) return '/'
  return s
}
