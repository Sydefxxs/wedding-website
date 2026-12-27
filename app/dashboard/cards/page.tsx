import type { Metadata } from 'next'
import Link from 'next/link'
import QRCode from 'qrcode'
import { PrintButton } from '@/components/dashboard/PrintButton'
import { smallButton } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { getOwnerSitePassword, getUploadCode } from '@/lib/dashboard/store'
import { getContent } from '@/lib/content'
import { tr } from '@/lib/i18n'
import { siteUrl } from '@/lib/site-url'
import { cn } from '@/lib/utils'
import { isSanityConfigured } from '@/sanity/env'

export const metadata: Metadata = { title: 'Table cards' }
export const instant = false

const KINDS = {
  photos: { path: '/photos', label: 'Share photos' },
  today: { path: '/today', label: 'Plan for the day' },
} as const

/** A sheet of 4 cards per letter page. Outside the dashboard frame so only the cards are printed. */
export default async function CardsPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  await requireOwner()
  const kind = (await searchParams).for === 'today' ? 'today' : 'photos'
  const [{ settings: s }, site, code] = await Promise.all([
    getContent(),
    isSanityConfigured ? getOwnerSitePassword() : { on: false, password: '' },
    isSanityConfigured ? getUploadCode() : '',
  ])
  const url = siteUrl() + KINDS[kind].path
  const qr = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 0 })
  const temporary = /localhost|\.vercel\.app/.test(url)
  const [en, es] = [tr('en'), tr('es')]
  const lines = {
    photos: (t: typeof en) => ({ title: t('Share your photos'), text: t('Point your camera at the code and add the photos you take tonight.') }),
    today: (t: typeof en) => ({ title: t('What’s next?'), text: t('Point your camera at the code for tonight’s schedule and directions.') }),
  }[kind]

  return (
    <main className="px-5 py-8 md:px-10 print:p-0">
      <style>{'@page { size: letter; margin: 0 }'}</style>
      <div className="mx-auto mb-10 max-w-4xl print:hidden">
        <Link href="/dashboard" className="text-ink-2 underline underline-offset-4 hover:text-ink">Back to the dashboard</Link>
        <h1 className="mt-6 text-h2">Table cards</h1>
        <p className="mt-2 max-w-[60ch] text-ink-2">Each letter page has 4 cards. Print on thick white paper at 100% size, then cut along the lines.</p>
        <nav aria-label="Which card" className="mt-6 flex flex-wrap gap-3">
          {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => (
            <Link key={k} href={`/dashboard/cards?for=${k}`} aria-current={k === kind ? 'page' : undefined} className={cn(smallButton, k === kind && 'border-primary text-gold')}>{KINDS[k].label}</Link>
          ))}
        </nav>
        {temporary ? (
          <p role="note" className="mt-6 max-w-[60ch] text-warning">Don’t print these yet. The code opens {url.replace(/^https?:\/\//, '')}, which is a temporary address. Once your own domain is connected, this page updates by itself.</p>
        ) : (
          <p className="mt-6 max-w-[60ch] text-ink-2">The code opens {url.replace(/^https?:\/\//, '')}. Scan one from this screen with your phone before you print them all.</p>
        )}
        {(site.on || (kind === 'photos' && code)) && <p className="mt-3 max-w-[60ch] text-ink-2">The cards also show your {[site.on && 'site password', kind === 'photos' && code && 'photo code'].filter(Boolean).join(' and ')}. If you change it later, print the cards again.</p>}
        <div className="mt-6"><PrintButton /></div>
      </div>
      <div className="overflow-x-auto print:overflow-visible">
        <div className="table-cards mx-auto">
          {[0, 1, 2, 3].map((i) => (
            <section key={i} aria-hidden={i > 0} className="table-card">
              <p className="font-display text-2xl">{s.partnerOne} & {s.partnerTwo}</p>
              <div className="table-card-qr" role="img" aria-label={`QR code that opens ${url}`} dangerouslySetInnerHTML={{ __html: qr }} />
              {[lines(en), lines(es)].map((l, n) => (
                <div key={n} lang={n ? 'es' : 'en'}>
                  <p className={cn('font-display leading-tight', n ? 'text-xl italic' : 'text-3xl')}>{l.title}</p>
                  <p className="mt-1 text-sm leading-snug">{l.text}</p>
                </div>
              ))}
              {(site.on || (kind === 'photos' && code)) && (
                <p className="text-sm font-medium">
                  {site.on && <span className="block">{en('Password')} · {es('Password')}: {site.password}</span>}
                  {kind === 'photos' && code && <span className="block">{en('Photo code')} · {es('Photo code')}: {code}</span>}
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
