'use server'

import { updateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isSanityConfigured } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'
import { getContent } from '@/lib/content'
import { COLOR_FIELDS, isHex } from '@/lib/colors'
import { PRIVATE_SETTINGS_ID, privateId } from '@/lib/private-ids'
import { isDashboardPassword, requireOwner, signIn, signOut } from '@/lib/dashboard/auth'
import { MIN_SITE_PASSWORD, SITE_COOKIE, SITE_COOKIE_SECONDS, SITE_PASSWORD_ID, normalizePassword, passValue } from '@/lib/site-password'
import { derived, normName, toStored, type PhotoValue, type Values } from '@/lib/dashboard/convert'
import { PRIVATE_LISTS, SECRET_SETTINGS, SECTIONS, fieldsFor, isPrivateKind, type Kind } from '@/lib/dashboard/fields'
import { PLAN_SHARE, newPlanKey } from '@/lib/dashboard/plan-share'
import { starterTasks, today } from '@/lib/dashboard/planning'
import { parseGuestRows } from '@/lib/dashboard/rsvp-summary'
import { urlFor } from '@/lib/dashboard/store'

export type SaveResult = { ok: true; id?: string } | { ok: false; error: string; fields?: Record<string, string> }

/* ── Signing in ── */

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const error = await signIn(String(form.get('password') ?? ''))
  if (error) return error
  redirect('/dashboard')
}

export async function logout() {
  await signOut()
  redirect('/dashboard/login')
}

/* ── Helpers ── */

const FAILED = 'That didn’t save. Please try again in a moment.'
const NOT_CONNECTED = 'The database isn’t connected here, so nothing can be saved.'

/** Runs a change for a signed-in owner, and turns any failure into a message instead of a crash. */
async function change(run: () => Promise<SaveResult>): Promise<SaveResult> {
  await requireOwner()
  if (!isSanityConfigured) return { ok: false, error: NOT_CONNECTED }
  try {
    return await run()
  } catch (err) {
    console.error('[dashboard] change failed', err)
    return { ok: false, error: FAILED }
  }
}

const COLLECTIONS: Kind[] = [...SECTIONS.flatMap((s) => s.collection?.kind ?? []), ...PRIVATE_LISTS.map((c) => c.kind)]
const isId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9][\w.-]{0,127}$/.test(id) && !/^(drafts|versions)\./.test(id)

/** The record and its unpublished Studio copy, so a later Publish in the Studio can't undo a dashboard change. */
const withDraft = (ids: string[], kind: Kind | 'privateSettings') =>
  writeClient.fetch<string[]>(`*[_type == $kind && (_id in $ids || _id in $drafts)]._id`, { kind, ids, drafts: ids.map((id) => `drafts.${id}`) }, { perspective: 'raw' })

const FILE_LEFT = 'It’s off the website, but the picture file couldn’t be deleted, so a saved link may still open it. Please tell Claude if this keeps happening.'

const assetsOf = async (ids: string[]) =>
  (await writeClient.fetch<string[]>(`array::unique(*[_id in $ids].image.asset._ref)`, { ids }, { perspective: 'raw' })).filter(Boolean)

/** Deletes picture files nothing uses any more. Returns how many couldn't be deleted. */
async function deleteUnused(assets: string[]) {
  let failed = 0
  for (const a of assets) {
    try {
      if (!(await writeClient.fetch<number>(`count(*[references($a)])`, { a }, { perspective: 'raw' }))) await writeClient.delete(a)
    } catch (err) {
      failed++
      console.error('[dashboard] photo file not deleted', a, err)
    }
  }
  return failed
}

// Pages already in the site's code, which an extra page would never be able to replace
const TAKEN = ['story', 'schedule', 'party', 'gallery', 'photos', 'registry', 'faq', 'rsvp', 'dashboard', 'studio', 'api', 'icon', 'opengraph-image', 'es', 'today', 'thank-you', 'what-to-wear', 'quiz', 'enter', 'plan', 'media', 'guestbook', 'album']

/* ── Site content, guest list and replies ── */

export async function saveSettings(values: Values): Promise<SaveResult> {
  return change(async () => {
    const c = toStored(fieldsFor('siteSettings'), values, false)
    if (Object.keys(c.errors).length) return { ok: false, error: 'Please check the highlighted boxes.', fields: c.errors }
    const set = { ...c.set, ...derived('siteSettings', c.set) }
    const isSecret = (name: string) => SECRET_SETTINGS.includes(name)
    const tx = writeClient.transaction()
    for (const [id, type, mine] of [['siteSettings', 'siteSettings', (n: string) => !isSecret(n)], [PRIVATE_SETTINGS_ID, 'privateSettings', isSecret]] as const) {
      const put = Object.fromEntries(Object.entries(set).filter(([n]) => mine(n)))
      const drop = c.unset.filter(mine)
      if (!Object.keys(put).length && !drop.length) continue
      await writeClient.createIfNotExists({ _id: id, _type: type })
      for (const x of await withDraft([id], type)) tx.patch(x, (p) => p.set(put).unset(drop))
    }
    await tx.commit()
    updateTag('content')
    return { ok: true }
  })
}

export async function saveEntry(kind: Kind, id: string | null, values: Values): Promise<SaveResult> {
  return change(async () => {
    if (!COLLECTIONS.includes(kind) || (id !== null && !isId(id))) return { ok: false, error: FAILED }
    const c = toStored(fieldsFor(kind), values, id === null)

    const slug = (c.set.slug as { current: string } | undefined)?.current
    if (slug) {
      const used = await writeClient.fetch<number>(`count(*[_type == "page" && slug.current == $slug && _id != $id])`, { slug, id: id ?? '' })
      if (used || TAKEN.includes(slug)) c.errors.slug = 'Another page already uses that address.'
    }
    if (Object.keys(c.errors).length) return { ok: false, error: 'Please check the highlighted boxes.', fields: c.errors }
    const set: Record<string, unknown> = { ...c.set, ...derived(kind, c.set) }
    if ((kind === 'event' || kind === 'planItem') && (set.start || set.end) && !c.unset.includes('end')) {
      const now = id ? await writeClient.fetch<{ start?: string; end?: string } | null>(`*[_id == $id][0]{ start, end }`, { id }) : null
      const [start, end] = [set.start ?? now?.start, set.end ?? now?.end].map((d) => (d ? Date.parse(String(d)) : NaN))
      if (end <= start) return { ok: false, error: 'Please check the highlighted boxes.', fields: { end: 'This has to be after the start.' } }
    }
    if (kind === 'rsvp') {
      const now = { ...(id ? await writeClient.fetch<Record<string, unknown> | null>(`*[_id == $id][0]`, { id }) : null), ...set }
      if (now.attending && !Number(now.adults) && !Number(now.children) && !Number(now.plusOnes)) {
        return { ok: false, error: 'Please check the highlighted boxes.', fields: { adults: 'How many people are coming?' } }
      }
    }

    if (id === null) {
      if (SECTIONS.some((s) => s.collection?.kind === kind && s.collection.ordered)) {
        set.order = ((await writeClient.fetch<number | null>(`*[_type == $kind] | order(order desc)[0].order`, { kind })) ?? 0) + 10
      }
      if (kind === 'rsvp') set.submittedAt = new Date().toISOString()
      id = isPrivateKind(kind) ? privateId(kind) : `${kind}-${crypto.randomUUID()}`
      await writeClient.create({ ...set, _id: id, _type: kind })
    } else {
      const ids = await withDraft([id], kind)
      if (!ids.includes(id)) return { ok: false, error: 'This was removed in the meantime. Reload the page to see the latest.' }
      const tx = writeClient.transaction()
      for (const x of ids) tx.patch(x, (p) => p.set(set).unset(c.unset))
      await tx.commit()
    }
    if (!isPrivateKind(kind)) updateTag('content')
    return { ok: true, id }
  })
}

export async function deleteEntry(kind: Kind, id: string): Promise<SaveResult> {
  return change(async () => {
    if (!COLLECTIONS.includes(kind) || !isId(id)) return { ok: false, error: FAILED }
    const tx = writeClient.transaction()
    // Sanity refuses to delete something others point to, so take those links out in the same step
    const linked = await writeClient.fetch<{ _id: string; _type: string }[]>(`*[references($id)]{ _id, _type }`, { id }, { perspective: 'raw' })
    for (const l of linked) {
      if (kind === 'event' && l._type === 'guest') tx.patch(l._id, (p) => p.unset([`events[_ref=="${id}"]`]))
      if (kind === 'guest') tx.patch(l._id, (p) => p.unset(['guest']))
    }
    const all = await withDraft([id], kind)
    const assets = kind === 'galleryImage' || kind === 'albumPhoto' ? await assetsOf(all) : []
    for (const x of all) tx.delete(x)
    await tx.commit()
    const left = await deleteUnused(assets)
    if (!isPrivateKind(kind)) updateTag('content')
    return left ? { ok: false, error: FILE_LEFT } : { ok: true }
  })
}

export async function reorder(kind: Kind, ids: string[]): Promise<SaveResult> {
  return change(async () => {
    const ordered = SECTIONS.some((s) => s.collection?.kind === kind && s.collection.ordered)
    if (!ordered || !Array.isArray(ids) || ids.length > 500 || !ids.every(isId)) return { ok: false, error: FAILED }
    const existing = await withDraft(ids, kind)
    const tx = writeClient.transaction()
    for (const x of existing) tx.patch(x, (p) => p.set({ order: (ids.indexOf(x.replace(/^drafts\./, '')) + 1) * 10 }))
    await tx.commit()
    updateTag('content')
    return { ok: true }
  })
}

export async function importGuests(text: string): Promise<SaveResult & { added?: number; skipped?: number }> {
  let added = 0, skipped = 0
  const res = await change(async () => {
    const rows = parseGuestRows(String(text).slice(0, 200_000))
    if (!rows.length) return { ok: false, error: 'There’s nothing to add yet.' }
    if (rows.length > 500) return { ok: false, error: 'That’s more than 500 families. Please add them in two parts.' }
    const have = new Set((await writeClient.fetch<{ household: string; members?: string[] }[]>(`*[_type == "guest"]{ household, members }`)).map((g) => normName(`${g.household}|${g.members?.[0] ?? ''}`)))
    const tx = writeClient.transaction()
    for (const [i, row] of rows.entries()) {
      const c = toStored(fieldsFor('guest'), row, true)
      const bad = Object.values(c.errors)[0]
      if (bad) return { ok: false, error: `Row ${i + 1} (${row.household || 'no family name'}): ${bad}` }
      const key = normName(`${c.set.household}|${(c.set.members as string[])[0]}`)
      if (have.has(key)) { skipped++; continue }
      have.add(key)
      tx.create({ ...c.set, ...derived('guest', c.set), _id: privateId('guest'), _type: 'guest' })
      added++
    }
    if (added) await tx.commit()
    return { ok: true }
  })
  return res.ok ? { ...res, added, skipped } : res
}

/* ── One password for the whole site ── */

export async function saveSitePassword(on: boolean, typed: string): Promise<SaveResult> {
  return change(async () => {
    const password = String(typed ?? '').trim().slice(0, 60)
    if (on && normalizePassword(password).length < MIN_SITE_PASSWORD) return { ok: false, error: `Please use at least ${MIN_SITE_PASSWORD} letters or numbers.` }
    if (password && isDashboardPassword(password)) return { ok: false, error: 'That’s your dashboard password. Please pick a different one for guests.' }
    await writeClient.createOrReplace({ _id: SITE_PASSWORD_ID, _type: 'sitePassword', on: on === true, password })
    // This phone or computer shouldn't be asked for the password the owner just picked
    if (on) (await cookies()).set(SITE_COOKIE, passValue(password), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SITE_COOKIE_SECONDS })
    return { ok: true }
  })
}

/* ── Day plan and to-dos ── */

/** Fills an empty day plan with the events already on the Schedule page. */
export async function startPlan(): Promise<SaveResult> {
  return change(async () => {
    if (await writeClient.fetch<number>(`count(*[_type == "planItem"])`)) return { ok: false, error: 'Your plan already has steps. Reload the page to see them.' }
    const events = await writeClient.fetch<{ name?: string; start?: string; end?: string; venue?: string }[]>(`*[_type == "event" && defined(start)]{ name, start, end, venue }`)
    if (!events.length) return { ok: false, error: 'There’s nothing on your Schedule page yet.' }
    const tx = writeClient.transaction()
    for (const e of events) tx.create({ _id: privateId('planItem'), _type: 'planItem', title: e.name || 'Event', start: e.start, ...(e.end ? { end: e.end } : {}), ...(e.venue ? { place: e.venue } : {}) })
    await tx.commit()
    return { ok: true }
  })
}

/** Turns the link for family and helpers on (always a new address) or off. */
export async function sharePlan(on: boolean): Promise<SaveResult> {
  return change(async () => {
    if (on) await writeClient.createOrReplace({ ...PLAN_SHARE, key: newPlanKey() })
    else await writeClient.delete(PLAN_SHARE._id)
    return { ok: true }
  })
}

/** Fills an empty to-do list with things most couples need, dated back from the wedding day. */
export async function startTasks(): Promise<SaveResult> {
  return change(async () => {
    if (await writeClient.fetch<number>(`count(*[_type == "task"])`)) return { ok: false, error: 'Your list already has to-dos. Reload the page to see them.' }
    const { settings } = await getContent()
    const tx = writeClient.transaction()
    for (const t of starterTasks(settings.date, today())) tx.create({ _id: privateId('task'), _type: 'task', done: false, ...t })
    await tx.commit()
    return { ok: true }
  })
}

/* ── Colors ── */

export async function saveColors(colors: Record<string, string>): Promise<SaveResult> {
  return change(async () => {
    const picked = Object.fromEntries(COLOR_FIELDS.flatMap((f) => (isHex(colors?.[f.key]) && colors[f.key].toLowerCase() !== f.default ? [[f.key, colors[f.key].toLowerCase()]] : [])))
    await writeClient.createIfNotExists({ _id: 'siteSettings', _type: 'siteSettings' })
    const tx = writeClient.transaction()
    for (const id of await withDraft(['siteSettings'], 'siteSettings')) tx.patch(id, (p) => (Object.keys(picked).length ? p.set({ colors: picked }) : p.unset(['colors'])))
    await tx.commit()
    updateTag('content')
    return { ok: true }
  })
}

/* ── Photos ── */

const MAX_BYTES = 4.4 * 1024 * 1024 // the host refuses anything bigger than 4.5 MB
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export async function uploadPhoto(form: FormData): Promise<{ ok: true; photo: PhotoValue } | { ok: false; error: string }> {
  let photo: PhotoValue | null = null
  const res = await change(async () => {
    const file = form.get('photo')
    if (!(file instanceof File) || !IMAGE_TYPES.includes(file.type)) return { ok: false, error: 'Please choose a JPG, PNG or WebP photo.' }
    if (file.size === 0 || file.size > MAX_BYTES) return { ok: false, error: 'That photo is too big. Please try a smaller copy.' }
    const asset = await writeClient.assets.upload('image', Buffer.from(await file.arrayBuffer()), { filename: file.name || 'photo.jpg', contentType: file.type })
    photo = { assetId: asset._id, url: urlFor(asset._id) ?? asset.url, alt: '', x: 0.5, y: 0.5 }
    return { ok: true }
  })
  if (!res.ok) return res
  return photo ? { ok: true, photo } : { ok: false, error: FAILED }
}

/** Photos already uploaded for the site (never the guests' own uploads), newest first. */
export async function listPhotos(): Promise<{ assetId: string; url: string }[]> {
  await requireOwner()
  if (!isSanityConfigured) return []
  const ids = await writeClient
    .fetch<string[]>(`*[_type == "sanity.imageAsset" && !(_id in *[_type == "guestPhoto"].image.asset._ref)] | order(_createdAt desc)[0...80]._id`)
    .catch(() => [])
  return ids.flatMap((assetId) => { const url = urlFor(assetId); return url ? [{ assetId, url }] : [] })
}

export async function setGuestPhotos(ids: string[], what: 'show' | 'hide' | 'delete' | 'gallery'): Promise<SaveResult> {
  return change(async () => {
    if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every(isId)) return { ok: false, error: FAILED }
    const all = await withDraft(ids, 'guestPhoto')
    // The same picture may have been added to the couple's own Gallery or Wedding Album page: it has to leave there too
    const assets = await assetsOf(all)
    const twins = what === 'hide' || what === 'delete' ? await writeClient.fetch<string[]>(`*[_type in ["galleryImage", "albumPhoto"] && image.asset._ref in $assets]._id`, { assets }, { perspective: 'raw' }) : []
    let left = 0

    if (what === 'show' || what === 'hide') {
      const tx = writeClient.transaction()
      for (const id of all) tx.patch(id, (p) => p.set({ hidden: what === 'hide', reviewedAt: new Date().toISOString() }))
      for (const id of twins) tx.patch(id, (p) => p.set({ hidden: true }))
      await tx.commit()
    } else if (what === 'delete') {
      const tx = writeClient.transaction()
      for (const id of [...all, ...twins]) tx.delete(id)
      await tx.commit()
      left = await deleteUnused(assets)
    } else if (what === 'gallery') {
      const photos = await writeClient.fetch<{ ref: string; name?: string; caption?: string }[]>(`*[_type == "guestPhoto" && _id in $ids]{ "ref": image.asset._ref, name, caption }`, { ids })
      const have = new Set(await writeClient.fetch<string[]>(`*[_type == "galleryImage"].image.asset._ref`))
      let order = (await writeClient.fetch<number | null>(`*[_type == "galleryImage"] | order(order desc)[0].order`)) ?? 0
      const tx = writeClient.transaction()
      let n = 0
      for (const p of photos) {
        if (!p.ref || have.has(p.ref)) continue
        have.add(p.ref)
        n++
        tx.create({
          _id: `galleryImage-${crypto.randomUUID()}`,
          _type: 'galleryImage',
          order: (order += 10),
          ...(p.caption ? { caption: p.caption } : {}),
          image: { _type: 'photo', asset: { _type: 'reference', _ref: p.ref }, alt: p.caption || (p.name ? `Photo shared by ${p.name}` : 'Photo shared by a guest'), placeholder: false },
        })
      }
      if (n) await tx.commit()
      updateTag('content')
    } else return { ok: false, error: FAILED }

    if (twins.length) updateTag('content')
    updateTag('guest-photos')
    return left ? { ok: false, error: FILE_LEFT } : { ok: true }
  })
}
