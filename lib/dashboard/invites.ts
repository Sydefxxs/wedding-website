import 'server-only'
import { createHash } from 'node:crypto'
import { isSanityConfigured } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'
import type { InvitePerson } from '@/lib/invites'
import { toE164 } from '@/lib/phone'
import { privateId } from '@/lib/private-ids'
import { requireOwner } from './auth'
import { summarize } from './rsvp-summary'
import { getGuestsAndRsvps } from './store'

type InviteDoc = { phone: string; name?: string; openedAt?: string; sentAt?: string }

/** One record per number, so texting someone twice never makes a second one. Hashed so the number isn't in the ID. */
export const inviteId = (phone: string) => privateId('invite', createHash('sha256').update(phone).digest('hex').slice(0, 32))

/** Families on the guest list, plus anyone who was invited by typing a number. */
export async function getInvitePeople(): Promise<InvitePerson[]> {
  await requireOwner()
  if (!isSanityConfigured) return []
  const [{ guests, rsvps }, invites] = await Promise.all([
    getGuestsAndRsvps(),
    writeClient.fetch<InviteDoc[]>(`*[_type == "invite" && defined(phone)] | order(coalesce(sentAt, openedAt) desc){ phone, name, openedAt, sentAt }`),
  ])

  const byPhone = new Map(invites.map((i) => [i.phone, i]))
  const reply = summarize(rsvps, guests).status
  const repliedPhones = new Set(rsvps.map((r) => r.phone && toE164(r.phone)))
  const status = (i?: InviteDoc) => ({
    status: i?.sentAt ? ('sent' as const) : i?.openedAt ? ('opened' as const) : ('none' as const),
    at: i?.sentAt ?? i?.openedAt,
  })

  const listed = new Set<string>()
  const families = guests.map((g): InvitePerson => {
    const phone = g.phone ? toE164(g.phone) : null
    if (phone) listed.add(phone)
    return {
      key: g._id,
      guestId: g._id,
      name: g.household,
      phone,
      ...status(phone ? byPhone.get(phone) : undefined),
      replied: reply[g._id] !== 'waiting' || Boolean(phone && repliedPhones.has(phone)),
    }
  })
  const typed = invites
    .filter((i) => !listed.has(i.phone))
    .map((i): InvitePerson => ({ key: i.phone, name: i.name ?? '', phone: i.phone, ...status(i), replied: repliedPhones.has(i.phone) }))
  return [...typed, ...families]
}
