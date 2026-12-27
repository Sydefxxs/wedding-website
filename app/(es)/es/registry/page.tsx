import type { Metadata } from 'next'
import { RegistryPage } from '@/components/pages/RegistryPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Registry') }

export default function Page() {
  return <RegistryPage lang="es" />
}
