import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { safeNext, getSitePassword } from '@/lib/site-password'
import { tr } from '@/lib/i18n'
import { EnterForm } from './EnterForm'

type Props = { searchParams: Promise<{ next?: string | string[] }> }

async function Gate({ searchParams }: Props) {
  const next = safeNext((await searchParams).next)
  await connection()
  if (!(await getSitePassword()).on) redirect(next)
  const lang = /^\/es(?![\w-])/.test(next) ? 'es' : 'en'
  const t = tr(lang)
  return (
    <div lang={lang} className="page-in w-full max-w-md text-center">
      <h1 className="text-h1 text-balance">{t('You’re invited')}</h1>
      <p className="text-lead mt-5 text-ink-2">{t('Type the password from your invitation to come in.')}</p>
      <EnterForm next={next} lang={lang} />
    </div>
  )
}

export default function EnterPage({ searchParams }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh items-center justify-center px-6 py-16">
      <Suspense><Gate searchParams={searchParams} /></Suspense>
    </main>
  )
}
