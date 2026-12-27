import type { Metadata } from 'next'
import { QuizPage } from '@/components/pages/QuizPage'
import { translate } from '@/lib/i18n'

export const metadata: Metadata = { title: translate('en', 'Quiz') }

export default function Page() {
  return <QuizPage lang="en" />
}
