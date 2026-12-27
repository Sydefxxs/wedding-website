'use server'

import { updateTag } from 'next/cache'
import { requireOwner } from '@/lib/dashboard/auth'
import { deleteKeepsakes, setKeepsakeState } from '@/lib/dashboard/keepsakes'
import { gatherEverything, type Everything } from '@/lib/dashboard/everything'
import { keepsakeId } from '@/lib/keepsakes/store'
import { isSanityConfigured } from '@/sanity/env'
import type { SaveResult } from './actions'

const FAILED = 'That didn’t work. Please try again in a moment.'

export async function changeKeepsakes(ids: string[], what: 'show' | 'hide' | 'delete'): Promise<SaveResult> {
  await requireOwner()
  if (!isSanityConfigured || !Array.isArray(ids) || !ids.length || ids.length > 200) return { ok: false, error: FAILED }
  const full = ids.map((id) => keepsakeId(String(id)))
  if (!full.every((id) => id !== null) || !['show', 'hide', 'delete'].includes(what)) return { ok: false, error: FAILED }
  try {
    if (what === 'delete') await deleteKeepsakes(full)
    else await setKeepsakeState(full, what === 'show' ? 'shown' : 'hidden')
    updateTag('keepsakes')
    return { ok: true }
  } catch (err) {
    console.error('[dashboard] keepsake change failed', err)
    return { ok: false, error: FAILED }
  }
}

/** The list of files and pages for the "keep everything" download. */
export async function listEverything(): Promise<Everything | null> {
  await requireOwner()
  if (!isSanityConfigured) return null
  try {
    return await gatherEverything()
  } catch (err) {
    console.error('[dashboard] could not list everything', err)
    return null
  }
}
