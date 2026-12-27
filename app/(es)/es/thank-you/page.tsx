import type { Metadata } from 'next'
import { ThankYouPage } from '@/components/pages/ThankYouPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Thank you') }

export default function Page() {
  return <ThankYouPage lang="es" />
}
