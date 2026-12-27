import type { Metadata } from 'next'
import { TodayPage } from '@/components/pages/TodayPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Today') }

export default function Page() {
  return <TodayPage lang="en" />
}
