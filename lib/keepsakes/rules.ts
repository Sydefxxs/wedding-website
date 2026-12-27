/** Shared by the guest forms, the server and the dashboard. No secrets here: this file reaches the browser. */

/** note = guest book · capsule = sealed until the first anniversary · voice and video have a sound or video file */
export type KeepsakeKind = 'note' | 'capsule' | 'voice' | 'video'
export type MediaKind = 'voice' | 'video'
export type KeepsakeState = 'waiting' | 'shown' | 'hidden'

/** Files travel in pieces, because our host refuses requests over 4.5 MB. */
export const PART_BYTES = 3.5 * 1024 * 1024

export const LIMITS = {
  name: 80,
  message: 2000,
  caption: 200,
  voice: { seconds: 120, bytes: 8 * 1024 * 1024 },
  video: { seconds: 60, bytes: 60 * 1024 * 1024 },
  /** All clips and voice messages together. Leaves most of the free 100 GB for photos. */
  total: 60 * 1024 ** 3,
} as const

export const MEDIA_TYPES: Record<MediaKind, string[]> = {
  voice: ['audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg'],
  video: ['video/mp4'],
}

export const partCount = (size: number) => Math.ceil(size / PART_BYTES)
/** How many bytes piece n of a file must have. */
export const partSize = (size: number, n: number) => Math.min(PART_BYTES, size - n * PART_BYTES)

/** The same day and time one year after the wedding. */
export function anniversaryOf(weddingIso: string) {
  const year = Number(weddingIso.slice(0, 4))
  return `${year + 1}${weddingIso.slice(4)}`
}
/** Capsule notes open at the start of the anniversary day, not at the hour of the ceremony. */
export const capsuleOpensAt = (weddingIso: string) => anniversaryOf(weddingIso).replace(/T\d{2}:\d{2}:\d{2}(\.\d+)?/, 'T00:00:00')

export type ByteRange = { start: number; end: number }
/** "bytes=0-99" → { start: 0, end: 99 } · null = send everything · "bad" = can't be satisfied */
export function parseRange(header: string | null, size: number): ByteRange | null | 'bad' {
  const m = header && /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m || (!m[1] && !m[2])) return null
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  return start >= size || start > end ? 'bad' : { start, end }
}
