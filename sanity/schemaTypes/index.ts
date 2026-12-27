import { ctaSection, imageTextSection, navLink, photo, richTextSection } from './objects'
import type { SchemaTypeDefinition } from 'sanity'
import { SPANISH_FIELDS, esName } from '@/lib/i18n/fields'
import { budgetItem, event, faq, galleryImage, albumPhoto, guest, guestPhoto, invite, outfit, page, person, planContact, planItem, privateSettings, quizQuestion, registryLink, rsvp, siteSettings, storyMoment, task } from './documents'

type FieldLike = { name: string; title?: string; type: string; rows?: number; group?: string }

/** Puts a Spanish field right after each English one listed in lib/i18n/fields.ts. */
function withSpanish<T>(schema: T): T {
  const s = schema as unknown as { name: string; fields?: FieldLike[] }
  const names = SPANISH_FIELDS[s.name]
  if (!names || !s.fields) return schema
  const fields = s.fields.flatMap((f) =>
    names.includes(f.name)
      ? [f, { name: esName(f.name), title: `${f.title ?? f.name} (Spanish)`, type: f.type, rows: f.rows, group: f.group, description: 'Optional. If it’s empty, Spanish readers see the English text.' }]
      : [f],
  )
  return { ...schema, fields } as T
}

export const schemaTypes = ([
  photo, navLink, richTextSection, imageTextSection, ctaSection,
  siteSettings, event, storyMoment, person, faq, registryLink, galleryImage, albumPhoto, guestPhoto, page, outfit, quizQuestion,
  guest, rsvp, invite, planItem, planContact, task, budgetItem, privateSettings,
] as SchemaTypeDefinition[]).map(withSpanish)
