import type { Metadata } from 'next'
import { PhotosPage } from '@/components/pages/PhotosPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Share Photos') }

export default function Page() {
  return <PhotosPage lang="en" />
}
