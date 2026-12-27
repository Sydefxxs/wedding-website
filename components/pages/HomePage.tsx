import { tr, type Lang } from '@/lib/i18n'
import { getContent } from '@/lib/content'
import { Hero } from '@/components/sections/Hero'
import { Intro } from '@/components/sections/Intro'
import { WeekendList } from '@/components/sections/WeekendList'
import { StoryTeaser } from '@/components/sections/StoryTeaser'
import { GalleryStrip } from '@/components/sections/GalleryStrip'
import { VenueTeaser } from '@/components/sections/VenueTeaser'

export async function HomePage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const c = await getContent(lang)
  return (
    <>
      <Hero t={t} s={c.settings} />
      <Intro t={t} s={c.settings} />
      <WeekendList t={t} events={c.events} />
      <StoryTeaser t={t} story={c.story} />
      <GalleryStrip images={c.gallery} />
      <VenueTeaser t={t} events={c.events} />
    </>
  )
}
