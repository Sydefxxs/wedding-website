import { getContent } from '@/lib/content'
import { tr, type Lang } from '@/lib/i18n'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { PageHeader } from '@/components/ui/PageHeader'
import { Photo } from '@/components/ui/Photo'

export async function WearPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { settings: { wear }, events, outfits } = await getContent(lang)
  const attire = events.find((e) => e.attire)?.attire
  return (
    <>
      <PageHeader eyebrow={attire ? `${t('Attire')}: ${attire}` : t('Attire')} title={wear.heading} lead={wear.intro} />
      <div className="container-x space-y-20 pb-24 md:space-y-28 md:pb-40">
        <Reveal className="grid gap-14 md:grid-cols-2 md:gap-10">
          {wear.yes.length > 0 && <List title={t('Good choices')} items={wear.yes} />}
          {wear.no.length > 0 && <List title={t('Please avoid')} items={wear.no} />}
          {wear.colors && (
            <section>
              <h2 className="text-h2">{t('About colors')}</h2>
              <p className="text-lead mt-5 max-w-[46ch] whitespace-pre-line text-ink-2">{wear.colors}</p>
            </section>
          )}
        </Reveal>
        {outfits.length > 0 && (
          <section aria-labelledby="examples">
            <h2 id="examples" className="mb-10 text-h2">{t('For example')}</h2>
            <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 md:gap-x-8">
              {outfits.map((o) => (
                <figure key={o.id}>
                  <ImageReveal><Photo image={o.image} sizes="(min-width: 768px) 33vw, 50vw" className="aspect-[3/4] w-full" /></ImageReveal>
                  <figcaption className="mt-4">
                    <p className="font-display text-h3">{o.title}</p>
                    {o.note && <p className="mt-1 text-ink-2">{o.note}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h2 className="text-h2">{title}</h2>
      <ul className="mt-5 border-t border-line">
        {items.map((x) => <li key={x} className="text-lead border-b border-line py-4">{x}</li>)}
      </ul>
    </section>
  )
}
