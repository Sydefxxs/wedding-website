/**
 * Text the couple can also write in Spanish. Each one is stored next to the English field with "Es" at the end
 * (tagline → taglineEs). One list drives the Sanity schema, the dashboard forms and what the /es pages show.
 */
export const SPANISH_FIELDS: Record<string, readonly string[]> = {
  siteSettings: ['tagline', 'introEyebrow', 'introHeading', 'introBody', 'rsvpHeading', 'rsvpIntro', 'rsvpYesHeading', 'rsvpYesMessage', 'rsvpNoHeading', 'rsvpNoMessage', 'inviteMessage', 'registryHeading', 'registryBody', 'footerNote', 'photoCredit', 'bannerText', 'dayHeading', 'dayMessage', 'thanksHeading', 'thanksMessage', 'wearHeading', 'wearIntro', 'wearYes', 'wearNo', 'wearColors', 'quizIntro', 'guestbookHeading', 'guestbookIntro', 'capsuleHeading', 'capsuleIntro', 'albumHeading', 'albumIntro', 'albumCredit'],
  outfit: ['title', 'note'],
  quizQuestion: ['question', 'answerA', 'answerB', 'answerC', 'note'],
  event: ['name', 'attire', 'description'],
  storyMoment: ['title', 'dateLabel', 'body'],
  person: ['role', 'note'],
  faq: ['question', 'answer'],
  registryLink: ['name', 'note'],
  galleryImage: ['caption'],
  albumPhoto: ['caption'],
  page: ['title', 'eyebrow'],
  navLink: ['label'],
  richText: ['heading', 'body'],
  imageText: ['heading', 'body'],
  cta: ['heading', 'buttonLabel'],
}

export const esName = (name: string) => `${name}Es`

type Doc = Record<string, unknown>

/** Swaps in the couple's own Spanish wording where they wrote some. */
export function withSpanishWording<T>(kind: string, doc: T): T {
  if (!doc) return doc
  const out: Doc = { ...(doc as Doc) }
  for (const f of SPANISH_FIELDS[kind] ?? []) if (out[esName(f)]) out[f] = out[esName(f)]
  return out as T
}
