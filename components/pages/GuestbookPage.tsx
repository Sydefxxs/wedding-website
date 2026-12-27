import { GuestBook } from '@/components/keepsakes/GuestBook'
import { Entries } from '@/components/keepsakes/Entries'
import { NoteForm } from '@/components/keepsakes/NoteForm'
import { PageHeader } from '@/components/ui/PageHeader'
import { getContent } from '@/lib/content'
import { longDate } from '@/lib/dashboard/time'
import { tr, type Lang } from '@/lib/i18n'
import { spanishDate } from '@/lib/i18n/content'
import { capsuleOpensAt } from '@/lib/keepsakes/rules'
import { getKeepsakes } from '@/lib/keepsakes/store'

export async function GuestbookPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const [{ settings }, entries] = await Promise.all([getContent(lang), getKeepsakes(['note', 'voice'])])
  const k = settings.keepsakes
  const opensAt = capsuleOpensAt(settings.date)
  const opensOn = (lang === 'es' && spanishDate(opensAt)) || longDate(opensAt)

  return (
    <>
      <PageHeader eyebrow={t('Guest book')} title={k.guestbookHeading} lead={k.guestbookIntro} />

      <section className="container-x grid gap-16 pb-24 md:grid-cols-12 md:pb-32" aria-labelledby="entries-heading">
        {!k.guestbookClosed && <div className="md:col-span-8 lg:col-span-6"><GuestBook /></div>}
        <div className="md:col-span-12">
          <h2 id="entries-heading" className="mb-10 text-h2">{t('From the people we love')}</h2>
          <Entries entries={entries} lang={lang} />
        </div>
      </section>

      {!k.capsuleClosed && (
        <section id="capsule" className="bg-paper-2 py-24 md:py-40" aria-labelledby="capsule-heading">
          <div className="container-x grid gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 id="capsule-heading" className="text-h2">{k.capsuleHeading}</h2>
              <p className="mt-5 max-w-[45ch] whitespace-pre-line text-ink-2">{k.capsuleIntro}</p>
              <p className="mt-8 text-ink-2">{t('Opens on')}<span className="block font-display text-h2 text-gold">{opensOn}</span></p>
            </div>
            <div className="md:col-span-6 md:col-start-7"><NoteForm kind="capsule" opensOn={opensOn} /></div>
          </div>
        </section>
      )}
    </>
  )
}
