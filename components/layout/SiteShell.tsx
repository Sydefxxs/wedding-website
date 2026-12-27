import type { Metadata, Viewport } from 'next'
import { cormorant, jost } from '@/app/fonts'
import { getContent } from '@/lib/content'
import { getPhase } from '@/lib/get-phase'
import { tr, type Lang } from '@/lib/i18n'
import { LangProvider } from '@/lib/i18n/client'
import { siteUrl } from '@/lib/site-url'
import { Offline } from '@/components/layout/Offline'
import { Nav } from '@/components/layout/Nav'
import { Footer } from '@/components/layout/Footer'
import { Envelope, envelopeScript } from '@/components/motion/Envelope'
import { SmoothScroll } from '@/components/motion/SmoothScroll'
import { COLOR_FIELDS, colorCss, isHex } from '@/lib/colors'

export async function siteMetadata(lang: Lang): Promise<Metadata> {
  const { settings: s } = await getContent(lang)
  const couple = `${s.partnerOne} & ${s.partnerTwo}`
  const title = s.lastName ? `${couple} ${s.lastName}` : couple
  const description = `${s.dateLabel} · ${s.location}. ${s.tagline}`
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${couple}` },
    description,
    openGraph: { title, description, type: 'website', locale: lang === 'es' ? 'es_US' : 'en_US' },
    twitter: { card: 'summary_large_image', title, description },
    // Search engines may list only the home page (homeMetadata below); every other page stays out
    robots: { index: false, follow: false },
  }
}

/**
 * The home page is the one page Google may list, so the site can be found by our names.
 * The free GitHub Pages preview is a copy, so it stays out.
 */
export function homeMetadata(lang: Lang): Metadata {
  if (process.env.NEXT_PUBLIC_BASE_PATH) return {}
  return {
    robots: { index: true, follow: true },
    alternates: { canonical: lang === 'es' ? '/es' : '/', languages: { en: '/', es: '/es', 'x-default': '/' } },
  }
}

export async function siteViewport(): Promise<Viewport> {
  const { settings } = await getContent()
  const bg = settings.colors?.background
  return { themeColor: isHex(bg) ? bg : COLOR_FIELDS[0].default }
}

/** Everything around the page (menu, footer, fonts, colors), shared by the English and Spanish sites. */
export async function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const [{ settings }, phase] = await Promise.all([getContent(lang), getPhase()])
  const envelope = settings.envelope && phase === 'before'
  const t = tr(lang)
  return (
    <html lang={lang} className={`${cormorant.variable} ${jost.variable}`} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- this is a root layout, just not in layout.tsx */}
      <head>
        {/* Only hide-then-reveal content once we know JS is running */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        {envelope && <script dangerouslySetInnerHTML={{ __html: envelopeScript }} />}
        {/* Colors picked in the Studio (Site Settings → Colors) override the defaults in globals.css */}
        {colorCss(settings.colors) && <style dangerouslySetInnerHTML={{ __html: colorCss(settings.colors) }} />}
      </head>
      <body>
        <LangProvider lang={lang}>
          <SmoothScroll />
          {envelope && <Envelope a={settings.partnerOne} b={settings.partnerTwo} dateLabel={settings.dateLabel} location={settings.location} />}
          <Nav links={settings.nav} a={settings.partnerOne} b={settings.partnerTwo} dateLabel={settings.dateLabel} banner={settings.banner} rsvpOpen={phase === 'before'} />
          <main id="main">{children}</main>
          <Footer s={settings} t={t} rsvpOpen={phase === 'before'} />
          <Offline />
        </LangProvider>
      </body>
    </html>
  )
}
