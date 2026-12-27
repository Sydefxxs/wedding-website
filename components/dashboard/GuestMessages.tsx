'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { changeKeepsakes } from '@/app/dashboard/keepsakes-actions'
import type { OwnerKeepsake } from '@/lib/dashboard/keepsakes'
import { shortStamp } from '@/lib/dashboard/time'
import { cn } from '@/lib/utils'
import { ConfirmButton } from './FieldInput'
import { dangerButton, smallButton } from './ui'

const TABS = [
  { state: 'waiting', label: 'To approve', empty: 'Nothing is waiting for you.' },
  { state: 'shown', label: 'On the website', empty: 'Nothing is on the website yet.' },
  { state: 'hidden', label: 'Just for us', empty: 'Nothing here. Messages you keep from guests go here.' },
] as const
const DONE = { show: 'Guests can see it now.', hide: 'Kept just for you. Guests can’t see it.', delete: 'Deleted for good.' }
const KIND = { note: 'Message', voice: 'Voice message', video: 'Video', capsule: 'Sealed note' }

export function GuestMessages({ items }: { items: OwnerKeepsake[] }) {
  const router = useRouter()
  const [tab, setTab] = useState<OwnerKeepsake['state']>(items.some((i) => i.state === 'waiting') ? 'waiting' : 'shown')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const shown = items.filter((i) => i.state === tab)

  const run = async (id: string, what: keyof typeof DONE) => {
    setBusy(true)
    const res = await changeKeepsakes([id], what).catch(() => null)
    setBusy(false)
    setNotice(res?.ok ? { ok: true, text: DONE[what] } : { ok: false, text: res?.error ?? 'That didn’t work. Please check your connection and try again.' })
    router.refresh()
  }

  return (
    <div>
      <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.state} type="button" aria-pressed={tab === t.state} onClick={() => { setTab(t.state); setNotice(null) }} className={cn(smallButton, tab === t.state && 'border-primary text-gold')}>
            {t.label} <span className="text-ink-2 tabular-nums">{items.filter((i) => i.state === t.state).length}</span>
          </button>
        ))}
      </div>
      <p role="status" className={cn(notice && 'mb-5', notice?.ok ? 'text-success' : 'text-error')}>{notice?.text}</p>
      {!shown.length && <p className="border-t border-line py-10 text-ink-2">{TABS.find((t) => t.state === tab)!.empty}</p>}
      <ul className="divide-y divide-line border-y border-line empty:hidden">
        {shown.map((i) => (
          <li key={i.id} className="grid gap-5 py-6 md:grid-cols-[1fr_auto] md:gap-10">
            <div className="min-w-0">
              <p className="mb-3"><span className="font-medium [overflow-wrap:anywhere]">{i.name}</span> <span className="text-[0.95rem] text-ink-2">{KIND[i.kind]}, {shortStamp(i.createdAt)}</span></p>
              {i.kind === 'voice' && <audio controls preload="none" src={`/dashboard/media/${i.id}`} className="w-full max-w-md" aria-label={`Voice message from ${i.name}`} />}
              {i.kind === 'video' && <video controls playsInline preload={i.hasPoster ? 'none' : 'metadata'} poster={i.hasPoster ? `/dashboard/media/${i.id}?poster` : undefined} src={`/dashboard/media/${i.id}`} className="max-h-96 max-w-full bg-night" aria-label={`Video from ${i.name}`} />}
              {i.message && <p className={cn('max-w-[65ch] whitespace-pre-line [overflow-wrap:anywhere]', i.kind !== 'note' && 'mt-3 text-ink-2')}>{i.message}</p>}
            </div>
            <div className="flex flex-wrap content-start gap-3 md:max-w-56 md:justify-end">
              {tab !== 'shown' && <button type="button" disabled={busy} className={cn(smallButton, 'border-primary text-gold')} onClick={() => run(i.id, 'show')}>{tab === 'waiting' ? 'Approve' : 'Show to guests'}</button>}
              {tab !== 'hidden' && <button type="button" disabled={busy} className={smallButton} onClick={() => run(i.id, 'hide')}>Keep just for us</button>}
              <ConfirmButton disabled={busy} className={dangerButton} label="Delete" question="Delete this for good?" confirm="Yes, delete" onConfirm={() => run(i.id, 'delete')} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
