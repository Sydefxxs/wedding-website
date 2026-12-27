import type { Metadata } from 'next'
import { AlbumPage } from '@/components/pages/AlbumPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Wedding Album') }

export default function Page() {
  return <AlbumPage lang="en" />
}
