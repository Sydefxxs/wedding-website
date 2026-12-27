import type { Metadata } from 'next'
import { after } from 'next/server'
import { GuestMessages } from '@/components/dashboard/GuestMessages'
import { PageTitle, Panel } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { clearUnfinished, getCapsule, getOwnerKeepsakes } from '@/lib/dashboard/keepsakes'
import { longDate } from '@/lib/dashboard/time'

export const metadata: Metadata = { title: 'Messages and videos' }
export const instant = false

export default async function MessagesPage() {
  await requireOwner()
  const [items, capsule] = await Promise.all([getOwnerKeepsakes(), getCapsule()])
  after(() => clearUnfinished().catch((err) => console.error('[dashboard] cleanup failed', err)))
  return (
    <>
      <PageTitle title="Messages and videos" lead="Guest book messages, voice messages and video clips. Guests only see the ones you approve." />
      <GuestMessages items={items} />
      <Panel title="Time capsule" className="mt-14">
        {capsule.open ? (
          capsule.notes.length ? (
            <ul className="divide-y divide-line">
              {capsule.notes.map((n) => (
                <li key={n.id} className="py-6">
                  <p className="font-display text-h3 whitespace-pre-line [overflow-wrap:anywhere]">{n.message}</p>
                  <p className="mt-3 text-gold">{n.name}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-ink-2">Nobody left a note.</p>
        ) : (
          <p className="text-ink-2">{!capsule.count ? 'No sealed notes yet. They’ll' : capsule.count === 1 ? '1 sealed note is waiting for you. It will' : `${capsule.count} sealed notes are waiting for you. They’ll`} open here on {longDate(capsule.opensAt)}.</p>
        )}
      </Panel>
    </>
  )
}
