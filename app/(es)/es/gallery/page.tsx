import type { Metadata } from 'next'
import { GalleryPage } from '@/components/pages/GalleryPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Gallery') }

export default function Page() {
  return <GalleryPage lang="es" />
}
