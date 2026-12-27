import type { Metadata } from 'next'
import { SchedulePage } from '@/components/pages/SchedulePage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Schedule') }

export default function Page() {
  return <SchedulePage lang="es" />
}
