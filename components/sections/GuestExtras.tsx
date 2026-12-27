import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import type { T } from '@/lib/i18n'
import { SiteLink } from '@/lib/i18n/client'
import { Reveal } from '@/components/motion/Reveal'

/** Links to the smaller pages that aren't in the menu. */
export function GuestExtras({ t, quiz, guestbook }: { t: T; quiz: boolean; guestbook: boolean }) {
  const links = [
    { href: '/what-to-wear', title: t('What to wear'), note: t('What our dress code means.') },
    ...(quiz ? [{ href: '/quiz', title: t('How well do you know us?'), note: t('Take our little quiz.') }] : []),
    ...(guestbook ? [{ href: '/guestbook', title: t('Guest book'), note: t('Leave us a few words, or a note for our first anniversary.') }] : []),
  ]
  return (
    <section className="container-x pt-24 md:pt-40" aria-labelledby="extras">
      <h2 id="extras" className="eyebrow mb-6 text-accent">{t('Before you come')}</h2>
      <Reveal as="ul" stagger className="border-t border-line">
        {links.map((l) => (
          <li key={l.href}>
            <SiteLink href={l.href} className="group flex items-baseline gap-6 border-b border-line py-7 md:py-9">
              <span className="flex-1 md:grid md:grid-cols-2 md:items-baseline">
                <span className="block font-display text-h2 transition-transform duration-700 ease-out-expo group-hover:translate-x-3">{l.title}</span>
                <span className="mt-1 block text-ink-2">{l.note}</span>
              </span>
              <ArrowUpRight aria-hidden size={22} weight="light" className="shrink-0 text-ink-2 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" />
            </SiteLink>
          </li>
        ))}
      </Reveal>
    </section>
  )
}
