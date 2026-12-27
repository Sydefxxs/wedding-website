import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowSquareOut } from '@phosphor-icons/react/dist/ssr'
import { CollectionEditor, type Item } from '@/components/dashboard/CollectionEditor'
import { GuardedLink } from '@/components/dashboard/GuardedLink'
import { EntryForm } from '@/components/dashboard/EntryForm'
import { PageTitle, Panel, smallButton } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import type { PhotoValue } from '@/lib/dashboard/convert'
import { findSection, type Collection } from '@/lib/dashboard/fields'
import { getEntries, getSettings, type Entry } from '@/lib/dashboard/store'
import { dayLabel, localToIso, timeLabel } from '@/lib/dashboard/time'
import { getContent } from '@/lib/content'

export const instant = false

type Props = { params: Promise<{ section: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findSection((await params).section)?.title }
}

function toItem(c: Collection, e: Entry): Item {
  const v = e.values
  const photo = v.image as PhotoValue | null | undefined
  const raw = c.subtitleField ? String(v[c.subtitleField] ?? '') : ''
  const iso = c.subtitleField === 'start' ? localToIso(raw) : null
  return {
    id: e.id,
    values: v,
    title: String(v[c.titleField] || photo?.alt || 'Untitled'),
    subtitle: iso ? `${dayLabel(iso)}, ${timeLabel(iso)}` : c.subtitleField === 'slug' ? `/${raw}` : raw,
    photo: photo?.url,
  }
}

export default async function SectionPage({ params }: Props) {
  await requireOwner()
  const section = findSection((await params).section)
  if (!section) notFound()
  const { settings: s, collection: c } = section
  const [values, entries, content] = await Promise.all([s ? getSettings(s.fields) : null, c ? getEntries(c) : [], getContent()])
  const { partnerOne, partnerTwo } = content.settings

  return (
    <>
      <GuardedLink href="/dashboard/website" className="mb-4 inline-flex min-h-11 items-center gap-2 text-ink-2 hover:text-ink"><ArrowLeft aria-hidden size={18} weight="light" /> Website</GuardedLink>
      <PageTitle title={section.title} lead={section.blurb}>
        <a href={section.view} target="_blank" rel="noreferrer" className={smallButton}><ArrowSquareOut aria-hidden size={18} /> See it on the site</a>
      </PageTitle>
      {s && values && <Panel title={s.heading} className={c ? 'mb-12' : undefined}><EntryForm key={section.slug} kind="siteSettings" fields={s.fields} initial={values} /></Panel>}
      {c?.kind === 'galleryImage' && <p className="mb-6 max-w-[65ch] text-ink-2">Hiding takes a photo off the website and keeps it here. Someone who already saved the photo’s own link could still open it. To delete the picture itself, choose Edit, then Delete. A saved link may still work for a while after that.</p>}
      {c && <CollectionEditor collection={c} items={entries.map((e) => toItem(c, e))} empty={`Nothing here yet. Add your first ${c.singular}.`} photoAlt={`Photo of ${partnerOne} and ${partnerTwo}`} />}
    </>
  )
}
