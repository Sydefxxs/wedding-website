/**
 * Browser-only guest book used by the GitHub Pages preview (no server there).
 * scripts/build-pages.sh swaps this in for app/(site)/guestbook/actions.ts. Nothing is saved.
 */
import type { Lang } from '@/lib/i18n'
import type { MediaKind } from '@/lib/keepsakes/rules'

export type LeaveResult = { ok: true; demo?: boolean } | { ok: false; error: string }
export type StartResult = { ok: true; id: string; demo?: boolean } | { ok: false; error: string }
export type MediaInput = { kind: MediaKind; name: string; message?: string; code?: string; type: string; size: number; seconds: number; poster?: string }

/* eslint-disable @typescript-eslint/no-unused-vars -- same shape as the real actions */
export const leaveNote = async (_: { kind: 'note' | 'capsule'; name: string; message: string; website?: string }, __: Lang): Promise<LeaveResult> => ({ ok: true, demo: true })
export const startUpload = async (_: MediaInput, __: Lang): Promise<StartResult> => ({ ok: true, id: 'demo', demo: true })
export const sendPart = async (_: FormData) => true
export const finishUpload = async (_: string) => true
