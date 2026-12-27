/** Shared by the dashboard's Text invites page and its server code. Nothing here reads private data. */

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

/** Fills {name} {couple} {date} {deadline} {link}. "The Lopez Family" is greeted as "Hi Lopez Family!"; with no name, "Hi {name}!" becomes "Hi!". */
export function fillInvite(template: string, v: { name: string; couple: string; date: string; deadline: string; link: string }) {
  const name = v.name.trim().replace(/^the\s+(?=\S)/i, '')
  const values: Record<string, string> = { ...v, name }
  return (name ? template : template.replace(/[^\S\n]*\{name\}/g, ''))
    .replace(/\{(name|couple|date|deadline|link)\}/g, (_, key: string) => values[key])
    .trim()
}

/** Opens the phone's own messaging app. "?&body=" is the form that both iPhone and Android understand. */
export const smsHref = (phone: string, text: string) => `sms:${phone}?&body=${encodeURIComponent(text)}`
