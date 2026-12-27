import { AlbumDownload } from '@/components/keepsakes/AlbumDownload'
import { GalleryGrid } from '@/components/sections/GalleryGrid'
import { PageHeader } from '@/components/ui/PageHeader'
import { getContent } from '@/lib/content'
import { tr, type Lang } from '@/lib/i18n'

export async function AlbumPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { album, settings } = await getContent(lang)
  const k = settings.keepsakes
  return (
    <>
      <PageHeader eyebrow={t('Wedding album')} title={k.albumHeading} lead={k.albumIntro} />
      {album.length ? (
        <>
          <div className="container-x mb-10 flex flex-wrap items-center justify-between gap-6">
            <p className="text-ink-2">{[t(album.length === 1 ? '{n} photo' : '{n} photos', { n: album.length }), k.albumCredit].filter(Boolean).join(' · ')}</p>
            <AlbumDownload photos={album.map((p) => p.src)} />
          </div>
          <GalleryGrid images={album} />
        </>
      ) : (
        <p className="container-x pb-32 text-ink-2">{t('The photos will be here soon after the wedding.')}</p>
      )}
    </>
  )
}
