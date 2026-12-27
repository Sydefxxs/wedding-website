import type { Metadata } from 'next'
import { RsvpPage } from '@/components/pages/RsvpPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'RSVP') }

export default function Page() {
  return <RsvpPage lang="es" />
}
