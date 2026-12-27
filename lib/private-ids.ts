/**
 * Our Sanity dataset is public, so anyone can read documents whose ID has no dot in it.
 * Documents under a path ("rsvp.abc") are only returned to signed-in editors and server tokens.
 * Everything personal must be created with an ID from this file.
 * https://www.sanity.io/docs/content-lake/ids
 */
export const PRIVATE_TYPES = ['rsvp', 'guest', 'guestPhoto', 'invite', 'planItem', 'planContact', 'task', 'budgetItem', 'keepsake'] as const
export type PrivateType = (typeof PRIVATE_TYPES)[number]

/** Single document for settings strangers must not see (the photo upload code). Type: privateSettings */
export const PRIVATE_SETTINGS_ID = 'settings.private'

/** privateId('rsvp') → "rsvp.<random>" · privateId('guest', 'the-lopez-family') → "guest.the-lopez-family" */
export const privateId = (type: PrivateType, key: string = crypto.randomUUID()) => `${type}.${key}`

/** The private ID an existing document should have. Keeps the "drafts." prefix; IDs that are already private don't change. */
export function toPrivateId(type: PrivateType, id: string) {
  const draft = id.startsWith('drafts.')
  const base = draft ? id.slice('drafts.'.length) : id
  if (base.startsWith(`${type}.`)) return id
  return `${draft ? 'drafts.' : ''}${privateId(type, base.replace(new RegExp(`^${type}-`), ''))}`
}
