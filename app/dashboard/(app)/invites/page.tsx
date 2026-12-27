import type { Metadata } from 'next'
import { requireOwner } from '@/lib/dashboard/auth'
import { placeholderContent } from '@/content/placeholder'
import { getOwnerSitePassword } from '@/lib/dashboard/store'
import { getInvitePeople } from '@/lib/dashboard/invites'
import { getContent } from '@/lib/content'
import { translate } from '@/lib/i18n'
import { siteUrl } from '@/lib/site-url'
import type { SiteSettings } from '@/lib/types'
import { InviteDesk } from './InviteDesk'

export const metadata: Metadata = { title: 'Invites' }

export const instant = false

export default async function InvitesPage() {
  await requireOwner()
  const [people, { settings: en }, { settings: es }, site] = await Promise.all([getInvitePeople(), getContent(), getContent('es'), getOwnerSitePassword()])
  const details = (s: SiteSettings, link: string) => ({ couple: `${s.partnerOne} & ${s.partnerTwo}`, date: s.dateLabel, deadline: s.rsvpDeadlineLabel, link })
  const starter = placeholderContent.settings.inviteMessage
  return (
    <InviteDesk
      people={people}
      password={site.on ? site.password : ''}
      versions={{
        en: { template: en.inviteMessage, details: details(en, siteUrl()) },
        // Their English wording changed but there's no Spanish one yet: use our Spanish instead of texting English
        es: { template: es.inviteMessage === en.inviteMessage ? translate('es', starter) : es.inviteMessage, details: details(es, `${siteUrl()}/es`) },
      }}
    />
  )
}
