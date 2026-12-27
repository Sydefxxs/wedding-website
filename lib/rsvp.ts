/** Shared by the RSVP form, the server action and the GitHub Pages demo. */
import { translate, type Lang } from './i18n'

export type RsvpInput = {
  name: string
  family: string
  attending: boolean
  adults: number
  children: number
  plusOnes: number
  plusOneNames?: string
  guestNames?: string
  email?: string
  phone?: string
  dietary?: string
  song?: string
  message?: string
  /** language the guest was reading in, for error messages and emails */
  lang?: Lang
  /** honeypot — real people never fill this in */
  website?: string
}

export type RsvpResult = { ok: true; demo?: boolean; /** a confirmation email is on its way */ emailed?: boolean } | { ok: false; error: string }

/** "Maria Lopez" → "The Lopez Family" */
export function familyFromName(name: string, lang: Lang = 'en') {
  const last = name.trim().split(/\s+/).slice(1).pop()
  return last ? translate(lang, 'The {last} Family', { last: `${last[0].toUpperCase()}${last.slice(1)}` }) : ''
}

export const partySize = (r: Pick<RsvpInput, 'adults' | 'children' | 'plusOnes'>) => r.adults + r.children + r.plusOnes

/** Fills {family} {name} {count} {date} in the couple's editable messages. */
export function fillRsvpCopy(text: string, v: { family: string; name: string; count: number; date: string }, lang: Lang = 'en') {
  const seats = v.count === 1 ? translate(lang, 'a seat') : translate(lang, '{n} seats', { n: v.count })
  return text
    .replaceAll('{family}', v.family)
    .replaceAll('{name}', v.name.split(' ')[0] ?? v.name)
    .replaceAll('{count}', seats)
    .replaceAll('{date}', v.date)
}
