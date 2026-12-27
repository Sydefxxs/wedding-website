'use client'

import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from 'react'
import Link from 'next/link'
import { localHref, tr, type Lang } from '.'

const LangContext = createContext<Lang>('en')

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

/** For components that run in the browser. Server components use tr(lang) instead. */
export function useT() {
  const lang = useLang()
  return useMemo(() => tr(lang), [lang])
}

/** next/link that keeps guests in the language they're reading. Use it for every link inside the public site. */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return <Link href={localHref(useLang(), href)} {...rest} />
}
