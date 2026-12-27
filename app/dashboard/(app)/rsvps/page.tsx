import type { Metadata } from 'next'
import { CollectionEditor } from '@/components/dashboard/CollectionEditor'
import { DownloadButton } from '@/components/dashboard/GuestTools'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { toValues } from '@/lib/dashboard/convert'
import { RSVPS } from '@/lib/dashboard/fields'
import { headCount, summarize, type Rsvp } from '@/lib/dashboard/rsvp-summary'
import { getGuestsAndRsvps, urlFor } from '@/lib/dashboard/store'
import { shortStamp } from '@/lib/dashboard/time'

export const metadata: Metadata = { title: 'RSVPs' }
export const instant = false

const plural = (n: number | undefined, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : '')
const makeup = (r: Rsvp) => [plural(r.adults, 'adult', 'adults'), plural(r.children, 'child', 'children'), plural(r.plusOnes, 'plus one', 'plus ones')].filter(Boolean).join(', ')

export default async function RsvpsPage() {
  await requireOwner()
  const { guests, rsvps } = await getGuestsAndRsvps()
  const s = summarize(rsvps, guests)
  const current = new Set(s.latest.map((r) => r._id))
  const rows = [
    ['Family', 'Replied by', 'Coming', 'Adults', 'Children', 'Plus ones', 'Total', 'Everyone coming', 'Plus one names', 'Phone', 'Email', 'Song', 'Note', 'Replied on'],
    ...s.latest.map((r) => [r.household, r.name, r.attending ? 'Yes' : 'No', ...[r.adults, r.children, r.plusOnes].map((n) => (r.attending ? n ?? 0 : 0)), headCount(r), r.guestNames, r.plusOneNames, r.phone, r.email, r.song, r.message, r.submittedAt ? shortStamp(r.submittedAt) : '']),
    ...s.waiting.map((g) => [g.household, '', 'No reply yet', '', '', '', '', g.members?.join(', '), '', g.phone]),
  ]
  const totals = [
    [s.people, 'coming in total'],
    [s.adults, 'adults'],
    [s.children, 'children'],
    [s.plusOnes, 'plus ones'],
    [s.declined, s.declined === 1 ? 'family can’t come' : 'families can’t come'],
  ] as const

  return (
    <>
      <PageTitle title="RSVPs" lead="Every reply from the website. If someone tells you in person or by phone, add it here yourself. If a family changes its answer, edit the reply they already have.">
        <DownloadButton name="rsvps" rows={rows} />
      </PageTitle>
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 sm:grid-cols-5">
        {totals.map(([n, label], i) => (
          <div key={label} className={i === 0 ? 'flex flex-col-reverse max-sm:col-span-2' : 'flex flex-col-reverse'}>
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-display text-h2 tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
      <CollectionEditor
        collection={RSVPS}
        search="Search replies"
        filters={[{ value: 'yes', label: 'Coming' }, { value: 'no', label: 'Can’t come' }]}
        empty="No replies yet. They show up here as soon as guests RSVP."
        items={rsvps.map((r) => ({
          id: r._id,
          values: toValues(RSVPS.fields, r as unknown as Record<string, unknown>, urlFor),
          title: r.household || r.name || 'No name',
          subtitle: [r.name, r.attending ? makeup(r) : '', r.submittedAt && shortStamp(r.submittedAt)].filter(Boolean).join(' · '),
          detail: [r.attending && r.guestNames && `Names: ${r.guestNames}`, r.plusOneNames && `Plus one: ${r.plusOneNames}`, r.song && `Song: ${r.song}`, r.message && `Note: ${r.message}`].filter(Boolean).join('. ') || undefined,
          badge: !current.has(r._id) ? { text: 'Replaced by a newer reply', tone: 'quiet' } : r.attending ? { text: `${headCount(r)} coming`, tone: 'good' } : { text: 'Can’t come', tone: 'quiet' },
          group: !current.has(r._id) ? 'old' : r.attending ? 'yes' : 'no',
        }))}
      />
    </>
  )
}
