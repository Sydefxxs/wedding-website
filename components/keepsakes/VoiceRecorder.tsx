'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowCounterClockwise, Microphone, Stop } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { useLang, useT } from '@/lib/i18n/client'
import { LIMITS, MEDIA_TYPES } from '@/lib/keepsakes/rules'
import { sendMedia } from '@/lib/keepsakes/send'
import { cn } from '@/lib/utils'
import { Status, clock, field, type Said } from './shared'

const MAX = LIMITS.voice.seconds
type Take = { blob: Blob; url: string; seconds: number }

/** Records up to two minutes, lets the guest listen first, then sends it. */
export function VoiceRecorder() {
  const t = useT()
  const lang = useLang()
  const id = useId()
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [take, setTake] = useState<Take | null>(null)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<Said>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const gone = useRef(false)

  // Leaving the page turns the microphone off
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      recorder.current?.stream.getTracks().forEach((x) => x.stop())
    }
  }, [])
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url) }, [take])

  const start = async () => {
    setSaid(null)
    // MP4 plays everywhere, so use it where the phone can record it
    const type = typeof MediaRecorder === 'undefined' ? undefined : ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find((x) => MediaRecorder.isTypeSupported(x))
    if (!type || !navigator.mediaDevices?.getUserMedia) return setSaid({ ok: false, text: t('This browser can’t record. Please open the page in Safari or Chrome.') })
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      return setSaid({ ok: false, text: t('We couldn’t use your microphone. Allow it for this site in your browser settings, then try again.') })
    }
    if (gone.current) return stream.getTracks().forEach((x) => x.stop())

    const chunks: Blob[] = []
    const rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 96_000 })
    recorder.current = rec
    const began = Date.now()
    const length = () => Math.min(MAX, (Date.now() - began) / 1000)
    const tick = setInterval(() => {
      setSeconds(length())
      if (length() >= MAX && rec.state === 'recording') rec.stop()
    }, 200)
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    rec.onstop = () => {
      clearInterval(tick)
      stream.getTracks().forEach((x) => x.stop())
      if (gone.current) return
      setRecording(false)
      const base = (rec.mimeType || type).split(';')[0]
      const blob = new Blob(chunks, { type: MEDIA_TYPES.voice.includes(base) ? base : type.split(';')[0] })
      if (!blob.size) return setSaid({ ok: false, text: t('Nothing was recorded. Please try again.') })
      setTake({ blob, url: URL.createObjectURL(blob), seconds: length() })
    }
    setTake(null)
    setSeconds(0)
    rec.start(1000)
    setRecording(true)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!take) return
    const form = e.currentTarget
    setBusy(true)
    setSaid(null)
    const res = await sendMedia(take.blob, { kind: 'voice', name: String(new FormData(form).get('name') ?? ''), seconds: take.seconds }, lang)
    setBusy(false)
    if (!res.ok) return setSaid({ ok: false, text: res.error ?? t('That didn’t send. Your recording is still here, so please try again.') })
    form.reset()
    setTake(null)
    setSaid({ ok: true, text: res.demo ? t('Preview only: nothing was saved.') : t('Thank you! We can’t wait to listen.') })
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex min-h-24 items-center gap-5">
        {take && !recording ? (
          <div className="w-full space-y-3">
            <audio controls src={take.url} className="w-full" aria-label={t('Your recording')} />
            <button type="button" disabled={busy} onClick={start} className="link-draw inline-flex min-h-11 items-center gap-2 text-gold"><ArrowCounterClockwise aria-hidden size={18} weight="light" /> {t('Record again')}</button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={recording ? () => recorder.current?.stop() : start}
              aria-label={recording ? t('Stop recording') : t('Start recording')}
              className={cn('grid size-20 shrink-0 place-items-center rounded-full border transition-colors', recording ? 'border-error text-error' : 'border-gold text-gold hover:bg-gold hover:text-primary-ink')}
            >
              {recording ? <Stop size={30} weight="fill" /> : <Microphone size={32} weight="light" />}
            </button>
            <div>
              <p className="font-display text-h3 tabular-nums" role="timer">{recording ? clock(seconds) : t('Tap to record')}</p>
              <p className="text-ink-2">{t('Up to {n} minutes. You can listen before you send it.', { n: MAX / 60 })}</p>
            </div>
          </>
        )}
      </div>
      {take && !recording && (
        <>
          <div>
            <label htmlFor={`${id}-name`} className="eyebrow block text-ink-2">{t('Your name')}</label>
            <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={LIMITS.name} className={cn(field, 'mt-1')} />
          </div>
          <Button type="submit" arrow disabled={busy}>{busy ? t('Sending…') : t('Send voice message')}</Button>
        </>
      )}
      <Status said={said} />
    </form>
  )
}
