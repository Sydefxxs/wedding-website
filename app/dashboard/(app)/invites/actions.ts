'use server'

import { refresh, updateTag } from 'next/cache'
import { z } from 'zod'
import { requireOwner } from '@/lib/dashboard/auth'
import { inviteId } from '@/lib/dashboard/invites'
import type { Lang } from '@/lib/i18n'
import { esName } from '@/lib/i18n/fields'
import { INVITE_MESSAGE_MAX, INVITE_STEPS } from '@/lib/invites'
import { toE164 } from '@/lib/phone'
import { isSanityConfigured } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'

export type ActionResult = { ok: true } | { ok: false; error: string }

const NOT_CONNECTED: ActionResult = { ok: false, error: 'The database isn’t connected, so nothing was saved.' }

const Invite = z.object({
  phone: z.string().max(20).refine((p) => toE164(p) === p),
  name: z.string().trim().max(120),
  guestId: z.string().max(128).regex(/^guest\.[\w.-]+$/).optional(),
  step: z.enum(INVITE_STEPS),
})

/** Remembers who was invited. It never sends anything: the text goes out from the owner's own phone. */
export async function recordInvite(input: z.input<typeof Invite>): Promise<ActionResult> {
  await requireOwner()
  const parsed = Invite.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That doesn’t look like a full phone number.' }
  if (!isSanityConfigured) return NOT_CONNECTED
  const { phone, name, guestId, step } = parsed.data
  const _id = inviteId(phone)

  try {
    if (step === 'undo') await writeClient.delete(_id)
    // Checked in the database: someone may have just marked it as sent on another phone
    else if (step === 'cancel') await writeClient.delete({ query: `*[_id == $id && !defined(sentAt)]`, params: { id: _id } })
    else {
      const now = new Date().toISOString()
      await writeClient
        .transaction()
        .createIfNotExists({ _id, _type: 'invite', phone })
        .patch(_id, (p) =>
          p.set({
            [step === 'sent' ? 'sentAt' : 'openedAt']: now,
            ...(name ? { name } : {}),
            ...(guestId ? { guest: { _type: 'reference', _ref: guestId, _weak: true } } : {}),
          }),
        )
        .commit()
    }
  } catch {
    console.error('[invites] could not save an invite') // no details: they could contain the number
    return { ok: false, error: 'We couldn’t save that. Please check your connection and try again.' }
  }
  refresh()
  return { ok: true }
}

const Message = z.string().trim().min(1).max(INVITE_MESSAGE_MAX)

export async function saveInviteMessage(text: string, lang: Lang): Promise<ActionResult> {
  await requireOwner()
  const parsed = Message.safeParse(text)
  const field = lang === 'es' ? esName('inviteMessage') : 'inviteMessage'
  if (!parsed.success) return { ok: false, error: `Please write a message of up to ${INVITE_MESSAGE_MAX} characters.` }
  if (!parsed.data.includes('{link}')) return { ok: false, error: 'Please keep {link} in the message, so guests get your website.' }
  if (!isSanityConfigured) return NOT_CONNECTED
  try {
    // An unpublished Studio draft would put the old wording back when it's published, so it's updated too
    const ids = await writeClient.fetch<string[]>(`*[_id in ["siteSettings", "drafts.siteSettings"]]._id`, {}, { perspective: 'raw', cache: 'no-store' })
    if (!ids.length) return { ok: false, error: 'Your site settings aren’t in the database yet, so nothing was saved.' }
    const tx = writeClient.transaction()
    for (const id of ids) tx.patch(id, (p) => p.set({ [field]: parsed.data }))
    await tx.commit()
  } catch {
    console.error('[invites] could not save the message')
    return { ok: false, error: 'We couldn’t save that. Please check your connection and try again.' }
  }
  updateTag('content')
  return { ok: true }
}
