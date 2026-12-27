import { tr, type Lang } from '@/lib/i18n'
import { getContent } from '@/lib/content'
import { PageHeader } from '@/components/ui/PageHeader'
import { GalleryGrid } from '@/components/sections/GalleryGrid'

export async function GalleryPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { gallery, settings } = await getContent(lang)
  return (
    <>
      <PageHeader eyebrow={t('Gallery')} title={t('Moments')} lead={`${t('Tap any photo to see it bigger.')}${settings.photoCredit ? ` ${settings.photoCredit}.` : ''}`} />
      <GalleryGrid images={gallery} />
    </>
  )
}
