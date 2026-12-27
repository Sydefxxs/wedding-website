import type { Metadata } from 'next'
import { FaqPage } from '@/components/pages/FaqPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'FAQ') }

export default function Page() {
  return <FaqPage lang="en" />
}
