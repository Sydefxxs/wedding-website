'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import { VideoCamera } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { useLang, useT } from '@/lib/i18n/client'
import { LIMITS } from '@/lib/keepsakes/rules'
import { sendMedia } from '@/lib/keepsakes/send'
import { shrinkVideo } from '@/lib/keepsakes/shrink-video'
import { cn } from '@/lib/utils'
import { Status, field, type Said } from './shared'

/** Sends one short video at a time. */
export function ClipShare({ requiresCode }: { requiresCode: boolean }) {
  const t = useT()
  const lang = useLang()
  const id = useId()
  const [file, setFile] = useState<File | null>(null)
  const [step, setStep] = useState('')
  const [said, setSaid] = useState<Said>(null)
  const input = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!file) return setSaid({ ok: false, text: t('Choose a video first.') })
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (k: string) => String(data.get(k) ?? '')
    setSaid(null)
    setStep(t('Getting your video ready…'))
    const clip = await shrinkVideo(file, (p) => setStep(t('Getting your video ready, {n}%', { n: Math.round(p * 100) }))).catch(() => null)
    if (!clip) {
      setStep('')
      return setSaid({ ok: false, text: t('We couldn’t use that video. Please try a shorter one, or trim it in your photos app first.') })
    }
    setStep(t('Sending…'))
    const res = await sendMedia(clip.blob, { kind: 'video', name: get('name'), message: get('caption'), code: get('code'), seconds: clip.seconds, poster: clip.poster }, lang, (p) => setStep(t('Sending, {n}%', { n: Math.round(p * 100) })))
    setStep('')
    if (!res.ok) return setSaid({ ok: false, text: res.error ?? t('That didn’t send. Please check your connection and try again.') })
    setFile(null)
    if (input.current) input.current.value = ''
    setSaid({ ok: true, text: res.demo ? t('Preview only: nothing was saved.') : t('Thank you! Your clip will show here after we watch it.') })
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-line px-6 py-10 text-center transition-colors hover:border-gold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
        <VideoCamera aria-hidden size={30} weight="light" className="text-gold" />
        <span className="font-display text-h3">{file ? t('Video ready') : t('Choose a video')}</span>
        <span className="max-w-full text-ink-2 [overflow-wrap:anywhere]">{file ? file.name : t('Up to one minute. We’ll keep the first minute of a longer one.')}</span>
        <input ref={input} type="file" accept="video/*" disabled={Boolean(step)} className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setSaid(null) }} />
      </label>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="eyebrow block text-ink-2">{t('Your name')}</label>
          <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={LIMITS.name} className={cn(field, 'mt-1')} />
        </div>
        <div>
          <label htmlFor={`${id}-caption`} className="eyebrow block text-ink-2">{t('Caption (optional)')}</label>
          <input id={`${id}-caption`} name="caption" maxLength={LIMITS.caption} className={cn(field, 'mt-1')} />
        </div>
      </div>
      {requiresCode && (
        <div>
          <label htmlFor={`${id}-code`} className="eyebrow block text-ink-2">{t('Upload code (on your table card)')}</label>
          <input id={`${id}-code`} name="code" autoComplete="off" required className={cn(field, 'mt-1 tracking-[0.2em] uppercase')} />
        </div>
      )}
      <Button type="submit" arrow disabled={Boolean(step)}>{step || t('Share video')}</Button>
      <Status said={said} />
    </form>
  )
}
