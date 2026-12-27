import type { Metadata } from 'next'
import { StoryPage } from '@/components/pages/StoryPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Our Story') }

export default function Page() {
  return <StoryPage lang="es" />
}
