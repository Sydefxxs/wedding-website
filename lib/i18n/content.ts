import { TIME_ZONE } from '../dashboard/time'
import type { SiteContent } from '../types'
import { translate, type Lang } from '.'
import { withSpanishWording } from './fields'

/** Things that look like text but must never be translated. */
const KEEP = new Set(['id', 'src', 'href', 'url', 'mapUrl', 'slug', 'group', '_type', '_key', 'date', 'start', 'end', 'rsvpDeadline', 'partnerOne', 'partnerTwo', 'lastName', 'hashtag', 'contactEmail', 'address', 'venue', 'blurDataURL', 'colors', 'homeMode'])

/** Translates every text we already have Spanish for (the starter wording) and leaves the rest alone. */
function translateDeep<T>(lang: Lang, v: T): T {
  if (typeof v === 'string') return translate(lang, v) as T
  if (Array.isArray(v)) return v.map((x) => translateDeep(lang, x)) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, KEEP.has(k) ? x : translateDeep(lang, x)])) as T
  return v
}

const when = (iso: string, o: Intl.DateTimeFormatOptions) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : new Intl.DateTimeFormat('es-MX', { timeZone: TIME_ZONE, ...o }).format(d).replace(/\s/g, ' ')
}
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const spanishDate = (iso: string) => when(iso, { day: 'numeric', month: 'long', year: 'numeric' })
export const spanishDay = (iso: string) => when(iso, { weekday: 'long', day: 'numeric', month: 'long' })
export const spanishTime = (iso: string) => when(iso, { hour: 'numeric', minute: '2-digit', hour12: true })

/** Puts the couple's own Spanish wording in place, straight from the Sanity answer. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function spanishRecords(d: any) {
  d.settings = withSpanishWording('siteSettings', d.settings)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const each = (key: string, kind: string) => { d[key] = (d[key] ?? []).map((x: any) => withSpanishWording(kind, x)) }
  each('events', 'event')
  each('story', 'storyMoment')
  each('people', 'person')
  each('faqs', 'faq')
  each('registry', 'registryLink')
  each('gallery', 'galleryImage')
  each('album', 'albumPhoto')
  each('outfits', 'outfit')
  each('quiz', 'quizQuestion')
  each('pages', 'page')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  d.settings.nav = d.settings.nav?.map((n: any) => withSpanishWording('navLink', n))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const p of d.pages) p.sections = p.sections?.map((s: any) => withSpanishWording(s._type, s))
}

/** Shorter names for the menu bar, where the full page titles don't fit. */
const MENU: Record<string, string> = { 'Our Story': 'Historia', 'Wedding Party': 'Cortejo', 'Share Photos': 'Fotos', Registry: 'Regalos' }

/** Last step for every page: starter wording and dates in the guest's language. */
export function localize(lang: Lang, c: SiteContent): SiteContent {
  if (lang === 'en') return c
  const out = translateDeep(lang, c)
  out.settings.dateLabel = spanishDate(c.settings.date) ?? c.settings.dateLabel
  out.settings.rsvpDeadlineLabel = spanishDate(c.settings.rsvpDeadline) ?? c.settings.rsvpDeadlineLabel
  out.settings.nav = out.settings.nav.map((l, i) => ({ ...l, label: MENU[c.settings.nav[i].label] ?? l.label }))
  for (const e of out.events) {
    e.dayLabel = upper(spanishDay(e.start) ?? e.dayLabel)
    e.timeLabel = spanishTime(e.start) ?? e.timeLabel
  }
  return out
}
