import type { Metadata } from 'next'
import Link from 'next/link'
import { CaretRight } from '@phosphor-icons/react/dist/ssr'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { SECTIONS } from '@/lib/dashboard/fields'

export const metadata: Metadata = { title: 'Website' }
export const instant = false

export default async function WebsitePage() {
  await requireOwner()
  return (
    <>
      <PageTitle title="Website" lead="Pick the part you want to change. The site updates as soon as you save." />
      <ul className="border-t border-line md:grid md:grid-cols-2 md:gap-x-12">
        {SECTIONS.map((s) => (
          <li key={s.slug} className="border-b border-line">
            <Link href={`/dashboard/website/${s.slug}`} className="flex h-full items-center justify-between gap-5 py-5 transition-colors hover:text-gold">
              <span><span className="block font-display text-h3">{s.title}</span><span className="text-ink-2">{s.blurb}</span></span>
              <CaretRight aria-hidden size={20} weight="light" className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
