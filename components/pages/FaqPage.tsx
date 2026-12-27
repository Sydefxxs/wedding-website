import { tr, type Lang } from '@/lib/i18n'
import { getContent } from '@/lib/content'
import { PageHeader } from '@/components/ui/PageHeader'
import { Accordion } from '@/components/ui/Accordion'
import { Reveal } from '@/components/motion/Reveal'
import { ButtonLink } from '@/components/ui/Button'

export async function FaqPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { faqs, settings } = await getContent(lang)
  return (
    <>
      <PageHeader eyebrow={t('FAQ')} title={t('Good questions')} lead={t('Everything we think you might wonder. Still stuck? Just ask us.')} />
      <div className="container-x grid gap-14 pb-24 md:grid-cols-12 md:pb-40">
        <Reveal className="md:col-span-7 md:col-start-6 md:row-start-1">
          <Accordion items={faqs} />
        </Reveal>
        <Reveal delay={150} className="md:col-span-4 md:row-start-1">
          <div className="md:sticky md:top-32">
            <p className="text-lead text-ink-2">{t('RSVPs close {date}.', { date: settings.rsvpDeadlineLabel })}</p>
            <ButtonLink href="/rsvp" className="mt-6">{t('RSVP')}</ButtonLink>
          </div>
        </Reveal>
      </div>
    </>
  )
}
