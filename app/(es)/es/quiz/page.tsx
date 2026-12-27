import type { Metadata } from 'next'
import { QuizPage } from '@/components/pages/QuizPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('es', 'Quiz') }

export default function Page() {
  return <QuizPage lang="es" />
}
