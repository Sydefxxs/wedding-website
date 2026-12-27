import { ES } from './es'

export type Lang = 'en' | 'es'
export type Vars = Record<string, string | number>

/** English text → the same text in the guest's language. The English wording is the key, so pages stay readable. */
export function translate(lang: Lang, text: string, vars?: Vars) {
  const out = (lang === 'es' && ES[text]) || text
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : out
}

/** const t = tr(lang); t('See the schedule') */
export const tr = (lang: Lang) => (text: string, vars?: Vars) => translate(lang, text, vars)

/** Adds /es to links inside the site when the guest is reading in Spanish. Leaves files, anchors and other sites alone. */
export function localHref(lang: Lang, href: string) {
  if (lang === 'en' || !href.startsWith('/') || href.startsWith('//')) return href
  if (href === '/es' || href.startsWith('/es/')) return href
  return href === '/' ? '/es' : `/es${href}`
}

/** The same page in the other language: /schedule ↔ /es/schedule */
export function otherLangPath(pathname: string) {
  const m = /^\/es(\/.*)?$/.exec(pathname)
  return m ? m[1] || '/' : localHref('es', pathname)
}

export type T = ReturnType<typeof tr>
