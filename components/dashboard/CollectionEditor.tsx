'use client'

import { startTransition, useOptimistic, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Eye, EyeSlash, PencilSimple, Plus, UploadSimple, X } from '@phosphor-icons/react'
import { deleteEntry, reorder, saveEntry } from '@/app/dashboard/actions'
import { Photo } from '@/components/ui/Photo'
import { emptyValue, type Values } from '@/lib/dashboard/convert'
import type { Collection } from '@/lib/dashboard/fields'
import { cn } from '@/lib/utils'
import { EntryForm } from './EntryForm'
import { ConfirmButton, IconButton } from './FieldInput'
import { sendPhoto, toImg } from './PhotoField'
import { okToLeave } from './unsaved'
import { dangerButton, inputClass, smallButton } from './ui'

export type Item = {
  id: string
  values: Values
  title: string
  subtitle?: string
  detail?: string
  photo?: string
  badge?: { text: string; tone: 'good' | 'quiet' | 'warn' }
  /** which filter button shows it */
  group?: string
}

type Props = {
  collection: Collection
  items: Item[]
  search?: string
  filters?: { value: string; label: string }[]
  empty: string
  /** starting description for photos added many at once */
  photoAlt?: string
  /** what a new entry starts with, on top of the usual empty boxes */
  defaults?: Values
  /** a toggle field shown as a checkbox on every row, so it can be ticked without opening the entry */
  tick?: { field: string; label: string }
  children?: ReactNode
}

const TONES = { good: 'text-success', quiet: 'text-ink-2', warn: 'text-warning' }
const plain = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** A list you can add to, edit, reorder and delete from. Used for every kind of entry, from events to guests. */
export function CollectionEditor({ collection: c, items, search, filters, empty, photoAlt, defaults, tick, children }: Props) {
  const router = useRouter()
  const [list, setList] = useOptimistic(items)
  const [open, setOpen] = useState<string | null>(null) // an ID, or "new"
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState('')
  const files = useRef<HTMLInputElement>(null)
  const grid = c.kind === 'galleryImage' || c.kind === 'albumPhoto'

  const q = plain(query.trim())
  const shown = list.filter((i) => i.id === open || ((!filter || i.group === filter) && (!q || plain([i.title, i.subtitle, i.detail].join(' ')).includes(q))))
  const blank = { ...Object.fromEntries(c.fields.map((f) => [f.name, emptyValue(f)])), ...defaults }

  const toggle = (id: string) => { if (okToLeave()) setOpen(open === id ? null : id) }

  const move = (i: number, d: number) => {
    const next = [...list]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    startTransition(async () => {
      setList(next)
      const res = await reorder(c.kind, next.map((x) => x.id)).catch(() => null)
      setNotice(res?.ok ? null : { ok: false, text: 'The new order didn’t save. Please try again.' })
      router.refresh()
    })
  }
  const remove = async (item: Item) => {
    const res = await deleteEntry(c.kind, item.id).catch(() => null)
    setNotice(res?.ok ? { ok: true, text: `Deleted “${item.title}”.` } : { ok: false, text: res?.error ?? 'That didn’t delete. Please try again.' })
    if (res?.ok) setOpen(null)
    router.refresh()
  }
  const toggleHidden = async (item: Item) => {
    if (open === item.id) { // its open form would keep showing the old setting
      if (!okToLeave()) return
      setOpen(null)
    }
    const hide = item.values.hidden !== true
    const res = await saveEntry(c.kind, item.id, { hidden: hide }).catch(() => null)
    setNotice(res?.ok ? { ok: true, text: hide ? 'Hidden. Guests can’t see that photo any more.' : 'Guests can see that photo again.' } : { ok: false, text: 'That didn’t save. Please try again.' })
    router.refresh()
  }
  const setTick = (item: Item, on: boolean) => {
    if (open === item.id) { // its open form would keep showing the old setting
      if (!okToLeave()) return
      setOpen(null)
    }
    startTransition(async () => {
      setList(list.map((x) => (x.id === item.id ? { ...x, values: { ...x.values, [tick!.field]: on } } : x)))
      const res = await saveEntry(c.kind, item.id, { [tick!.field]: on }).catch(() => null)
      setNotice(res?.ok ? null : { ok: false, text: res?.error ?? 'That didn’t save. Please try again.' })
      router.refresh()
    })
  }
  const addMany = async (picked: FileList | null) => {
    const all = Array.from(picked ?? [])
    if (!all.length) return
    let added = 0
    const problems: string[] = []
    for (const [i, f] of all.entries()) {
      setBusy(`Adding ${i + 1} of ${all.length}…`)
      const sent = await sendPhoto(f)
      if ('error' in sent) { problems.push(sent.error); continue }
      const res = await saveEntry(c.kind, null, { ...blank, image: { ...sent.photo, alt: photoAlt } }).catch(() => null)
      if (res?.ok) added++
      else problems.push(`“${f.name}” didn’t save.`)
    }
    setBusy('')
    if (files.current) files.current.value = ''
    setNotice({ ok: !problems.length, text: [added ? `${added} ${added === 1 ? 'photo' : 'photos'} added at the end.` : '', ...new Set(problems)].filter(Boolean).join(' ') })
    router.refresh()
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {grid && (
          <>
            <button type="button" disabled={Boolean(busy)} className={cn(smallButton, 'border-primary text-gold')} onClick={() => files.current?.click()}><UploadSimple aria-hidden size={18} /> {busy || 'Add photos'}</button>
            <input ref={files} type="file" accept="image/*" multiple aria-label="Add photos" className="hidden" onChange={(e) => addMany(e.target.files)} />
          </>
        )}
        {!grid && <button type="button" className={cn(smallButton, 'border-primary text-gold')} onClick={() => toggle('new')}>{open === 'new' ? <X aria-hidden size={18} /> : <Plus aria-hidden size={18} />} {open === 'new' ? 'Close' : `Add a ${c.singular}`}</button>}
        {children}
        {search && list.length > 5 && <input type="search" aria-label={search} placeholder={search} value={query} onChange={(e) => setQuery(e.target.value)} className={cn(inputClass, 'sm:ml-auto sm:w-64')} />}
      </div>
      {filters && list.length > 0 && (
        <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
          {[{ value: '', label: 'All' }, ...filters].map((f) => (
            <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)} className={cn(smallButton, filter === f.value && 'border-primary text-gold')}>
              {f.label} <span className="text-ink-2 tabular-nums">{f.value ? list.filter((i) => i.group === f.value).length : list.length}</span>
            </button>
          ))}
        </div>
      )}
      <p role="status" className={cn(notice && 'mb-5', notice?.ok ? 'text-success' : 'text-error')}>{notice?.text}</p>

      {open === 'new' && (
        <div className="mb-6 border border-primary/60 bg-paper-2 p-5 md:p-7">
          <EntryForm kind={c.kind} fields={c.fields} initial={blank} onSaved={() => { setOpen(null); setNotice({ ok: true, text: 'Added.' }) }} />
        </div>
      )}

      {!shown.length && <p className="border-t border-line py-10 text-ink-2">{list.length ? 'Nothing matches.' : empty}</p>}
      <ul className={grid ? 'grid grid-cols-2 gap-4 md:grid-cols-3' : 'divide-y divide-line border-y border-line'}>
        {shown.map((item) => {
          const i = list.indexOf(item)
          const isOpen = open === item.id
          const hidden = item.values.hidden === true
          const arrows = c.ordered && !q && !filter && (
            <>
              <IconButton label={`Move “${item.title}” ${grid ? 'earlier' : 'up'}`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={18} className={grid ? '-rotate-90' : ''} /></IconButton>
              <IconButton label={`Move “${item.title}” ${grid ? 'later' : 'down'}`} disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} className={grid ? '-rotate-90' : ''} /></IconButton>
            </>
          )
          const edit = <button type="button" aria-expanded={isOpen} className={smallButton} onClick={() => toggle(item.id)}>{isOpen ? <X aria-hidden size={18} /> : <PencilSimple aria-hidden size={18} />} {isOpen ? 'Close' : 'Edit'}<span className="sr-only"> “{item.title}”</span></button>
          return (
            <li key={item.id} className={cn(grid ? 'min-w-0' : 'py-4', grid && isOpen && 'col-span-full')}>
              {grid ? (
                <div className={cn(isOpen && 'max-w-xs')}>
                  {item.photo && <div className="relative"><Photo image={toImg(item.photo, item.title)} sizes="(min-width: 768px) 260px, 45vw" className={cn('aspect-[4/5] w-full', hidden && 'opacity-35')} />{hidden && <span className="absolute top-3 left-3 bg-night px-2 py-1 text-[0.95rem]">Hidden</span>}</div>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {arrows}
                    <IconButton label={hidden ? `Show “${item.title}” to guests` : `Hide “${item.title}” from guests`} onClick={() => toggleHidden(item)}>{hidden ? <Eye size={18} /> : <EyeSlash size={18} />}</IconButton>
                    {edit}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                  <div className="flex min-w-0 flex-1 basis-60 items-center gap-4">
                    {tick && (
                      <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                        <input type="checkbox" aria-label={`${tick.label}: ${item.title}`} checked={item.values[tick.field] === true} onChange={(e) => setTick(item, e.target.checked)} className="size-6 accent-primary" />
                      </label>
                    )}
                    {item.photo && <Photo image={toImg(item.photo)} sizes="64px" className="size-16 shrink-0" />}
                    <div className="min-w-0">
                      <p className="font-medium break-words">{item.title}{item.badge && <span className={cn('ml-3 font-normal', TONES[item.badge.tone])}>{item.badge.text}</span>}</p>
                      {item.subtitle && <p className="text-[0.95rem] break-words text-ink-2">{item.subtitle}</p>}
                      {item.detail && <p className="mt-1 max-w-[65ch] text-[0.95rem] break-words whitespace-pre-line">{item.detail}</p>}
                    </div>
                  </div>
                  <div className="flex gap-2">{arrows}{edit}</div>
                </div>
              )}
              {isOpen && (
                <div className="mt-5 border border-line bg-paper-2 p-5 md:p-7">
                  <EntryForm kind={c.kind} id={item.id} fields={c.fields} initial={item.values}>
                    <ConfirmButton className={dangerButton} label="Delete" question={`Delete this ${c.singular} for good?`} confirm="Yes, delete it" onConfirm={() => remove(item)} />
                  </EntryForm>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
