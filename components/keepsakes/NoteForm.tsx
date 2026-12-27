'use client'

import { useId, useState, type FormEvent } from 'react'
import { leaveNote } from '@/app/(site)/guestbook/actions'
import { Button } from '@/components/ui/Button'
import { useLang, useT } from '@/lib/i18n/client'
import { LIMITS } from '@/lib/keepsakes/rules'
import { cn } from '@/lib/utils'
import { Status, field, type Said } from './shared'

/** Writes in the guest book, or seals a note for the first anniversary. */
export function NoteForm({ kind, opensOn }: { kind: 'note' | 'capsule'; opensOn?: string }) {
  const t = useT()
  const lang = useLang()
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<Said>(null)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const get = (k: string) => String(new FormData(form).get(k) ?? '')
    setBusy(true)
    setSaid(null)
    const res = await leaveNote({ kind, name: get('name'), message: get('message'), website: get('website') }, lang).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setSaid({ ok: false, text: res?.error ?? t('That didn’t send. Please check your connection and try again.') })
    form.reset()
    setSaid({
      ok: true,
      text: res.demo
        ? t('Preview only: nothing was saved.')
        : kind === 'capsule'
          ? t('Sealed. We’ll read it on {date}.', { date: opensOn ?? '' })
          : t('Thank you! We’ll add it to the guest book after we read it.'),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label htmlFor={`${id}-name`} className="eyebrow block text-ink-2">{t('Your name')}</label>
        <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={LIMITS.name} className={cn(field, 'mt-1')} />
      </div>
      <div>
        <label htmlFor={`${id}-message`} className="eyebrow block text-ink-2">{t('Your message')}</label>
        <textarea id={`${id}-message`} name="message" required rows={5} maxLength={LIMITS.message} className={cn(field, 'mt-1 resize-y')} />
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <Button type="submit" arrow disabled={busy}>{busy ? t('Sending…') : kind === 'capsule' ? t('Seal my note') : t('Sign the guest book')}</Button>
      <Status said={said} />
    </form>
  )
}
