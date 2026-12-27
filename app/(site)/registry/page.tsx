import type { Metadata } from 'next'
import { RegistryPage } from '@/components/pages/RegistryPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Registry') }

export default function Page() {
  return <RegistryPage lang="en" />
}
