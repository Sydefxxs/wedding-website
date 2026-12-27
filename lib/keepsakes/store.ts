import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { dataset, isSanityConfigured, projectId } from '@/sanity/env'
import { writeClient } from '@/sanity/lib/write-client'
import { privateId } from '@/lib/private-ids'
import { LIMITS, PART_BYTES, parseRange, partCount, partSize, type KeepsakeKind, type KeepsakeState, type MediaKind } from './rules'
import { newKey, seal, unseal } from './seal'

/** Reads and writes for guests. What only the couple may see is in lib/dashboard/keepsakes.ts. */

type Part = { _key: string; n: number; asset: { _type: 'reference'; _ref: string } }
export type MediaDoc = { _id: string; _rev: string; kind: MediaKind; type: string; size: number; key: string; poster?: string; parts?: Part[] }

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
/** The part of the ID that may appear in web addresses → the record's real ID. */
export const keepsakeId = (short: string) => (UUID.test(short) ? privateId('keepsake', short) : null)
export const shortId = (id: string) => id.slice('keepsake.'.length)

/* ── Leaving something ── */

export async function createNote(kind: 'note' | 'capsule', name: string, message: string) {
  await writeClient.create({ _id: privateId('keepsake'), _type: 'keepsake', kind, state: 'waiting', name, message, createdAt: new Date().toISOString() })
}

export async function isFull() {
  const used = await writeClient.fetch<number>(`math::sum(*[_type == "keepsake" && defined(size)].size)`)
  return (used ?? 0) > LIMITS.total
}

/** The code for sharing photos, if the couple set one. It's moving from the public settings to a private record. */
export async function uploadRules() {
  return writeClient.fetch<{ code?: string; clipsClosed?: boolean; guestbookClosed?: boolean; capsuleClosed?: boolean }>(
    `{ "code": coalesce(*[_id == "settings.private"][0].guestUploadCode, *[_id == "siteSettings"][0].guestUploadCode), ...*[_id == "siteSettings"][0]{ clipsClosed, guestbookClosed, capsuleClosed } }`,
  )
}

export type NewMedia = { kind: MediaKind; name: string; message: string; type: string; size: number; seconds: number; poster?: string }

export async function startMedia(m: NewMedia) {
  const _id = privateId('keepsake')
  await writeClient.create({ _id, _type: 'keepsake', ...m, state: 'uploading', key: newKey(), createdAt: new Date().toISOString() })
  return shortId(_id)
}

const MEDIA = `{ _id, _rev, kind, type, size, key, poster, parts[]{ _key, n, asset } }`
const uploading = (id: string) => writeClient.fetch<MediaDoc | null>(`*[_id == $id && state == "uploading"][0]${MEDIA}`, { id })

/**
 * Sending the same piece twice is fine, so the browser can retry after a dropped connection. The second one isn't
 * stored: each piece is kept once, or resending could fill the storage past the limit that isFull() counts.
 */
export async function savePart(short: string, n: number, bytes: Uint8Array) {
  const id = keepsakeId(short)
  const doc = id && (await uploading(id))
  if (!doc || !Number.isInteger(n) || n < 0 || n >= partCount(doc.size) || bytes.length !== partSize(doc.size, n)) return false
  if (doc.parts?.some((p) => p.n === n)) return true
  const asset = await writeClient.assets.upload('file', seal(bytes, doc.key, doc._id, n), { filename: 'keepsake.bin', contentType: 'application/octet-stream' })
  try {
    await writeClient
      .patch(doc._id)
      .ifRevisionId(doc._rev) // fails if another copy of this piece got in first, or the record was deleted
      .setIfMissing({ parts: [] })
      .append('parts', [{ _key: `p${n}`, n, asset: { _type: 'reference', _ref: asset._id } }])
      .commit()
  } catch (err) {
    // The answer may have been lost after the save worked: a file that's in use can't be deleted, so this is safe
    await writeClient.delete(asset._id).catch(() => {})
    throw err
  }
  return true
}

export async function finishMedia(short: string) {
  const id = keepsakeId(short)
  const doc = id && (await uploading(id))
  if (!doc || new Set(doc.parts?.map((p) => p.n)).size !== partCount(doc.size)) return false
  await writeClient.patch(doc._id).set({ state: 'waiting' }).commit()
  return true
}

/* ── What guests can see ── */

export type PublicKeepsake = { id: string; kind: Exclude<KeepsakeKind, 'capsule'>; name: string; message?: string; seconds?: number; createdAt: string; hasPoster: boolean }

/** Only what the couple approved. Capsule notes are left out by the query itself. */
export async function getKeepsakes(kinds: PublicKeepsake['kind'][]): Promise<PublicKeepsake[]> {
  'use cache'
  cacheTag('keepsakes')
  if (!isSanityConfigured) {
    cacheLife('max')
    return []
  }
  try {
    const docs = await writeClient.fetch<(PublicKeepsake & { _id: string })[]>(
      `*[_type == "keepsake" && state == "shown" && kind in $kinds && kind != "capsule"] | order(createdAt desc)[0...500]{ _id, kind, name, message, seconds, createdAt, "hasPoster": defined(poster) }`,
      { kinds },
    )
    cacheLife('max')
    return docs.map(({ _id, ...d }) => ({ ...d, id: shortId(_id) }))
  } catch (err) {
    console.error('[keepsakes] could not load', err)
    cacheLife('minutes') // long enough that a hiccup while the site is being built doesn't stop the build
    return []
  }
}

export async function findMedia(short: string, states: KeepsakeState[]) {
  const id = keepsakeId(short)
  if (!id || !isSanityConfigured) return null
  return writeClient.fetch<MediaDoc | null>(`*[_id == $id && kind in ["voice", "video"] && state in $states][0]${MEDIA}`, { id, states })
}

/* ── Playing a clip or voice message ── */

async function openPart(doc: MediaDoc, n: number) {
  const ref = doc.parts?.find((p) => p.n === n)?.asset._ref
  const m = /^file-([a-f0-9]+)-([a-z0-9]+)$/.exec(ref ?? '')
  if (!m) throw new Error(`Piece ${n} is missing`)
  const res = await fetch(`https://cdn.sanity.io/files/${projectId}/${dataset}/${m[1]}.${m[2]}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Piece ${n} answered ${res.status}`)
  return unseal(new Uint8Array(await res.arrayBuffer()), doc.key, doc._id, n)
}

const PRIVATE = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" }

/** Unlocks and sends a file piece by piece. Phones ask for a range first, and won't play without it. */
export function mediaResponse(doc: MediaDoc | null, req: Request) {
  if (!doc) return new Response('Not found', { status: 404, headers: PRIVATE })

  if (new URL(req.url).searchParams.has('poster')) {
    const jpeg = doc.poster && Buffer.from(doc.poster, 'base64')
    return jpeg ? new Response(new Uint8Array(jpeg), { headers: { ...PRIVATE, 'Content-Type': 'image/jpeg' } }) : new Response('Not found', { status: 404, headers: PRIVATE })
  }

  const range = parseRange(req.headers.get('range'), doc.size)
  if (range === 'bad') return new Response(null, { status: 416, headers: { ...PRIVATE, 'Content-Range': `bytes */${doc.size}` } })
  const { start, end } = range ?? { start: 0, end: doc.size - 1 }

  let stopped = false
  let n = Math.floor(start / PART_BYTES)
  const last = Math.floor(end / PART_BYTES)
  const body = new ReadableStream<Uint8Array>({
    async pull(c) {
      try {
        const from = n * PART_BYTES
        const bytes = await openPart(doc, n)
        if (stopped) return
        c.enqueue(new Uint8Array(bytes.subarray(Math.max(0, start - from), Math.min(bytes.length, end - from + 1))))
        if (n++ === last) c.close()
      } catch (err) {
        console.error('[keepsakes] could not play', doc._id, err)
        if (!stopped) c.error(err)
      }
    },
    // The guest paused, skipped ahead or left the page
    cancel() { stopped = true },
  }, { highWaterMark: 0 })

  return new Response(body, {
    status: range ? 206 : 200,
    headers: {
      ...PRIVATE,
      'Content-Type': doc.type,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
      ...(range ? { 'Content-Range': `bytes ${start}-${end}/${doc.size}` } : {}),
    },
  })
}
