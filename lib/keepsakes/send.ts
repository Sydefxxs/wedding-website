import { finishUpload, sendPart, startUpload, type MediaInput } from '@/app/(site)/guestbook/actions'
import type { Lang } from '@/lib/i18n'
import { PART_BYTES, partCount } from './rules'

export type SendResult = { ok: true; demo?: boolean } | { ok: false; error?: string }

/** Tries a few times with growing pauses, because the signal at a venue comes and goes. */
async function insist(run: () => Promise<boolean>) {
  for (const wait of [0, 1000, 3000, 8000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait))
    if (await run().catch(() => false)) return true
  }
  return false
}

/** Browser only: sends a recording piece by piece. No `error` means the connection was the problem. */
export async function sendMedia(blob: Blob, meta: Omit<MediaInput, 'size' | 'type'>, lang: Lang, onProgress?: (share: number) => void): Promise<SendResult> {
  const started = await startUpload({ ...meta, size: blob.size, type: blob.type }, lang).catch(() => null)
  if (!started) return { ok: false }
  if (!started.ok || started.demo) return started
  const count = partCount(blob.size)
  for (let n = 0; n < count; n++) {
    const form = new FormData()
    form.set('id', started.id)
    form.set('n', String(n))
    form.set('part', blob.slice(n * PART_BYTES, (n + 1) * PART_BYTES))
    if (!(await insist(() => sendPart(form)))) return { ok: false }
    onProgress?.((n + 1) / count)
  }
  return { ok: await insist(() => finishUpload(started.id)) }
}
