/** Shared by the dashboard's Text invites page and its server code. Nothing here reads private data. */

import { translate, type Lang } from './i18n'

/** "opened": Messages was opened with the invite, but nobody has confirmed that it was sent. */
export type InviteStatus = 'none' | 'opened' | 'sent'

/** What the owner did. "cancel" (opened it but didn't send) never erases an invite that was sent; "undo" does. */
export const INVITE_STEPS = ['opened', 'sent', 'cancel', 'undo'] as const
export type InviteStep = (typeof INVITE_STEPS)[number]

export type InvitePerson = {
  key: string
  name: string
  /** E.164, or null when the guest list has no usable number for them */
  phone: string | null
  guestId?: string
  status: InviteStatus
  /** when it was sent, or opened if not confirmed yet */
  at?: string
  replied: boolean
}

export const INVITE_MESSAGE_MAX = 600

export type InviteDetails = { couple: string; date: string; deadline: string; link: string }

/** "The Lopez Family" → "Lopez Family", or "familia Lopez" in Spanish, so the greeting sounds natural. */
function greeting(name: string, lang: Lang) {
  const n = name.trim().replace(/^the\s+(?=\S)/i, '')
  return lang === 'es' ? n.replace(/^(.+?)\s+family$/i, 'familia $1') : n
}

/**
 * Fills {name} {couple} {date} {deadline} {link}. With no name, "Hi {name}!" becomes "Hi!".
 * `password` is the site password while it's on: guests can't open the link without it, so it's always added.
 */
export function fillInvite(template: string, v: InviteDetails & { name: string }, lang: Lang = 'en', password = '') {
  const name = greeting(v.name, lang)
  const values: Record<string, string> = { ...v, name }
  const text = (name ? template : template.replace(/,?[^\S\n]*\{name\}/g, ''))
    .replace(/\{(name|couple|date|deadline|link)\}/g, (_, key: string) => values[key])
    .trim()
  return password ? `${text}\n\n${translate(lang, 'Password: {password}', { password })}` : text
}

/** Opens the phone's own messaging app. "?&body=" is the form that both iPhone and Android understand. */
export const smsHref = (phone: string, text: string) => `sms:${phone}?&body=${encodeURIComponent(text)}`
