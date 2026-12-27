import type { Metadata } from 'next'
import { requireOwner } from '@/lib/dashboard/auth'
import { getInvitePeople } from '@/lib/dashboard/invites'
import { getContent } from '@/lib/content'
import { siteUrl } from '@/lib/site-url'
import { InviteDesk } from './InviteDesk'

export const metadata: Metadata = { title: 'Invites' }

export const instant = false

export default async function InvitesPage() {
  await requireOwner()
  const [people, { settings: s }] = await Promise.all([getInvitePeople(), getContent()])
  return (
    <InviteDesk
      people={people}
      template={s.inviteMessage}
      details={{ couple: `${s.partnerOne} & ${s.partnerTwo}`, date: s.dateLabel, deadline: s.rsvpDeadlineLabel, link: siteUrl() }}
    />
  )
}
