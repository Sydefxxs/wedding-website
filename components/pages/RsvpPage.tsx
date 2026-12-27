import { tr, type Lang } from '@/lib/i18n'
import { getContent } from '@/lib/content'
import { PageHeader } from '@/components/ui/PageHeader'
import { RsvpForm } from '@/app/(site)/rsvp/RsvpForm'

export async function RsvpPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { settings: s } = await getContent(lang)
  return (
    <>
      <PageHeader eyebrow={t('RSVP')} title={s.rsvp.heading} lead={`${s.rsvp.intro} ${t('Kindly reply by {date}', { date: s.rsvpDeadlineLabel })}.`} />
      <section className="container-x pb-24 md:pb-40">
        <RsvpForm
          copy={s.rsvp}
          dateLabel={s.dateLabel}
          deadlineLabel={s.rsvpDeadlineLabel}
          couple={`${s.partnerOne} & ${s.partnerTwo}`}
          contactEmail={s.contactEmail}
        />
      </section>
    </>
  )
}
