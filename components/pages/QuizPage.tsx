import { getContent } from '@/lib/content'
import { tr, type Lang } from '@/lib/i18n'
import { Quiz } from '@/components/sections/Quiz'
import { PageHeader } from '@/components/ui/PageHeader'

export async function QuizPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { settings, quiz } = await getContent(lang)
  return (
    <>
      <PageHeader eyebrow={t('Quiz')} title={t('How well do you know us?')} lead={quiz.length ? settings.quizIntro : t('We’re still writing the questions. Come back soon!')} />
      {quiz.length > 0 && <div className="container-x pb-24 md:pb-40"><Quiz questions={quiz} couple={`${settings.partnerOne} & ${settings.partnerTwo}`} /></div>}
    </>
  )
}
