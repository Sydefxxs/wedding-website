'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { tr } from '@/lib/i18n'
import { SITE_COOKIE, SITE_COOKIE_SECONDS, getSitePassword, normalizePassword, passValue, safeNext, sameText } from '@/lib/site-password'

// Per server instance. Generous, because everyone on the venue's Wi-Fi looks like the same visitor.
const wrong = new Map<string, { n: number; t: number }>()
const WINDOW_MS = 10 * 60_000
const MAX_WRONG = 60

export async function enter(_: string | null, form: FormData): Promise<string | null> {
  const next = safeNext(form.get('next'))
  const t = tr(/^\/es(?![\w-])/.test(next) ? 'es' : 'en')
  const typed = String(form.get('password') ?? '').slice(0, 100)
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  const rec = wrong.get(ip)
  const tries = rec && now - rec.t < WINDOW_MS ? rec : { n: 0, t: now }
  if (tries.n >= MAX_WRONG) return t('Too many tries — please wait a few minutes.')

  const { on, password } = await getSitePassword()
  if (on) {
    if (!sameText(normalizePassword(typed), normalizePassword(password))) {
      wrong.set(ip, { n: tries.n + 1, t: tries.t })
      return t('That isn’t the password. Check your invitation and try again.')
    }
    ;(await cookies()).set(SITE_COOKIE, passValue(password), {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SITE_COOKIE_SECONDS,
    })
  }
  redirect(next)
}
