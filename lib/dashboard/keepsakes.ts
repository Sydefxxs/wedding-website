import 'server-only'
import { getContent } from '@/lib/content'
import { capsuleOpensAt, type KeepsakeKind, type KeepsakeState } from '@/lib/keepsakes/rules'
import { shortId } from '@/lib/keepsakes/store'
import { writeClient } from '@/sanity/lib/write-client'
import { requireOwner } from './auth'

export type OwnerKeepsake = { id: string; kind: KeepsakeKind; state: KeepsakeState; name: string; message?: string; seconds?: number; createdAt: string; hasPoster: boolean; type?: string; size?: number }
export type Capsule = { opensAt: string; open: boolean; count: number; notes: OwnerKeepsake[] }

const FIELDS = `{ _id, kind, state, name, message, seconds, createdAt, type, size, "hasPoster": defined(poster) }`
const load = async (filter: string) =>
  (await writeClient.fetch<(OwnerKeepsake & { _id: string })[]>(`*[_type == "keepsake" && state != "uploading" && ${filter}] | order(createdAt desc)${FIELDS}`)).map(({ _id, ...d }) => ({ ...d, id: shortId(_id) }))

export async function getOwnerKeepsakes(): Promise<OwnerKeepsake[]> {
  await requireOwner()
  return load(`kind != "capsule"`)
}

/** Before the anniversary this never reads the notes themselves, only how many there are. */
export async function getCapsule(): Promise<Capsule> {
  await requireOwner()
  const { settings } = await getContent()
  const opensAt = capsuleOpensAt(settings.date)
  const open = Date.now() >= Date.parse(opensAt)
  if (open) {
    const notes = await load(`kind == "capsule"`)
    return { opensAt, open, count: notes.length, notes }
  }
  return { opensAt, open, count: await writeClient.fetch<number>(`count(*[_type == "keepsake" && kind == "capsule"])`), notes: [] }
}

/** Only touches guest book messages, voice messages and clips. Sealed notes can't be shown to guests by any route. */
export async function setKeepsakeState(ids: string[], state: 'shown' | 'hidden') {
  await requireOwner()
  const found = await writeClient.fetch<string[]>(`*[_id in $ids && _type == "keepsake" && kind != "capsule" && state != "uploading"]._id`, { ids })
  if (!found.length) return
  const tx = writeClient.transaction()
  for (const id of found) tx.patch(id, (p) => p.set({ state }))
  await tx.commit()
}

export async function deleteKeepsakes(ids: string[]) {
  await requireOwner()
  await erase(await writeClient.fetch<string[]>(`*[_id in $ids && _type == "keepsake"]._id`, { ids }))
}

/** Uploads that were never finished, for example when a phone lost its signal. */
export async function clearUnfinished() {
  const before = new Date(Date.now() - 24 * 60 * 60_000).toISOString()
  await erase(await writeClient.fetch<string[]>(`*[_type == "keepsake" && state == "uploading" && createdAt < $before][0...50]._id`, { before }))
}

/** The record goes first: it holds the only key, so the files are unreadable even if removing one fails. */
async function erase(ids: string[]) {
  if (!ids.length) return
  const files = await writeClient.fetch<string[]>(`array::unique(*[_id in $ids].parts[].asset._ref)`, { ids })
  const tx = writeClient.transaction()
  for (const id of ids) tx.delete(id)
  await tx.commit()
  for (const f of files.filter(Boolean)) await writeClient.delete(f).catch((err) => console.error('[dashboard] keepsake file not deleted', f, err))
}
