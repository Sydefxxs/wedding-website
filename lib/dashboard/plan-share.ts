import 'server-only'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { isSanityConfigured } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'
import { requireOwner } from './auth'

/**
 * The day plan's shared link, /plan/<key>. Parents, padrinos and vendors open it without a password,
 * so the key is long and random, lives in a private record, and can be replaced or removed any time.
 */
export const PLAN_SHARE = { _id: 'private.planShare', _type: 'planShare' } as const
export const newPlanKey = () => randomBytes(24).toString('base64url')

export type PlanStep = { _id: string; title: string; start: string; end?: string; place?: string; who?: string; notes?: string; ownersOnly?: boolean }
export type PlanContact = { _id: string; name: string; role?: string; phone?: string; note?: string; ownersOnly?: boolean }

const readKey = () => writeClient.fetch<string | null>(`*[_id == $id][0].key`, { id: PLAN_SHARE._id })

export async function getPlanKey() {
  await requireOwner()
  return readKey()
}

/** What someone holding the link may see, or null if the link isn't valid. */
export async function getSharedPlan(key: string): Promise<{ steps: PlanStep[]; contacts: PlanContact[] } | null> {
  if (!isSanityConfigured || !/^[\w-]{32}$/.test(key)) return null
  const real = await readKey()
  if (!real || real.length !== key.length || !timingSafeEqual(Buffer.from(real), Buffer.from(key))) return null
  const [steps, contacts] = await Promise.all([
    writeClient.fetch<PlanStep[]>(`*[_type == "planItem"] | order(start asc){ _id, title, start, end, place, who, notes, ownersOnly }`),
    writeClient.fetch<PlanContact[]>(`*[_type == "planContact"] | order(name asc){ _id, name, role, phone, note, ownersOnly }`),
  ])
  return { steps: steps.filter((s) => !s.ownersOnly), contacts: contacts.filter((c) => !c.ownersOnly) }
}
