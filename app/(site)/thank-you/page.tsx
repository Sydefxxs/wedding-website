import type { Metadata } from 'next'
import { ThankYouPage } from '@/components/pages/ThankYouPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Thank you') }

export default function Page() {
  return <ThankYouPage lang="en" />
}
