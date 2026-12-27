import { ButtonLink } from '@/components/ui/Button'
import { tr, type Lang } from '@/lib/i18n'

export function NotFoundPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <section className="container-x flex min-h-[80vh] flex-col items-start justify-center pt-32">
      <p className="eyebrow text-accent">404</p>
      <h1 className="mt-4 text-h1">{t('This page wandered off')} <em className="font-light text-rose">{t('to the dance floor.')}</em></h1>
      <ButtonLink href="/" className="mt-10">{t('Back home')}</ButtonLink>
    </section>
  )
}
