import { getContent } from '@/lib/content'
import { tr, type Lang } from '@/lib/i18n'
import { GalleryStrip } from '@/components/sections/GalleryStrip'
import { ImageReveal } from '@/components/motion/ImageReveal'
import { Reveal } from '@/components/motion/Reveal'
import { SplitReveal } from '@/components/motion/SplitReveal'
import { ButtonLink } from '@/components/ui/Button'
import { Photo } from '@/components/ui/Photo'

/** The home page from the morning after the wedding. */
export async function ThankYouPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { settings: s, gallery, album } = await getContent(lang)
  const tall = s.thanks.image.height > s.thanks.image.width
  return (
    <>
      <section className="container-x grid items-center gap-12 pt-44 pb-24 md:grid-cols-12 md:pt-48 md:pb-40">
        <div className={tall ? 'md:col-span-6' : 'md:col-span-5'}>
          <p className="eyebrow mb-6 text-accent">{s.dateLabel}</p>
          <h1 className="text-h1"><SplitReveal text={s.thanks.heading} by="word" immediate delay={150} /></h1>
          <Reveal immediate delay={400}>
            {s.thanks.message.split(/\n\s*\n/).map((p, i) => <p key={i} className="text-lead mt-6 max-w-[46ch] text-ink-2">{p}</p>)}
            <p className="mt-8 font-display text-h3 italic text-gold-light">{t('With love,')} {s.partnerOne} &amp; {s.partnerTwo}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink href="/photos">{t('See everyone’s photos')}</ButtonLink>
              {album.length > 0 && <ButtonLink href="/album" variant="secondary" arrow={false}>{t('Wedding album')}</ButtonLink>}
              {!s.keepsakes.guestbookClosed && <ButtonLink href="/guestbook" variant="secondary" arrow={false}>{t('Sign the guest book')}</ButtonLink>}
              <ButtonLink href="/story" variant="secondary" arrow={false}>{t('Our Story')}</ButtonLink>
            </div>
          </Reveal>
        </div>
        <ImageReveal className={tall ? 'md:col-span-5 md:col-start-8' : 'md:col-span-7'}>
          <Photo image={s.thanks.image} sizes="(min-width: 768px) 50vw, 100vw" priority className={tall ? 'aspect-[4/5] w-full' : 'aspect-[3/2] w-full'} />
        </ImageReveal>
      </section>
      <GalleryStrip images={gallery} />
    </>
  )
}
