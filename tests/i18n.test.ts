import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { placeholderContent } from '../content/placeholder'
import { fieldsFor } from '../lib/dashboard/fields'
import { localHref, otherLangPath, translate } from '../lib/i18n'
import { localize, spanishRecords } from '../lib/i18n/content'
import { ES } from '../lib/i18n/es'

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : []
  })

test('every fixed text on the public site has a Spanish version', () => {
  const missing: string[] = []
  for (const f of [...files('app/(site)'), ...files('app/(es)'), ...files('app/(gate)'), ...files('components').filter((p) => !p.includes('dashboard')), 'lib/rsvp.ts', 'lib/rsvp-email.ts', 'app/dashboard/cards/page.tsx']) {
    const src = readFileSync(f, 'utf8')
    // t('…'), t(cond ? '…' : '…', { … }) and translate(lang, '…')
    for (const call of src.matchAll(/\b(?:t|translate|en|es)\(((?:[^()'"`{]|'[^'\n]*')*)/g)) {
      const text = call[1].replace(/(===|!==)\s*'[^']*'/g, '')
      for (const [, key] of text.matchAll(/'([^'\n]*)'/g)) if (key.length > 2 && !(key in ES)) missing.push(`${f}: ${key}`)
    }
  }
  assert.deepEqual(missing.filter((m) => !/: (Lopez|content|guest-photos)$/.test(m)), [])
})

test('translations keep their {blanks}', () => {
  const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
  for (const [en, es] of Object.entries(ES)) assert.equal(blanks(es), blanks(en), en)
})

test('links stay in the guest’s language', () => {
  assert.equal(localHref('es', '/'), '/es')
  assert.equal(localHref('es', '/schedule#dinner'), '/es/schedule#dinner')
  assert.equal(localHref('es', '/es/faq'), '/es/faq')
  for (const h of ['https://example.com', '//x.com', '#main', 'mailto:a@b.c']) assert.equal(localHref('es', h), h)
  assert.equal(otherLangPath('/es'), '/')
  assert.equal(otherLangPath('/es/faq'), '/faq')
  assert.equal(otherLangPath('/story'), '/es/story')
  assert.equal(otherLangPath('/essentials'), '/es/essentials')
})

test('Spanish content: dates and starter wording, without touching names, links or the English copy', () => {
  const before = JSON.stringify(placeholderContent)
  const c = localize('es', placeholderContent)
  assert.equal(c.settings.dateLabel, '24 de abril de 2027')
  assert.equal(c.settings.rsvpDeadlineLabel, '1 de marzo de 2027')
  assert.equal(c.events[0].name, 'Ceremonia')
  assert.match(c.events[0].dayLabel, /^Sábado, 24 de abril$/)
  assert.match(c.events[0].timeLabel, /^6:00 p\.\s?m\.$/)
  assert.equal(c.events[0].venue, 'Santa Fe Event Center')
  assert.equal(c.settings.nav[0].label, 'Historia')
  assert.equal(c.settings.nav[0].href, '/story')
  assert.equal(JSON.stringify(placeholderContent), before)
  assert.equal(translate('es', 'Not translated yet'), 'Not translated yet')
})

test('the couple’s own Spanish wins', () => {
  const d = {
    settings: { tagline: 'A', taglineEs: 'B', nav: [{ _type: 'navLink', label: 'X', labelEs: 'Y' }] },
    faqs: [{ question: 'Q', questionEs: 'P', answer: 'R' }],
    pages: [{ title: 'T', sections: [{ _type: 'richText', body: 'b', bodyEs: 'c' }] }],
  }
  spanishRecords(d)
  assert.equal(d.settings.tagline, 'B')
  assert.equal(d.settings.nav[0].label, 'Y')
  assert.deepEqual([d.faqs[0].question, d.faqs[0].answer], ['P', 'R'])
  assert.equal(d.pages[0].sections[0].body, 'c')
})

test('the dashboard has a Spanish box for each of those texts', () => {
  const names = fieldsFor('siteSettings').map((f) => f.name)
  for (const n of ['taglineEs', 'introBodyEs', 'rsvpYesMessageEs']) assert.ok(names.includes(n), n)
  assert.ok(!fieldsFor('faq').find((f) => f.name === 'questionEs')!.required)
})
