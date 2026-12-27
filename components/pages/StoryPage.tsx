import { tr, type Lang } from '@/lib/i18n'
import { getContent } from '@/lib/content'
import { PageHeader } from '@/components/ui/PageHeader'
import { StoryTimeline } from '@/components/sections/StoryTimeline'

export async function StoryPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const { story, settings } = await getContent(lang)
  return (
    <>
      <PageHeader eyebrow={t('Our Story')} title={t('How it all began')} lead={t('The short version of how {a} and {b} ended up here.', { a: settings.partnerOne, b: settings.partnerTwo })} />
      <StoryTimeline story={story} />
    </>
  )
}
