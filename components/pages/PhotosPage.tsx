import { tr, type Lang } from '@/lib/i18n'
import { PageHeader } from '@/components/ui/PageHeader'
import { getGuestPhotos, getUploadSettings } from '@/lib/guest-photos'
import { PhotoShare } from '@/app/(site)/photos/PhotoShare'

export async function PhotosPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const [photos, settings] = await Promise.all([getGuestPhotos(), getUploadSettings()])
  return (
    <>
      <PageHeader eyebrow={t('Share Photos')} title={t('Through your eyes')} lead={t('Took a photo you love? Add it here so everyone can see it — and download any of them to keep.')} />
      <PhotoShare photos={photos} settings={settings} />
    </>
  )
}
