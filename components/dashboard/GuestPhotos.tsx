'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from '@phosphor-icons/react'
import { setGuestPhotos } from '@/app/dashboard/actions'
import { Photo } from '@/components/ui/Photo'
import type { OwnerGuestPhoto } from '@/lib/dashboard/store'
import { cn } from '@/lib/utils'
import { ConfirmButton } from './FieldInput'
import { toImg } from './PhotoField'
import { dangerButton, smallButton } from './ui'

const TABS = [
  { state: 'waiting', label: 'To approve' },
  { state: 'shown', label: 'On the website' },
  { state: 'hidden', label: 'Hidden' },
] as const

const DONE = { show: 'Guests can see them now.', hide: 'Hidden. They’re off the website, your Gallery page included.', delete: 'Deleted for good, from your Gallery page too.', gallery: 'Added to your Gallery page.' }

export function GuestPhotos({ photos }: { photos: OwnerGuestPhoto[] }) {
  const router = useRouter()
  const [tab, setTab] = useState<OwnerGuestPhoto['state']>(photos.some((p) => p.state === 'waiting') ? 'waiting' : 'shown')
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const shown = photos.filter((p) => p.state === tab)
  const chosen = shown.filter((p) => picked.includes(p.id)).map((p) => p.id)
  const n = chosen.length

  const run = async (what: keyof typeof DONE) => {
    setBusy(true)
    let res: Awaited<ReturnType<typeof setGuestPhotos>> | null = { ok: true }
    for (let i = 0; i < chosen.length && res?.ok; i += 100) res = await setGuestPhotos(chosen.slice(i, i + 100), what).catch(() => null)
    setBusy(false)
    setNotice(res?.ok ? { ok: true, text: DONE[what] } : { ok: false, text: res?.error ?? 'That didn’t work. Please check your connection and try again.' })
    if (res?.ok) setPicked([])
    router.refresh()
  }

  return (
    <div>
      <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.state} type="button" aria-pressed={tab === t.state} onClick={() => { setTab(t.state); setPicked([]); setNotice(null) }} className={cn(smallButton, tab === t.state && 'border-primary text-gold')}>
            {t.label} <span className="text-ink-2 tabular-nums">{photos.filter((p) => p.state === t.state).length}</span>
          </button>
        ))}
      </div>
      <p role="status" className={cn(notice && 'mb-5', notice?.ok ? 'text-success' : 'text-error')}>{notice?.text}</p>

      {shown.length > 0 ? (
        <>
          <div className="sticky top-[6.75rem] z-10 mb-5 flex flex-wrap items-center gap-3 border-y border-line bg-paper py-3 md:top-0">
            <button type="button" className={smallButton} onClick={() => setPicked(n === shown.length ? [] : shown.map((p) => p.id))}>{n === shown.length ? 'Unselect all' : 'Select all'}</button>
            {n ? (
              <>
                <span className="text-ink-2">{n} selected</span>
                {tab !== 'shown' && <button type="button" disabled={busy} className={cn(smallButton, 'border-primary text-gold')} onClick={() => run('show')}>{tab === 'waiting' ? 'Approve' : 'Show to guests'}</button>}
                {tab !== 'hidden' && <button type="button" disabled={busy} className={smallButton} onClick={() => run('hide')}>Hide from guests</button>}
                {tab === 'shown' && <button type="button" disabled={busy} className={smallButton} onClick={() => run('gallery')}>Add to our gallery</button>}
                <ConfirmButton disabled={busy} className={dangerButton} label="Delete" question={`Delete ${n} ${n === 1 ? 'photo' : 'photos'} for good?`} confirm="Yes, delete" onConfirm={() => run('delete')} />
              </>
            ) : (
              <span className="text-ink-2">Tap photos to select them.</span>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {shown.map((p, i) => {
              const on = picked.includes(p.id)
              return (
                <li key={p.id}>
                  <button type="button" aria-pressed={on} aria-label={`Photo ${i + 1} from ${p.name || 'a guest'}${p.caption ? `, ${p.caption}` : ''}`} onClick={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])} className={cn('relative block w-full border-2', on ? 'border-primary' : 'border-transparent')}>
                    <Photo image={toImg(p.url)} sizes="(min-width: 1024px) 240px, 45vw" className="aspect-square w-full" />
                    <span aria-hidden className={cn('absolute top-2 right-2 grid size-7 place-items-center rounded-full border border-white', on ? 'border-primary bg-primary text-primary-ink' : 'bg-night/60')}>{on && <Check size={16} weight="bold" />}</span>
                  </button>
                  <p className="mt-2 text-[0.95rem] break-words">{p.name || 'A guest'}{p.inGallery && <span className="text-ink-2">, in your gallery</span>}</p>
                  {p.caption && <p className="text-[0.95rem] break-words text-ink-2">{p.caption}</p>}
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <p className="border-t border-line py-10 text-ink-2">{tab === 'waiting' ? 'Nothing is waiting for you.' : tab === 'shown' ? 'No guest photos are on the website yet.' : 'You haven’t hidden any photos.'}</p>
      )}
    </div>
  )
}
