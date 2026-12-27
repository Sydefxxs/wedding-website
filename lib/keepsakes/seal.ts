import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Anyone can list and download the files in our public Sanity dataset, so clips and voice messages are
 * locked before they're stored. Each one has its own key, kept only in its private record: deleting the
 * record makes the file unreadable for good, even if a copy of it survives somewhere.
 *
 * Stored piece = 12-byte nonce + locked bytes + 16-byte tag.
 */
export const newKey = () => randomBytes(32).toString('base64')

const context = (id: string, n: number) => Buffer.from(`${id}:${n}`)

export function seal(bytes: Uint8Array, key: string, id: string, n: number) {
  const nonce = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), nonce).setAAD(context(id, n))
  return Buffer.concat([nonce, c.update(bytes), c.final(), c.getAuthTag()])
}

/** Throws if the piece was changed, swapped with another one, or locked with a different key. */
export function unseal(stored: Uint8Array, key: string, id: string, n: number) {
  const b = Buffer.from(stored)
  const d = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), b.subarray(0, 12), { authTagLength: 16 }).setAAD(context(id, n))
  d.setAuthTag(b.subarray(b.length - 16))
  return Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()])
}
