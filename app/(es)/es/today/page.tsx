import type { Metadata } from 'next'
import { TodayPage } from '@/components/pages/TodayPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Today') }

export default function Page() {
  return <TodayPage lang="es" />
}
