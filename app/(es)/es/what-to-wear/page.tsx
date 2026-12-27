import type { Metadata } from 'next'
import { WearPage } from '@/components/pages/WearPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'What to wear') }

export default function Page() {
  return <WearPage lang="es" />
}
