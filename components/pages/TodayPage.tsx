import { getContent } from '@/lib/content'
import { tr, type Lang } from '@/lib/i18n'
import { appleMapsUrl, googleMapsUrl } from '@/lib/utils'
import { NowNext } from '@/components/sections/NowNext'
import { ButtonLink } from '@/components/ui/Button'

/** The home page on the wedding day: what's on now, how to get there, where to share photos. */
export async function TodayPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { settings: s, events } = await getContent(lang)
  const venue = events[0]
  return (
    <div className="container-x pt-44 pb-24 md:pt-48 md:pb-40">
      <header>
        <p className="eyebrow mb-5 text-accent">{s.partnerOne} &amp; {s.partnerTwo} · {s.dateLabel}</p>
        <h1 className="text-h1">{s.day.heading}</h1>
        <p className="text-lead mt-5 max-w-[46ch] whitespace-pre-line text-ink-2">{s.day.message}</p>
      </header>

      <div className="mt-12 grid items-start gap-14 md:mt-16 md:grid-cols-12">
        <section className="md:col-span-7" aria-labelledby="program">
          <h2 id="program" className="sr-only">{t('Schedule')}</h2>
          <NowNext events={events.map(({ id, name, start, end, timeLabel, description }) => ({ id, name, start, end, timeLabel, description }))} />
        </section>

        <div className="space-y-12 md:col-span-4 md:col-start-9">
          {venue && (
            <section aria-labelledby="where">
              <h2 id="where" className="text-h2">{venue.venue}</h2>
              <p className="mt-2 text-ink-2">{venue.address}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href={googleMapsUrl(venue)}>Google Maps</ButtonLink>
                <ButtonLink href={appleMapsUrl(venue)} variant="secondary">Apple Maps</ButtonLink>
              </div>
            </section>
          )}
          <section aria-labelledby="share">
            <h2 id="share" className="text-h2">{t('Share your photos')}</h2>
            <p className="mt-2 text-ink-2">{t('Took a good one? Add it so everyone can see it.')}</p>
            <ButtonLink href="/photos" className="mt-6">{t('Add your photos')}</ButtonLink>
          </section>
          <section aria-labelledby="help">
            <h2 id="help" className="text-h2">{t('Questions?')}</h2>
            <ButtonLink href="/faq" variant="secondary" className="mt-5">{t('Read the answers')}</ButtonLink>
          </section>
        </div>
      </div>
    </div>
  )
}
