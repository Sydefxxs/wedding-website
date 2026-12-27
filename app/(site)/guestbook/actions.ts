'use server'

import { isSanityConfigured } from '@/sanity/env'
import { tr, type Lang } from '@/lib/i18n'
import { tooMany } from '@/lib/keepsakes/limit'
import { LIMITS, MEDIA_TYPES, PART_BYTES, type MediaKind } from '@/lib/keepsakes/rules'
import { createNote, finishMedia, isFull, savePart, startMedia, uploadRules } from '@/lib/keepsakes/store'

/** Everything guests can leave: notes, sealed notes, voice messages and clips. All of it waits for the couple's approval. */

export type LeaveResult = { ok: true; demo?: boolean } | { ok: false; error: string }
export type StartResult = { ok: true; id: string; demo?: boolean } | { ok: false; error: string }

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function leaveNote(input: { kind: 'note' | 'capsule'; name: string; message: string; website?: string }, lang: Lang): Promise<LeaveResult> {
  const t = tr(lang)
  const kind = input?.kind === 'capsule' ? 'capsule' : 'note'
  const name = clean(input?.name, LIMITS.name)
  const message = clean(input?.message, LIMITS.message)
  if (!name) return { ok: false, error: t('Please add your name.') }
  if (!message) return { ok: false, error: t('Please write a message first.') }
  if (input.website) return { ok: true } // a robot filled in the hidden box
  if (!isSanityConfigured) return { ok: true, demo: true }
  if (await tooMany('note', 40)) return { ok: false, error: t('That’s a lot at once. Please wait a few minutes and try again.') }
  try {
    const rules = await uploadRules()
    if (kind === 'note' ? rules?.guestbookClosed : rules?.capsuleClosed) return { ok: false, error: t('This is closed right now.') }
    await createNote(kind, name, message)
    return { ok: true }
  } catch (err) {
    console.error('[keepsakes] note failed', err)
    return { ok: false, error: t('That didn’t send. Please try again.') }
  }
}

export type MediaInput = { kind: MediaKind; name: string; message?: string; code?: string; type: string; size: number; seconds: number; poster?: string }

export async function startUpload(input: MediaInput, lang: Lang): Promise<StartResult> {
  const t = tr(lang)
  const kind = input?.kind === 'video' ? 'video' : 'voice'
  const name = clean(input?.name, LIMITS.name)
  const { size, seconds } = input ?? {}
  const type = clean(input?.type, 60).split(';')[0]
  if (!name) return { ok: false, error: t('Please add your name.') }
  if (!MEDIA_TYPES[kind].includes(type) || !Number.isInteger(size) || size <= 0 || !Number.isFinite(seconds) || seconds < 0) return { ok: false, error: t('That file can’t be used here.') }
  if (size > LIMITS[kind].bytes || seconds > LIMITS[kind].seconds + 2) return { ok: false, error: t('That’s too long to send. Please try a shorter one.') }
  if (!isSanityConfigured) return { ok: true, id: 'demo', demo: true }
  if (await tooMany('media', 40)) return { ok: false, error: t('That’s a lot at once. Please wait a few minutes and try again.') }
  try {
    const rules = await uploadRules()
    if (kind === 'voice' ? rules?.guestbookClosed : rules?.clipsClosed) return { ok: false, error: t('This is closed right now.') }
    const code = rules?.code?.trim().toLowerCase()
    if (kind === 'video' && code && clean(input.code, 60).toLowerCase() !== code) return { ok: false, error: t('That upload code doesn’t match. Check the card on your table.') }
    if (await isFull()) return { ok: false, error: t('This is closed right now.') }
    const poster = typeof input.poster === 'string' && input.poster.length < 90_000 && /^\/9j\/[A-Za-z0-9+/]+=*$/.test(input.poster) ? input.poster : undefined
    return { ok: true, id: await startMedia({ kind, name, message: clean(input.message, LIMITS.caption), type, size, seconds: Math.round(seconds), poster }) }
  } catch (err) {
    console.error('[keepsakes] start failed', err)
    return { ok: false, error: t('That didn’t send. Please try again.') }
  }
}

export async function sendPart(form: FormData): Promise<boolean> {
  const id = form.get('id'), n = Number(form.get('n')), part = form.get('part')
  if (typeof id !== 'string' || !(part instanceof Blob) || part.size > PART_BYTES || !isSanityConfigured) return false
  if (await tooMany('part', 900)) return false
  try {
    return await savePart(id, n, new Uint8Array(await part.arrayBuffer()))
  } catch (err) {
    console.error('[keepsakes] piece failed', err)
    return false
  }
}

export async function finishUpload(id: string): Promise<boolean> {
  if (typeof id !== 'string' || !isSanityConfigured) return false
  try {
    return await finishMedia(id)
  } catch (err) {
    console.error('[keepsakes] finish failed', err)
    return false
  }
}
