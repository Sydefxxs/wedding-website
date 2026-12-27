import type { Metadata } from 'next'
import { PartyPage } from '@/components/pages/PartyPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Wedding Party') }

export default function Page() {
  return <PartyPage lang="en" />
}
