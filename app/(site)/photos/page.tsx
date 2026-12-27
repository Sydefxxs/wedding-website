import type { Metadata } from 'next'
import { Clips } from '@/components/keepsakes/Clips'
import { PageHeader } from '@/components/ui/PageHeader'
import { getContent } from '@/lib/content'
import { getKeepsakes } from '@/lib/keepsakes/store'
import { getGuestPhotos, getUploadSettings } from '@/lib/guest-photos'
import { PhotoShare } from './PhotoShare'

export const metadata: Metadata = { title: 'Share Photos' }

export default async function PhotosPage() {
  const [photos, settings, content, clips] = await Promise.all([getGuestPhotos(), getUploadSettings(), getContent(), getKeepsakes(['video'])])
  return (
    <>
      <PageHeader eyebrow="Share photos" title="Through your eyes" lead="Took a photo you love? Add it here so everyone can see it — and download any of them to keep." />
      <PhotoShare photos={photos} settings={settings} />
      <Clips clips={clips} open={!content.settings.keepsakes.clipsClosed} requiresCode={settings.requiresCode} lang="en" />
    </>
  )
}
