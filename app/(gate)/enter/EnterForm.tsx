'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import { translate, type Lang } from '@/lib/i18n'
import { enter } from './actions'

export function EnterForm({ next, lang }: { next: string; lang: Lang }) {
  const [error, action, busy] = useActionState(enter, null)
  return (
    <form action={action} className="mt-10">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="password" className="eyebrow block text-ink-2">{translate(lang, 'Password')}</label>
      {/* Shown as plain text on purpose: guests copy it from a card, and it isn't a personal password */}
      <input
        id="password" name="password" type="text" required maxLength={100}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        aria-invalid={Boolean(error)} aria-describedby={error ? 'enter-error' : undefined}
        className="mt-3 w-full border-0 border-b border-line bg-transparent py-3 text-center font-display text-3xl outline-none transition-colors focus:border-primary"
      />
      {error && <p id="enter-error" role="alert" className="mt-4 text-error">{error}</p>}
      <Button type="submit" arrow disabled={busy} className="mt-10">{translate(lang, 'Come in')}</Button>
    </form>
  )
}
