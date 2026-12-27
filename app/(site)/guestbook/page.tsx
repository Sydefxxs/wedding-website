import type { Metadata } from 'next'
import { GuestbookPage } from '@/components/pages/GuestbookPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Guest Book') }

export default function Page() {
  return <GuestbookPage lang="en" />
}
