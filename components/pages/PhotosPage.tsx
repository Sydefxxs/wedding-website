import { tr, type Lang } from '@/lib/i18n'
import { Clips } from '@/components/keepsakes/Clips'
import { PageHeader } from '@/components/ui/PageHeader'
import { getContent } from '@/lib/content'
import { getKeepsakes } from '@/lib/keepsakes/store'
import { getGuestPhotos, getUploadSettings } from '@/lib/guest-photos'
import { PhotoShare } from '@/app/(site)/photos/PhotoShare'

export async function PhotosPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const [photos, settings, content, clips] = await Promise.all([getGuestPhotos(), getUploadSettings(), getContent(lang), getKeepsakes(['video'])])
  return (
    <>
      <PageHeader eyebrow={t('Share Photos')} title={t('Through your eyes')} lead={t('Took a photo you love? Add it here so everyone can see it — and download any of them to keep.')} />
      <PhotoShare photos={photos} settings={settings} />
      <Clips clips={clips} open={!content.settings.keepsakes.clipsClosed} requiresCode={settings.requiresCode} lang={lang} />
    </>
  )
}
