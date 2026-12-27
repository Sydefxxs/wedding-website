import assert from 'node:assert/strict'
import { test } from 'node:test'
import { placeholderContent } from '../content/placeholder'
import { translate } from '../lib/i18n'
import { fillInvite, smsHref } from '../lib/invites'
import { toE164 } from '../lib/phone'

test('typed numbers become one international form, or nothing', () => {
  const cases: [string, 'US' | 'MX', string | null][] = [
    ['1-956-555-0123', 'US', '+19565550123'],
    ['\u202a+1 (956) 555\u20110123\u202c', 'US', '+19565550123'], // copied from phone contacts
    ['+1 956.555.0123', 'MX', '+19565550123'],
    ['868 823 4567', 'US', null], // Matamoros or Trinidad?
    ['868 123 4567', 'MX', '+528681234567'],
    ['+52 1 868 123 4567', 'US', '+528681234567'],
    ['011 52 868 123 4567', 'US', '+528681234567'],
    ['956-555-0123 ext 4', 'US', null],
    ['956 555 012', 'US', null],
  ]
  for (const [typed, country, expected] of cases) assert.equal(toE164(typed, country), expected, `${typed} (${country})`)
})

const v = { couple: 'A & B', date: 'May 1', deadline: 'April 1', link: 'https://example.com' }

test('invites greet people naturally and keep special characters in the link', () => {
  assert.equal(fillInvite('Hi {name}! {link}', { ...v, name: 'The Lopez Family' }), 'Hi Lopez Family! https://example.com')
  assert.equal(fillInvite('Hi {name}! {link}', { ...v, name: ' ' }), 'Hi! https://example.com')
  assert.equal(fillInvite('{name}: {date}', { ...v, name: '{link}' }), '{link}: May 1')
  assert.equal(fillInvite('¡Hola, {name}! {link}', { ...v, name: 'The Lopez Family' }, 'es'), '¡Hola, familia Lopez! https://example.com')
  assert.equal(fillInvite('¡Hola, {name}! {link}', { ...v, name: '' }, 'es'), '¡Hola! https://example.com')
  assert.equal(smsHref('+19565550123', 'A & B?\nHi'), 'sms:+19565550123?&body=A%20%26%20B%3F%0AHi')
})

test('the site password is always in the invite while it is on', () => {
  assert.equal(fillInvite('{link}', { ...v, name: '' }, 'en', 'rosa2027'), 'https://example.com\n\nPassword: rosa2027')
  assert.equal(fillInvite('{link}', { ...v, name: '' }, 'es', 'rosa2027'), 'https://example.com\n\nContraseña: rosa2027')
  // Even when it happens to appear in the web address
  assert.match(fillInvite('{link}', { ...v, name: '' }, 'en', 'example'), /Password: example$/)
})

test('the starter invite has a Spanish version', () => {
  const starter = placeholderContent.settings.inviteMessage
  const es = translate('es', starter)
  assert.notEqual(es, starter)
  assert.ok(es.includes('{link}'))
})
