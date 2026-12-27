import 'server-only'
import { dataset, projectId } from '@/sanity/env'
import { PRIVATE_SETTINGS_ID } from '../private-ids'
import { writeClient } from '@/sanity/lib/write-client'
import { assetUrl, toValues, type Values } from './convert'
import { PHOTO_SETTINGS, SECTIONS, fieldsFor, type Collection, type Field, type Kind } from './fields'
import { byDue, type Cost, type Task } from './planning'
import type { Guest, Rsvp } from './rsvp-summary'
import { SITE_PASSWORD_ID, type SitePassword } from '@/lib/site-password'
import { requireOwner } from './auth'

/** Everything the dashboard reads. Each function checks the sign-in itself, so none can be used by accident without it. */

export type Entry = { id: string; values: Values }
export const urlFor = (assetId: string) => assetUrl(assetId, projectId, dataset)

const ORDER: Partial<Record<Kind, string>> = {
  event: 'start asc',
  page: 'title asc',
  planItem: 'start asc',
  planContact: 'name asc',
  budgetItem: 'name asc',
}

export async function getSettings(fields: Field[]): Promise<Values> {
  await requireOwner()
  const doc = await writeClient.fetch<Record<string, unknown> | null>(`*[_id == "siteSettings"][0]`)
  return toValues(fields, doc ?? {}, urlFor)
}

export async function getEntries(c: Collection): Promise<Entry[]> {
  await requireOwner()
  const docs = await writeClient.fetch<Record<string, unknown>[]>(`*[_type == $kind] | order(${ORDER[c.kind] ?? 'order asc'}, _createdAt asc)`, { kind: c.kind })
  return docs.map((d) => ({ id: String(d._id), values: toValues(c.fields, d, urlFor) }))
}

export type OwnerGuestPhoto = { id: string; url: string; name?: string; caption?: string; uploadedAt?: string; state: 'waiting' | 'shown' | 'hidden'; inGallery: boolean }

export async function getOwnerGuestPhotos(): Promise<OwnerGuestPhoto[]> {
  await requireOwner()
  const [docs, gallery] = await Promise.all([
    writeClient.fetch<{ _id: string; ref: string; name?: string; caption?: string; uploadedAt?: string; hidden?: boolean; reviewedAt?: string }[]>(
      `*[_type == "guestPhoto" && defined(image.asset)] | order(uploadedAt desc){ _id, "ref": image.asset._ref, name, caption, uploadedAt, hidden, reviewedAt }`,
    ),
    writeClient.fetch<string[]>(`*[_type == "galleryImage"].image.asset._ref`),
  ])
  const inGallery = new Set(gallery)
  return docs.flatMap((d) => {
    const url = urlFor(d.ref)
    if (!url) return []
    // Uploads held for approval are hidden, but nobody has looked at them yet
    const state = !d.hidden ? 'shown' : d.reviewedAt ? 'hidden' : 'waiting'
    return [{ id: d._id, url, name: d.name ?? undefined, caption: d.caption ?? undefined, uploadedAt: d.uploadedAt ?? undefined, state, inGallery: inGallery.has(d.ref) } as OwnerGuestPhoto]
  })
}

export async function getColors(): Promise<Record<string, string>> {
  await requireOwner()
  const c = await writeClient.fetch<Record<string, string> | null>(`*[_id == "siteSettings"][0].colors`)
  return c ?? {}
}

export async function getOwnerSitePassword(): Promise<SitePassword> {
  await requireOwner()
  const p = await writeClient.fetch<Partial<SitePassword> | null>(`*[_id == $id][0]{ on, password }`, { id: SITE_PASSWORD_ID })
  return { on: p?.on === true, password: p?.password ?? '' }
}

/** The code guests need to upload photos, wherever it's kept: in the private settings, or still in Site Settings. */
export async function getUploadCode(): Promise<string> {
  await requireOwner()
  return (await writeClient.fetch<string | null>(`coalesce(*[_id == "settings.private"][0].guestUploadCode, *[_id == "siteSettings"][0].guestUploadCode)`))?.trim() ?? ''
}

export async function getGuestsAndRsvps(): Promise<{ guests: Guest[]; rsvps: Rsvp[] }> {
  await requireOwner()
  const [guests, rsvps] = await Promise.all([
    writeClient.fetch<Guest[]>(`*[_type == "guest"] | order(household asc){ _id, household, members, phone }`),
    writeClient.fetch<Rsvp[]>(`*[_type == "rsvp"] | order(submittedAt desc){ _id, name, household, attending, adults, children, plusOnes, plusOneNames, guestNames, email, phone, song, message, submittedAt, guest }`),
  ])
  return { guests, rsvps }
}

export type Todo = { section: string; title: string; notes: string[] }

/** What guests would still see unfinished: [brackets], stand-in photos and example links. */
export async function getTodos(): Promise<Todo[]> {
  await requireOwner()
  const docs = await writeClient.fetch<Record<string, unknown>[]>(`*[_type in $kinds || _id == "siteSettings"]`, { kinds: SECTIONS.flatMap((s) => s.collection?.kind ?? []) })
  const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : [])

  return SECTIONS.flatMap((s) => {
    let brackets = 0, photos = 0, links = 0
    const look = (fields: Field[], values: Values) => {
      for (const f of fields) {
        const v = values[f.name]
        if (typeof v === 'string') {
          if (/\[[^\]]+\]/.test(v)) brackets++
          if (/^https?:\/\/(www\.)?example\.(com|org)/.test(v)) links++
        } else if (f.type === 'photo' && (v as { placeholder?: boolean } | null)?.placeholder) photos++
        else if (f.type === 'list') for (const row of v as ({ _type: string } & Values)[]) look(f.of![row._type].fields, row)
      }
    }
    for (const d of docs) {
      if (s.settings && d._id === 'siteSettings') look(s.settings.fields, toValues(s.settings.fields, d, urlFor))
      if (s.collection && d._type === s.collection.kind) look(s.collection.fields, toValues(s.collection.fields, d, urlFor))
    }
    const notes = [
      ...count(brackets, 'text still in [brackets]', 'texts still in [brackets]'),
      ...count(photos, 'stand-in photo', 'stand-in photos'),
      ...count(links, 'example link', 'example links'),
    ]
    return notes.length ? [{ section: s.slug, title: s.title, notes }] : []
  })
}

export async function photoSettings(): Promise<Values> {
  await requireOwner()
  const { open, secret } = await writeClient.fetch<{ open: Record<string, unknown> | null; secret: Record<string, unknown> | null }>(
    `{ "open": *[_id == "siteSettings"][0], "secret": *[_id == $id][0] }`,
    { id: PRIVATE_SETTINGS_ID },
  )
  return toValues(PHOTO_SETTINGS, { ...open, guestUploadCode: secret?.guestUploadCode }, urlFor)
}
export { fieldsFor }

export async function getPlanning(): Promise<{ tasks: Task[]; costs: Cost[] }> {
  await requireOwner()
  const [tasks, costs] = await Promise.all([
    writeClient.fetch<Task[]>(`*[_type == "task"]{ _id, title, due, who, notes, done }`),
    writeClient.fetch<Cost[]>(`*[_type == "budgetItem"] | order(name asc){ _id, name, planned, cost, paid, due, notes }`),
  ])
  return { tasks: tasks.sort(byDue), costs }
}
