import type { Metadata } from 'next'
import { CollectionEditor } from '@/components/dashboard/CollectionEditor'
import { DownloadButton, ImportGuests } from '@/components/dashboard/GuestTools'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { toValues } from '@/lib/dashboard/convert'
import { GUESTS } from '@/lib/dashboard/fields'
import { summarize } from '@/lib/dashboard/rsvp-summary'
import { getGuestsAndRsvps, urlFor } from '@/lib/dashboard/store'
import { formatPhone } from '@/lib/phone'

export const metadata: Metadata = { title: 'Guest list' }
export const instant = false

const STATUS = {
  yes: { text: 'Coming', tone: 'good' },
  no: { text: 'Can’t come', tone: 'quiet' },
  waiting: { text: 'No reply yet', tone: 'warn' },
} as const

export default async function GuestsPage() {
  await requireOwner()
  const { guests, rsvps } = await getGuestsAndRsvps()
  const { status } = summarize(rsvps, guests)
  const phone = (p?: string) => (p ? formatPhone(p) : '')
  return (
    <>
      <PageTitle title="Guest list" lead="Who you’re inviting, and who still has to answer. Only the two of you can see this.">
        <DownloadButton name="guest-list" rows={[['Family', 'People', 'Cell phone', 'Reply'], ...guests.map((g) => [g.household, g.members?.join('; '), phone(g.phone), STATUS[status[g._id]].text])]} />
      </PageTitle>
      <CollectionEditor
        collection={GUESTS}
        search="Search your guests"
        filters={[{ value: 'waiting', label: 'No reply yet' }, { value: 'yes', label: 'Coming' }, { value: 'no', label: 'Can’t come' }]}
        empty="Your guest list is empty. Add your first family, or many at once from a spreadsheet."
        items={guests.map((g) => ({
          id: g._id,
          values: toValues(GUESTS.fields, g as unknown as Record<string, unknown>, urlFor),
          title: g.household,
          subtitle: [g.members?.join(', '), phone(g.phone) || 'no phone yet'].filter(Boolean).join(' · '),
          badge: STATUS[status[g._id]],
          group: status[g._id],
        }))}
      >
        <ImportGuests />
      </CollectionEditor>
    </>
  )
}
