import assert from 'node:assert/strict'
import test from 'node:test'
import { plainName, rsvpEmail } from '../lib/rsvp-email'
import { normalizePassword, passValue, safeNext } from '../lib/site-password'
import { placeholderContent } from '../content/placeholder'

const reply = { name: 'Maria Lopez', family: 'The Lopez Family', attending: true, adults: 2, children: 1, plusOnes: 0, email: 'maria@example.com', lang: 'en' as const }

test('capitals, accents and spaces in the site password don’t matter', () => {
  assert.equal(normalizePassword(' Rubí Y Arath '), 'rubiyarath')
  assert.equal(passValue('Rubí', 'k'), passValue('rubi ', 'k'))
  assert.notEqual(passValue('rubi', 'k'), passValue('ruby', 'k'))
  assert.notEqual(passValue('rubi', 'k'), passValue('rubi', 'other'))
})

test('the password page only sends people to this site', () => {
  for (const ok of ['/', '/es/schedule', '/schedule?day=1']) assert.equal(safeNext(ok), ok)
  for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/enter?next=/', '/a\nb', undefined, ['/x']]) assert.equal(safeNext(bad), '/')
})

test('the confirmation email has the reply, the events and a calendar file', () => {
  const mail = rsvpEmail(reply, placeholderContent.settings, placeholderContent.events)
  assert.match(mail.html, /Adults: 2/)
  assert.doesNotMatch(mail.html, /\[[^\]]+\]/)
  assert.match(mail.calendar, /BEGIN:VEVENT/)
  assert.match(rsvpEmail({ ...reply, lang: 'es' }, placeholderContent.settings, placeholderContent.events).html, /\/es\/rsvp/)
  assert.equal(rsvpEmail({ ...reply, attending: false }, placeholderContent.settings, placeholderContent.events).calendar, '')
})

test('a stranger can’t put links or code in the email', () => {
  assert.equal(plainName('Win at evil.com now'), '')
  assert.equal(plainName('María José Lopez-Garza Jr.'), 'María José Lopez-Garza Jr.')
  const mail = rsvpEmail({ ...reply, name: '<b>x</b> y', family: 'https://evil.com' }, placeholderContent.settings, placeholderContent.events)
  assert.doesNotMatch(mail.html, /evil|<b>x/)
})
