'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowSquareOut, ChatCircleText, CheckSquare, Clock, DownloadSimple, EnvelopeSimple, House, Images, ListChecks, LockSimple, Palette, PencilSimple, QrCode, SignOut, UsersThree } from '@phosphor-icons/react'
import { logout } from '@/app/dashboard/actions'
import { cn } from '@/lib/utils'
import { GuardedLink } from './GuardedLink'

const LINKS = [
  { href: '/dashboard', label: 'Overview', Icon: House },
  { href: '/dashboard/website', label: 'Website', Icon: PencilSimple },
  { href: '/dashboard/colors', label: 'Colors', Icon: Palette },
  { href: '/dashboard/photos', label: 'Guest photos', Icon: Images },
  { href: '/dashboard/messages', label: 'Messages', Icon: ChatCircleText },
  { href: '/dashboard/guests', label: 'Guest list', Icon: UsersThree },
  { href: '/dashboard/rsvps', label: 'RSVPs', Icon: ListChecks },
  { href: '/dashboard/invites', label: 'Invites', Icon: EnvelopeSimple },
  { href: '/dashboard/plan', label: 'Day plan', Icon: Clock },
  { href: '/dashboard/to-do', label: 'To-do and budget', Icon: CheckSquare },
  { href: '/dashboard/cards', label: 'Table cards', Icon: QrCode },
  { href: '/dashboard/password', label: 'Site password', Icon: LockSimple },
  { href: '/dashboard/download', label: 'Keep everything', Icon: DownloadSimple },
]

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const nav = useRef<HTMLElement>(null)
  const on = (href: string) => (href === '/dashboard' ? path === href : path.startsWith(href))

  // On phones the menu is a row that scrolls sideways: keep the current page in view
  useEffect(() => {
    const row = nav.current
    const link = row?.querySelector<HTMLElement>('[aria-current="page"]')
    if (row && link) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.clientWidth) / 2
  }, [path])

  return (
    <div className="md:grid md:min-h-dvh md:grid-cols-[15rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:p-3 focus:text-primary-ink">Skip to content</a>
      <div className="sticky top-0 z-30 border-b border-line bg-night md:flex md:h-dvh md:flex-col md:border-r md:border-b-0 md:py-8">
        <div className="flex items-center justify-between gap-4 px-5 pt-3 md:block md:px-7 md:pt-0">
          <GuardedLink href="/dashboard" className="font-display text-h3">Our wedding</GuardedLink>
          <div className="flex gap-1 md:hidden">
            <a href="/" target="_blank" rel="noreferrer" aria-label="Open the website" className="grid size-11 place-items-center text-ink-2"><ArrowSquareOut size={22} weight="light" /></a>
            <form action={logout}><button aria-label="Sign out" className="grid size-11 place-items-center text-ink-2"><SignOut size={22} weight="light" /></button></form>
          </div>
        </div>
        <nav ref={nav} aria-label="Dashboard" className="relative flex overflow-x-auto px-3 [scrollbar-width:none] md:mt-8 md:flex-1 md:flex-col md:gap-1 md:overflow-visible md:px-4">
          {LINKS.map(({ href, label, Icon }) => (
            <GuardedLink
              key={href}
              href={href}
              aria-current={on(href) ? 'page' : undefined}
              className={cn(
                'flex min-h-12 shrink-0 items-center gap-3 border-b-2 px-3 whitespace-nowrap transition-colors md:rounded-[2px] md:border-b-0',
                on(href) ? 'border-primary text-ink md:bg-paper-2' : 'border-transparent text-ink-2 hover:text-ink',
              )}
            >
              <Icon aria-hidden size={20} weight="light" className={cn('max-md:hidden', on(href) && 'text-gold')} /> {label}
            </GuardedLink>
          ))}
        </nav>
        <div className="hidden space-y-1 px-4 md:block">
          <a href="/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-3 px-3 text-ink-2 hover:text-ink"><ArrowSquareOut aria-hidden size={20} weight="light" /> Open the website</a>
          <form action={logout}><button className="flex min-h-11 w-full items-center gap-3 px-3 text-ink-2 hover:text-ink"><SignOut aria-hidden size={20} weight="light" /> Sign out</button></form>
        </div>
      </div>
      <main id="main" className="min-w-0 px-5 py-8 md:px-10 md:py-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  )
}
