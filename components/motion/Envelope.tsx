'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getLenis } from '@/components/motion/SmoothScroll'
import { Monogram } from '@/components/ui/Monogram'
import { otherLangPath } from '@/lib/i18n'
import { useLang, useT } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'

const SEEN = 'invitation-opened'

/**
 * Runs before the first paint: shows the envelope only on the home page, only the first time.
 * A link ending in /?invitation always shows it, so the couple can see it again.
 * If the page's code never starts (very old phone, lost signal), the envelope gets out of the way.
 */
export const envelopeScript = `(function(){try{
var h=document.documentElement,b=${JSON.stringify(process.env.NEXT_PUBLIC_BASE_PATH ?? '')},p=location.pathname.slice(b.length).replace(/\\/$/,'');
if((p===''||p==='/es')&&!location.hash&&(/[?&]invitation\\b/.test(location.search)||!localStorage.getItem('${SEEN}'))){h.classList.add('envelope-on');
setTimeout(function(){if(!window.__envelope)h.classList.remove('envelope-on')},8000)}}catch(e){}})()`

const done = () => document.documentElement.classList.remove('envelope-on', 'envelope-opening')

/** A sealed envelope over the home page. Tap it: the flap lifts, the card slides out and the site appears. */
export function Envelope({ a, b, dateLabel, location }: { a: string; b: string; dateLabel: string; location: string }) {
  const t = useT()
  const lang = useLang()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    ;(window as unknown as { __envelope?: boolean }).__envelope = true
    if (!document.documentElement.classList.contains('envelope-on')) return
    getLenis()?.stop()
    button.current?.focus({ preventScroll: true })
  }, [])

  const start = () => {
    if (open) return
    setOpen(true)
    try { localStorage.setItem(SEEN, '1') } catch { /* private browsing: they'll see it again next time */ }
    document.documentElement.classList.add('envelope-opening')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => {
      done()
      getLenis()?.start()
      const main = document.getElementById('main')
      main?.setAttribute('tabindex', '-1')
      main?.focus({ preventScroll: true })
    }, still ? 50 : 2900)
  }

  return (
    <div className={cn('envelope', open && 'is-open')} role="dialog" aria-modal="true" aria-label={t('Your invitation')}>
      <p className="eyebrow envelope-text text-gold-light">{t('You’re invited')}</p>
      <button ref={button} type="button" onClick={start} aria-label={t('Open your invitation')} className="envelope-body">
        <span aria-hidden className="envelope-back" />
        <span aria-hidden className="envelope-card">
          <span className="font-display text-[clamp(1.6rem,8vw,2.6rem)] leading-none">{a} <em className="font-light text-rose">&amp;</em> {b}</span>
          <span className="mt-3 text-[0.95rem]">{dateLabel}</span>
          <span className="text-[0.95rem]">{location}</span>
        </span>
        <span aria-hidden className="envelope-front" />
        <span aria-hidden className="envelope-flap" />
        <span aria-hidden className="envelope-seal"><Monogram a={a} b={b} dark className="w-full text-[3.6rem]" /></span>
      </button>
      <div className="envelope-text flex flex-col items-center gap-3">
        <span aria-hidden className="font-display text-h3 italic">{t('Tap to open')}</span>
        <Link href={otherLangPath(pathname)} lang={lang === 'en' ? 'es' : 'en'} className="inline-flex min-h-11 items-center text-ink-2 underline underline-offset-4 hover:text-ink">
          {lang === 'en' ? 'Ver en español' : 'View in English'}
        </Link>
      </div>
    </div>
  )
}
