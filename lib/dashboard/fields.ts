import { HOME_MODES } from '../phase'
import { SPANISH_FIELDS, esName } from '../i18n/fields'

/**
 * What the dashboard can edit. One list drives the forms, the checks on the server and what gets saved,
 * so adding a field here is all it takes (plus the Sanity schema and lib/content.ts).
 */
import { PRIVATE_TYPES, type PrivateType } from '../private-ids'

export type FieldType = 'text' | 'area' | 'photo' | 'datetime' | 'date' | 'toggle' | 'number' | 'money' | 'url' | 'link' | 'email' | 'phone' | 'choice' | 'slug' | 'names' | 'list'

export type Field = {
  name: string
  label: string
  type: FieldType
  hint?: string
  required?: boolean
  max?: number
  min?: number
  options?: { value: string; label: string }[]
  /** type "list": the kinds of rows it can hold, keyed by Sanity _type */
  of?: Record<string, { label: string; fields: Field[] }>
  /** value a new entry starts with */
  initial?: string | number | boolean
}

export type Kind = 'siteSettings' | 'event' | 'storyMoment' | 'person' | 'faq' | 'registryLink' | 'galleryImage' | 'albumPhoto' | 'page' | 'outfit' | 'quizQuestion' | PrivateType

const text = (name: string, label: string, o: Partial<Field> = {}): Field => ({ name, label, type: 'text', max: 200, ...o })
const area = (name: string, label: string, o: Partial<Field> = {}): Field => ({ name, label, type: 'area', max: 4000, ...o })
const photo = (name: string, label: string, o: Partial<Field> = {}): Field => ({ name, label, type: 'photo', ...o })

const LINK_HINT = 'A page on this site, like /rsvp, or a full web address starting with https://'

/** Adds a Spanish box for each text guests can read in Spanish (see lib/i18n/fields.ts). */
function withSpanish(kind: string, fields: Field[]): Field[] {
  const extra = fields
    .filter((f) => SPANISH_FIELDS[kind]?.includes(f.name))
    .map((f): Field => ({ ...f, name: esName(f.name), label: `${f.label}, in Spanish`, required: false, initial: undefined, hint: 'Optional. If it’s empty, Spanish readers see your English text.' }))
  return [...fields.map((f) => (f.of ? { ...f, of: Object.fromEntries(Object.entries(f.of).map(([k, row]) => [k, { ...row, fields: withSpanish(k, row.fields) }])) } : f)), ...extra]
}

const pageBlocks: Field['of'] = {
  richText: { label: 'Text', fields: [text('heading', 'Heading'), area('body', 'Text', { required: true })] },
  imageText: {
    label: 'Photo and text',
    fields: [text('heading', 'Heading', { required: true }), area('body', 'Text'), photo('image', 'Photo', { required: true }), { name: 'reverse', label: 'Put the photo on the right', type: 'toggle' }],
  },
  cta: {
    label: 'Button',
    fields: [text('heading', 'Heading', { required: true }), text('buttonLabel', 'Button text', { required: true, initial: 'RSVP' }), { name: 'href', label: 'Where the button goes', type: 'link', required: true, hint: LINK_HINT, initial: '/rsvp' }],
  },
}

export type Collection = {
  kind: Kind
  singular: string
  /** field shown as the title of each entry */
  titleField: string
  subtitleField?: string
  /** can be moved up and down */
  ordered: boolean
  fields: Field[]
}

export type Section = {
  slug: string
  title: string
  blurb: string
  /** page to open when they press "See it on the site" */
  view: string
  settings?: { heading?: string; fields: Field[] }
  collection?: Collection
}

const BASE_SECTIONS: Section[] = [
  {
    slug: 'home',
    title: 'Home page',
    blurb: 'The big first photo and the welcome message.',
    view: '/',
    settings: {
      fields: [
        photo('heroImage', 'Big photo at the top', { required: true, hint: 'Tall photos look best here, especially on phones.' }),
        text('tagline', 'Line under your names'),
        text('introEyebrow', 'Small label above the welcome'),
        text('introHeading', 'Welcome heading', { required: true }),
        area('introBody', 'Welcome message', { required: true, hint: 'Leave an empty line to start a new paragraph.' }),
        photo('introImage', 'Photo beside the welcome', { required: true }),
      ],
    },
  },
  {
    slug: 'details',
    title: 'Names and date',
    blurb: 'Your names, the wedding date, the RSVP deadline and how to reach you.',
    view: '/',
    settings: {
      fields: [
        text('partnerOne', 'First name, left', { required: true, max: 40 }),
        text('partnerTwo', 'First name, right', { required: true, max: 40 }),
        text('lastName', 'Last name', { max: 40 }),
        { name: 'date', label: 'Wedding date and ceremony time', type: 'datetime', required: true, hint: 'Runs the countdown. Also update the times under Schedule.' },
        text('location', 'City', { required: true }),
        { name: 'rsvpDeadline', label: 'Last day to RSVP', type: 'datetime', required: true, hint: 'The RSVP form closes by itself after this. If you change it, check the FAQ too.' },
        text('hashtag', 'Hashtag', { max: 60 }),
        { name: 'contactEmail', label: 'Email for guest questions', type: 'email' },
      ],
    },
  },
  {
    slug: 'schedule',
    title: 'Schedule',
    blurb: 'Ceremony, dinner, party: times, place and dress code.',
    view: '/schedule',
    collection: {
      kind: 'event', singular: 'event', titleField: 'name', subtitleField: 'start', ordered: false,
      fields: [
        text('name', 'Name', { required: true }),
        { name: 'start', label: 'Starts', type: 'datetime', required: true },
        { name: 'end', label: 'Ends', type: 'datetime' },
        text('venue', 'Place', { required: true }),
        text('address', 'Address', { required: true }),
        { name: 'mapUrl', label: 'Google Maps link', type: 'url', hint: 'Optional. Without it, the address is used.' },
        text('attire', 'Dress code'),
        area('description', 'Description', { required: true }),
        photo('image', 'Photo'),
      ],
    },
  },
  {
    slug: 'story',
    title: 'Our Story',
    blurb: 'The moments on your timeline.',
    view: '/story',
    collection: {
      kind: 'storyMoment', singular: 'moment', titleField: 'title', subtitleField: 'dateLabel', ordered: true,
      fields: [text('title', 'Title', { required: true }), text('dateLabel', 'When', { hint: 'For example: Summer 2019' }), area('body', 'What happened'), photo('image', 'Photo', { required: true })],
    },
  },
  {
    slug: 'party',
    title: 'Wedding Party',
    blurb: 'Your parents and padrinos.',
    view: '/party',
    collection: {
      kind: 'person', singular: 'person', titleField: 'name', subtitleField: 'role', ordered: true,
      fields: [
        text('name', 'Name', { required: true, hint: 'For a couple, write both names.' }),
        { name: 'group', label: 'Section', type: 'choice', required: true, initial: 'padrinos', options: [{ value: 'parents', label: 'Our parents' }, { value: 'padrinos', label: 'Padrinos' }] },
        text('role', 'Role'),
        text('note', 'One line about them'),
        photo('image', 'Photo'),
      ],
    },
  },
  {
    slug: 'gallery',
    title: 'Gallery',
    blurb: 'Your own photos. Add, hide, reorder or remove them.',
    view: '/gallery',
    collection: {
      kind: 'galleryImage', singular: 'photo', titleField: 'caption', ordered: true,
      fields: [photo('image', 'Photo', { required: true }), text('caption', 'Caption'), { name: 'hidden', label: 'Hide from guests', type: 'toggle' }],
    },
  },
  {
    slug: 'guest-book',
    title: 'Guest book and time capsule',
    blurb: 'What guests read before they leave you a message, a sealed note or a video. An empty box keeps the wording that’s on the page now.',
    view: '/guestbook',
    settings: {
      fields: [
        text('guestbookHeading', 'Guest book heading'),
        area('guestbookIntro', 'Guest book message'),
        { name: 'guestbookClosed', label: 'Stop new guest book messages', type: 'toggle', hint: 'The ones you approved stay on the page.' },
        text('capsuleHeading', 'Time capsule heading'),
        area('capsuleIntro', 'Time capsule message'),
        { name: 'capsuleClosed', label: 'Stop new time capsule notes', type: 'toggle' },
        { name: 'clipsClosed', label: 'Stop new video clips', type: 'toggle', hint: 'Videos are on the Share Photos page.' },
      ],
    },
  },
  {
    slug: 'album',
    title: 'Wedding album',
    blurb: 'Your photographer’s photos, for guests to see and download. Ask for their permission first.',
    view: '/album',
    settings: { heading: 'Top of the page', fields: [text('albumHeading', 'Heading'), area('albumIntro', 'Message'), text('albumCredit', 'Photographer credit', { hint: 'For example: Photos by, and their name' })] },
    collection: {
      kind: 'albumPhoto', singular: 'photo', titleField: 'caption', ordered: true,
      fields: [photo('image', 'Photo', { required: true }), text('caption', 'Caption'), { name: 'hidden', label: 'Hide from guests', type: 'toggle' }],
    },
  },
  {
    slug: 'registry',
    title: 'Registry',
    blurb: 'Gift links and the message above them.',
    view: '/registry',
    settings: { heading: 'Top of the page', fields: [text('registryHeading', 'Heading', { required: true }), area('registryBody', 'Message'), photo('registryImage', 'Photo', { required: true })] },
    collection: {
      kind: 'registryLink', singular: 'link', titleField: 'name', subtitleField: 'url', ordered: true,
      fields: [text('name', 'Name', { required: true }), { name: 'url', label: 'Web address', type: 'url', required: true }, text('note', 'Short note')],
    },
  },
  {
    slug: 'faq',
    title: 'FAQ',
    blurb: 'Questions your guests ask, with your answers.',
    view: '/faq',
    collection: {
      kind: 'faq', singular: 'question', titleField: 'question', ordered: true,
      fields: [text('question', 'Question', { required: true }), area('answer', 'Answer', { required: true })],
    },
  },
  {
    slug: 'rsvp-page',
    title: 'RSVP page',
    blurb: 'What guests read before and after they reply.',
    view: '/rsvp',
    settings: {
      fields: [
        text('rsvpHeading', 'Heading', { required: true }),
        area('rsvpIntro', 'Message above the form', { required: true }),
        text('rsvpYesHeading', 'Heading after a yes', { required: true, hint: '{family} becomes their family name.' }),
        area('rsvpYesMessage', 'Thank-you after a yes', { required: true, hint: 'You can use {family}, {name}, {count} and {date}.' }),
        text('rsvpNoHeading', 'Heading after a no', { required: true }),
        area('rsvpNoMessage', 'Message after a no', { required: true }),
        { name: 'rsvpMaxParty', label: 'Most people in one reply', type: 'number', min: 1, max: 30, required: true },
        { name: 'rsvpPlusOnes', label: 'Ask about plus ones', type: 'toggle' },
      ],
    },
  },
  {
    slug: 'pages',
    title: 'Extra pages',
    blurb: 'Pages you make yourself, like Things to Do.',
    view: '/',
    collection: {
      kind: 'page', singular: 'page', titleField: 'title', subtitleField: 'slug', ordered: false,
      fields: [
        text('title', 'Title', { required: true }),
        { name: 'slug', label: 'Web address', type: 'slug', max: 60, required: true, hint: 'Small letters and dashes, like things-to-do. To show the page in the menu, add it under Menu and footer.' },
        text('eyebrow', 'Small label above the title'),
        { name: 'sections', label: 'What’s on the page', type: 'list', of: pageBlocks },
      ],
    },
  },
  {
    slug: 'day',
    title: 'News, wedding day and after',
    blurb: 'The news banner, what the home page shows on the day, and the thank-you afterwards.',
    view: '/',
    settings: {
      fields: [
        { name: 'bannerOn', label: 'Show the news banner', type: 'toggle' },
        text('bannerText', 'News banner', { max: 140, hint: 'One line at the top of every page. For example: Doors open at 5:30.' }),
        { name: 'homeMode', label: 'Home page', type: 'choice', required: true, initial: 'auto', options: HOME_MODES.map((m) => ({ value: m.value, label: m.title })), hint: 'Leave it on automatic and it changes by itself. You can always look at the other two at /today and /thank-you.' },
        { name: 'envelopeOff', label: 'Skip the envelope on the first visit', type: 'toggle' },
        text('dayHeading', 'Wedding day heading'),
        area('dayMessage', 'Wedding day message', { max: 600 }),
        text('thanksHeading', 'Thank-you heading'),
        area('thanksMessage', 'Thank-you message', { hint: 'Leave an empty line to start a new paragraph.' }),
        photo('thanksImage', 'Thank-you photo', { hint: 'Empty shows the big photo from your home page.' }),
      ],
    },
  },
  {
    slug: 'wear',
    title: 'What to wear',
    blurb: 'What your dress code means, with photo examples if you like.',
    view: '/what-to-wear',
    settings: {
      heading: 'The guide',
      fields: [
        text('wearHeading', 'Heading'),
        area('wearIntro', 'Message'),
        area('wearYes', 'Good choices', { hint: 'One per line.' }),
        area('wearNo', 'Please avoid', { hint: 'One per line. Empty hides this list.' }),
        area('wearColors', 'About colors', { max: 600, hint: 'For example, colors you’d like guests to leave for the wedding party. Empty hides it.' }),
      ],
    },
    collection: {
      kind: 'outfit', singular: 'example', titleField: 'title', subtitleField: 'note', ordered: true,
      fields: [photo('image', 'Photo', { required: true }), text('title', 'What it shows', { required: true }), text('note', 'Short note')],
    },
  },
  {
    slug: 'quiz',
    title: 'Quiz',
    blurb: 'How well do guests know you two? The quiz shows up once it has a question.',
    view: '/quiz',
    settings: { heading: 'Top of the page', fields: [area('quizIntro', 'Message', { max: 600 })] },
    collection: {
      kind: 'quizQuestion', singular: 'question', titleField: 'question', ordered: true,
      fields: [
        text('question', 'Question', { required: true }),
        text('answerA', 'Answer A', { required: true }),
        text('answerB', 'Answer B', { required: true }),
        text('answerC', 'Answer C', { required: true }),
        { name: 'right', label: 'The right one', type: 'choice', required: true, initial: 'a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }] },
        text('note', 'The story behind it', { hint: 'Optional. Guests see it after they answer.' }),
      ],
    },
  },
  {
    slug: 'menu',
    title: 'Menu and footer',
    blurb: 'Menu links, the footer note and the photo shown when you text the link.',
    view: '/',
    settings: {
      fields: [
        { name: 'nav', label: 'Menu links', type: 'list', required: true, of: { navLink: { label: 'Link', fields: [text('label', 'Text', { required: true, max: 40 }), { name: 'href', label: 'Goes to', type: 'link', required: true, hint: LINK_HINT }] } } },
        text('footerNote', 'Footer note'),
        text('photoCredit', 'Photo credit'),
        photo('shareImage', 'Photo shown when you text the link', { required: true }),
      ],
    },
  },
]

export const SECTIONS: Section[] = BASE_SECTIONS.map((s) => ({
  ...s,
  settings: s.settings && { ...s.settings, fields: withSpanish('siteSettings', s.settings.fields) },
  collection: s.collection && { ...s.collection, fields: withSpanish(s.collection.kind, s.collection.fields) },
}))

export const PHOTO_SETTINGS: Field[] = [
  { name: 'guestUploadsOpen', label: 'Guests can add photos', type: 'toggle' },
  { name: 'moderateGuestPhotos', label: 'I approve photos before anyone sees them', type: 'toggle' },
  { name: 'guestUploadCode', label: 'Code guests type to add photos', type: 'text', max: 40, hint: 'Print it on your table cards. Leave it empty and anyone with the link can add photos.' },
]

/** Settings strangers must not read. They're saved in their own private record, never in siteSettings. */
export const SECRET_SETTINGS = ['guestUploadCode']

export const GUESTS: Collection = {
  kind: 'guest', singular: 'family', titleField: 'household', ordered: false,
  fields: [
    text('household', 'Invitation name', { required: true, max: 120, hint: 'For example: The Lopez Family' }),
    { name: 'members', label: 'People invited', type: 'names', required: true, hint: 'One name per line.' },
    { name: 'phone', label: 'Cell phone', type: 'phone', hint: 'Used for text invites. Only you can see it.' },
  ],
}

const people = (name: string, label: string): Field => ({ name, label, type: 'number', min: 0, max: 30, required: true, initial: 0 })
export const RSVPS: Collection = {
  kind: 'rsvp', singular: 'reply', titleField: 'household', ordered: false,
  fields: [
    text('household', 'Family', { required: true, max: 120 }),
    text('name', 'Who replied', { required: true, max: 120 }),
    { name: 'attending', label: 'They’re coming', type: 'toggle', initial: true },
    people('adults', 'Adults'),
    people('children', 'Children'),
    people('plusOnes', 'Plus ones'),
    area('guestNames', 'Names of everyone coming', { max: 1000 }),
    text('plusOneNames', 'Plus one names', { max: 500 }),
    text('phone', 'Phone', { max: 40 }),
    { name: 'email', label: 'Email', type: 'email' },
    text('song', 'Song request'),
    area('message', 'Note', { max: 2000 }),
  ],
}

const offLink: Field = { name: 'ownersOnly', label: 'Just for us: leave this out of the shared link', type: 'toggle' }

export const PLAN: Collection = {
  kind: 'planItem', singular: 'step', titleField: 'title', ordered: false,
  fields: [
    text('title', 'What happens', { required: true, max: 120 }),
    { name: 'start', label: 'Starts', type: 'datetime', required: true },
    { name: 'end', label: 'Ends', type: 'datetime' },
    text('place', 'Where'),
    text('who', 'Who takes care of it'),
    area('notes', 'Notes', { max: 2000 }),
    offLink,
  ],
}

export const CONTACTS: Collection = {
  kind: 'planContact', singular: 'contact', titleField: 'name', ordered: false,
  fields: [
    text('name', 'Name', { required: true, max: 120 }),
    text('role', 'What they do', { hint: 'For example: photographer' }),
    { name: 'phone', label: 'Phone', type: 'phone' },
    text('note', 'Short note'),
    offLink,
  ],
}

export const TASKS: Collection = {
  kind: 'task', singular: 'to-do', titleField: 'title', ordered: false,
  fields: [text('title', 'What needs to be done', { required: true }), { name: 'due', label: 'Do it by', type: 'date' }, text('who', 'Who does it', { max: 120 }), area('notes', 'Notes', { max: 2000 }), { name: 'done', label: 'Done', type: 'toggle' }],
}

export const BUDGET: Collection = {
  kind: 'budgetItem', singular: 'cost', titleField: 'name', ordered: false,
  fields: [
    text('name', 'What it’s for', { required: true, max: 120, hint: 'For example: flowers' }),
    { name: 'planned', label: 'What you plan to spend', type: 'money' },
    { name: 'cost', label: 'Real price', type: 'money', hint: 'Leave this empty until you know it. Until then, your plan is used.' },
    { name: 'paid', label: 'Paid so far', type: 'money' },
    { name: 'due', label: 'Next payment due', type: 'date' },
    area('notes', 'Notes', { max: 2000 }),
  ],
}

/** The private lists that aren't part of a website page. */
export const PRIVATE_LISTS = [GUESTS, RSVPS, PLAN, CONTACTS, TASKS, BUDGET]

export const findSection = (slug: string) => SECTIONS.find((s) => s.slug === slug)

/** Every field that may be saved on each kind of record. Anything else sent by the browser is refused. */
export function fieldsFor(kind: Kind): Field[] {
  if (kind === 'siteSettings') return [...SECTIONS.flatMap((s) => s.settings?.fields ?? []), ...PHOTO_SETTINGS]
  const list = PRIVATE_LISTS.find((c) => c.kind === kind)
  if (list) return list.fields
  return SECTIONS.find((s) => s.collection?.kind === kind)?.collection?.fields ?? []
}

/** Records only the couple may read. Their IDs must keep them out of Sanity's public API. */
export const isPrivateKind = (kind: Kind): kind is PrivateType => (PRIVATE_TYPES as readonly string[]).includes(kind)
