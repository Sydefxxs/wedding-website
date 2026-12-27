'use client'

import { createContext, use, useId, useRef, useState } from 'react'
import { ImageSquare, UploadSimple } from '@phosphor-icons/react'
import { listPhotos, uploadPhoto } from '@/app/dashboard/actions'
import { Photo } from '@/components/ui/Photo'
import type { PhotoValue } from '@/lib/dashboard/convert'
import { shrinkPhoto } from '@/lib/shrink-photo'
import type { Img } from '@/lib/types'
import { inputClass, smallButton } from './ui'

/** The size is part of every Sanity photo address: …-1600x1067.jpg */
export function toImg(url: string, alt = '', x = 0.5, y = 0.5): Img {
  const m = /-(\d+)x(\d+)\.\w+$/.exec(url)
  return { src: url, alt, width: m ? +m[1] : 1200, height: m ? +m[2] : 1200, hotspot: { x, y } }
}

/** Shrinks and uploads one photo. The error is a sentence to show. */
export async function sendPhoto(file: File): Promise<{ photo: PhotoValue } | { error: string }> {
  const small = await shrinkPhoto(file)
  if (!small) return { error: `“${file.name}” can’t be opened here. Please save it as a JPG and try again.` }
  const form = new FormData()
  form.set('photo', small)
  const res = await uploadPhoto(form).catch(() => null)
  if (!res) return { error: 'The upload was interrupted. Please check your connection and try again.' }
  return res.ok ? { photo: res.photo } : { error: res.error }
}

/** Tells the form around a photo field that an upload is running. */
export const UploadingContext = createContext<(on: boolean) => void>(() => {})

const step = (n: number) => Math.min(1, Math.max(0, Math.round(n * 100) / 100))

export function PhotoField({ value, required, onChange }: { value: PhotoValue | null; required?: boolean; onChange: (v: PhotoValue | null) => void }) {
  const id = useId()
  const file = useRef<HTMLInputElement>(null)
  const setUploading = use(UploadingContext)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [library, setLibrary] = useState<{ assetId: string; url: string }[] | null>(null)

  const upload = async (f?: File) => {
    if (!f) return
    setBusy(true)
    setUploading(true)
    setError('')
    const res = await sendPhoto(f)
    setBusy(false)
    setUploading(false)
    if (file.current) file.current.value = ''
    if ('error' in res) return setError(res.error)
    onChange(res.photo)
  }
  const openLibrary = async () => {
    if (library) return setLibrary(null)
    setBusy(true)
    const found = await listPhotos().catch(() => null)
    setBusy(false)
    if (found) setLibrary(found)
    else setError('Your photos didn’t load. Please try again.')
  }
  const focus = (x: number, y: number) => value && onChange({ ...value, x: step(x), y: step(y) })

  return (
    <div className="space-y-4">
      {value && (
        <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,14rem)_1fr]">
          <div>
            <button
              type="button"
              aria-label="Main spot of the photo. Tap the most important part, or use the arrow keys."
              className="relative block w-full cursor-crosshair overflow-hidden rounded-[2px]"
              onClick={(e) => {
                if (!e.detail) return // Enter or Space, which has no position
                const b = e.currentTarget.getBoundingClientRect()
                focus((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
              }}
              onKeyDown={(e) => {
                const d = ({ ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] } as Record<string, number[]>)[e.key]
                if (!d) return
                e.preventDefault()
                focus(value.x + d[0], value.y + d[1])
              }}
            >
              <Photo image={toImg(value.url, value.alt)} fill={false} sizes="224px" />
              <span aria-hidden className="pointer-events-none absolute size-7 -translate-1/2 rounded-full border-2 border-white bg-night/40" style={{ left: `${value.x * 100}%`, top: `${value.y * 100}%` }} />
            </button>
            <p className="mt-2 text-[0.95rem] text-ink-2">Tap the part that should always stay in view.</p>
          </div>
          <div>
            <label htmlFor={`${id}-alt`} className="mb-2 block font-medium">What’s in the photo?</label>
            <input id={`${id}-alt`} className={inputClass} value={value.alt} maxLength={300} onChange={(e) => onChange({ ...value, alt: e.target.value })} aria-describedby={`${id}-alt-hint`} />
            <p id={`${id}-alt-hint`} className="mt-2 text-[0.95rem] text-ink-2">A few words, read aloud to guests who can’t see it.</p>
            {value.placeholder && <p className="mt-3 text-warning">This is still a stand-in photo.</p>}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} className={smallButton} onClick={() => file.current?.click()}><UploadSimple aria-hidden size={18} /> {busy ? 'One moment…' : value ? 'Upload a new photo' : 'Upload a photo'}</button>
        <button type="button" disabled={busy} aria-expanded={Boolean(library)} className={smallButton} onClick={openLibrary}><ImageSquare aria-hidden size={18} /> Choose one you’ve used</button>
        {value && !required && <button type="button" className={smallButton} onClick={() => onChange(null)}>Take it off</button>}
        <input ref={file} type="file" accept="image/*" aria-label="Upload a photo" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      {library && (
        <ul className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto border border-line p-2 sm:grid-cols-5">
          {library.map((p, i) => (
            <li key={p.assetId}>
              <button type="button" aria-label={`Use photo ${i + 1}`} className="block w-full hover:opacity-80" onClick={() => { onChange({ assetId: p.assetId, url: p.url, alt: value?.assetId === p.assetId ? value.alt : '', x: 0.5, y: 0.5 }); setLibrary(null) }}>
                <Photo image={toImg(p.url)} sizes="150px" className="aspect-square w-full" />
              </button>
            </li>
          ))}
          {!library.length && <li className="col-span-full p-3 text-ink-2">No photos yet.</li>}
        </ul>
      )}
    </div>
  )
}
