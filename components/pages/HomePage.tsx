import { getContent } from '@/lib/content'
import { getPhase } from '@/lib/get-phase'
import { tr, type Lang } from '@/lib/i18n'
import { Hero } from '@/components/sections/Hero'
import { Intro } from '@/components/sections/Intro'
import { WeekendList } from '@/components/sections/WeekendList'
import { StoryTeaser } from '@/components/sections/StoryTeaser'
import { GalleryStrip } from '@/components/sections/GalleryStrip'
import { GuestExtras } from '@/components/sections/GuestExtras'
import { VenueTeaser } from '@/components/sections/VenueTeaser'
import { ThankYouPage } from './ThankYouPage'
import { TodayPage } from './TodayPage'

export async function HomePage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const [c, phase] = await Promise.all([getContent(lang), getPhase()])
  if (phase === 'day') return <TodayPage lang={lang} />
  if (phase === 'after') return <ThankYouPage lang={lang} />
  return (
    <>
      <Hero t={t} s={c.settings} />
      <Intro t={t} s={c.settings} />
      <WeekendList t={t} events={c.events} />
      <StoryTeaser t={t} story={c.story} />
      <GalleryStrip images={c.gallery} />
      <GuestExtras t={t} quiz={c.quiz.length > 0} guestbook={!c.settings.keepsakes.guestbookClosed} />
      <VenueTeaser t={t} events={c.events} />
    </>
  )
}
