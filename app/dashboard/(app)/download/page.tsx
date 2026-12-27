import type { Metadata } from 'next'
import { DownloadEverything } from '@/components/dashboard/DownloadEverything'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { gatherEverything } from '@/lib/dashboard/everything'

export const metadata: Metadata = { title: 'Keep everything' }
export const instant = false

export default async function DownloadPage() {
  await requireOwner()
  const { counts } = await gatherEverything()
  return (
    <>
      <PageTitle title="Keep everything" lead="Save a copy of every photo, video, message and RSVP on your own computer, so nothing is lost even if you close the website." />
      <dl className="mb-10 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-line py-6 sm:grid-cols-4">
        {counts.map((c) => (
          <div key={c.label} className="flex flex-col-reverse">
            <dt className="text-ink-2">{c.label}</dt>
            <dd className="font-display text-h2 tabular-nums">{c.n}</dd>
          </div>
        ))}
      </dl>
      <DownloadEverything empty={counts.every((c) => c.n === 0)} />
    </>
  )
}
