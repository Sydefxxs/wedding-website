import 'server-only'
import { headers } from 'next/headers'

const hits = new Map<string, { n: number; since: number }>()
const WINDOW = 10 * 60_000

/** Per visitor and per server copy, over 10 minutes. Everyone at the venue may share one address, so keep the numbers generous. */
export async function tooMany(what: string, max: number) {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  if (hits.size > 5000) for (const [k, h] of hits) if (now - h.since > WINDOW) hits.delete(k)
  const key = `${what}:${ip}`
  const h = hits.get(key)
  if (!h || now - h.since > WINDOW) {
    hits.set(key, { n: 1, since: now })
    return false
  }
  return ++h.n > max
}
