import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COLOR_FIELDS, contrast } from '../lib/colors'
import { COLOR_SETS } from '../lib/dashboard/color-sets'
import { derived, emptyValue, toStored, toValues, assetUrl } from '../lib/dashboard/convert'
import { BUDGET, PRIVATE_LISTS, SECRET_SETTINGS, SECTIONS, TASKS, fieldsFor, isPrivateKind } from '../lib/dashboard/fields'
import { addDays, budgetTotals, byDue, dayText, money, owedOn, starterTasks, today, upcoming } from '../lib/dashboard/planning'
import { parseGuestRows, summarize, toCsv } from '../lib/dashboard/rsvp-summary'
import { createSession, SESSION_SECONDS, verifySession } from '../lib/dashboard/session'
import { dayLabel, isoToLocal, localToIso, longDate, timeLabel } from '../lib/dashboard/time'
import { formatPhone, toE164 } from '../lib/phone'

const url = (id: string) => assetUrl(id, 'p', 'd')
const ASSET = 'image-abc123-1600x1067-jpg'

test('sessions: only an untouched, unexpired one signed with the same key works', () => {
  const now = 1_800_000_000_000
  const t = createSession('key', now)
  assert.equal(verifySession('key', t, now), true)
  assert.equal(verifySession('other', t, now), false)
  assert.equal(verifySession('key', t, now + SESSION_SECONDS * 1000 + 1), false)
  assert.equal(verifySession('key', `${Number(t.split('.')[0]) + 1}.${t.split('.')[1]}`, now), false)
  for (const bad of [undefined, '', '.', 'a.b', `${t}.x`, t.split('.')[0]]) assert.equal(verifySession('key', bad, now), false)
})

test('dates: typed times are Brownsville time, in summer and winter', () => {
  assert.equal(localToIso('2027-04-24T18:00'), '2027-04-24T18:00:00-05:00')
  assert.equal(localToIso('2027-03-01T23:59'), '2027-03-01T23:59:00-06:00')
  assert.equal(localToIso('2027-02-30T10:00'), null)
  assert.equal(localToIso('nope'), null)
  assert.equal(isoToLocal('2027-04-25T00:00:00Z'), '2027-04-24T19:00')
  assert.equal(isoToLocal('2027-04-25T05:00:00Z'), '2027-04-25T00:00')
  const iso = localToIso('2027-04-24T18:00')!
  assert.deepEqual([longDate(iso), dayLabel(iso), timeLabel(iso)], ['April 24, 2027', 'Saturday, April 24', '6:00 PM'])
})

test('phones: US and Mexico, and 868 is never guessed', () => {
  for (const s of ['9565550123', '(956) 555-0123', '+1 956 555 0123', '1-956-555-0123']) assert.equal(toE164(s), '+19565550123')
  assert.equal(toE164('868 812 3456', 'MX'), '+528688123456')
  assert.equal(toE164('+52 1 868 812 3456'), '+528688123456')
  for (const s of ['868 812 3456', '555-0123', '956 055 0123', 'call me', '', '9565550123 x2']) assert.equal(toE164(s), null)
  for (const e of ['+19565550123', '+528688123456']) assert.equal(toE164(formatPhone(e)), e)
})

test('saving keeps only known fields and explains mistakes', () => {
  const f = fieldsFor('registryLink')
  const bad = toStored(f, { name: ' ', url: 'javascript:alert(1)', _type: 'x', secret: 1 }, true)
  assert.deepEqual(Object.keys(bad.errors).sort(), ['name', 'url'])
  assert.deepEqual(bad.set, {})
  assert.deepEqual(toStored(f, { note: '' }, false), { set: {}, unset: ['note'], errors: {} })
  assert.ok(toStored(fieldsFor('siteSettings'), { nav: [{ _type: 'navLink', _key: 'a', label: 'X', href: '//evil.com' }] }, false).errors.nav)
  assert.ok(toStored(fieldsFor('siteSettings'), { nav: [] }, false).errors.nav)
  assert.ok(toStored(fieldsFor('person'), { image: { assetId: 'x', alt: 'a' } }, false).errors.image)
  assert.ok(toStored(fieldsFor('person'), { image: { assetId: ASSET, alt: '' } }, false).errors.image)
})

test('stored → form → stored gives the same record back', () => {
  const photo = { _type: 'photo', asset: { _type: 'reference', _ref: ASSET }, alt: 'Us', placeholder: true, hotspot: { _type: 'sanity.imageHotspot', x: 0.4, y: 0.2, width: 0.5, height: 0.5 }, crop: { _type: 'sanity.imageCrop', top: 0, bottom: 0, left: 0, right: 0 } }
  const page = { title: 'T', slug: { _type: 'slug', current: 'things-to-do' }, sections: [{ _key: 'a', _type: 'richText', body: 'B' }, { _key: 'b', _type: 'imageText', heading: 'H', image: photo, reverse: true }] }
  const f = fieldsFor('page')
  assert.deepEqual(toStored(f, toValues(f, page, url), true).set, page)
  const event = { name: 'Dinner', start: '2027-04-24T19:00:00-05:00', venue: 'V', address: 'A', description: 'D', image: photo }
  assert.deepEqual(toStored(fieldsFor('event'), toValues(fieldsFor('event'), event, url), true).set, event)
})

test('labels follow the date; guests get searchable names', () => {
  assert.deepEqual(derived('event', { start: '2027-04-24T19:30:00-05:00' }), { dayLabel: 'Saturday, April 24', timeLabel: '7:30 PM' })
  assert.deepEqual(derived('guest', { members: ['José  Peña'] }), { searchNames: ['jose pena'] })
  assert.deepEqual(derived('event', { name: 'x' }), {})
})

test('every field on every kind can start empty', () => {
  for (const s of SECTIONS) for (const f of [...(s.settings?.fields ?? []), ...(s.collection?.fields ?? [])]) assert.notEqual(emptyValue(f), undefined)
})

test('totals: a newer reply replaces the older one, and guests are matched', () => {
  const s = summarize(
    [
      { _id: '3', name: 'Ana Lopez', household: 'The Lopez Family', attending: true, adults: 2, children: 1, plusOnes: 0 },
      { _id: '2', name: 'Jo Lee', household: 'Lee', attending: false },
      { _id: '1', name: 'ana lopez', household: 'The Lopez family', attending: true, adults: 5 },
    ],
    [{ _id: 'g1', household: 'The Lopez Family' }, { _id: 'g2', household: 'Someone', members: ['Jo Lee'] }, { _id: 'g3', household: 'Quiet' }],
  )
  assert.deepEqual([s.people, s.adults, s.children, s.families, s.declined], [3, 2, 1, 1, 1])
  assert.deepEqual(s.status, { g1: 'yes', g2: 'no', g3: 'waiting' })
})

test('the newest answer decides a family’s status', () => {
  const s = summarize([{ _id: '2', name: 'Luis', household: 'L', attending: false, guest: { _ref: 'g' } }, { _id: '1', name: 'Ana', household: 'L', attending: true, adults: 1, guest: { _ref: 'g' } }], [{ _id: 'g', household: 'Lopez' }])
  assert.equal(s.status.g, 'no')
})

test('spreadsheets: formulas are defused, phones are kept, pasted rows are read', () => {
  assert.equal(toCsv([['=HYPERLINK("x")', '+1 956 555 0123', '-1+1']]), '\ufeff"\'=HYPERLINK(""x"")","+1 956 555 0123","\'-1+1"')
  assert.deepEqual(parseGuestRows('Family,Names,Phone\n"Lopez, Sr.",Ana; Luis,956 555 0123\r\n\nSolo'), [
    { household: 'Lopez, Sr.', members: ['Ana', 'Luis'], phone: '956 555 0123' },
    { household: 'Solo', members: ['Solo'], phone: '' },
  ])
  assert.deepEqual(parseGuestRows('A\tB; C\t1')[0], { household: 'A', members: ['B', 'C'], phone: '1' })
})

test('ready-made color sets are readable', () => {
  const pairs = [['text', 'background'], ['text', 'sections'], ['text', 'darkest'], ['softText', 'background'], ['softText', 'sections'], ['gold', 'background'], ['goldLight', 'background'], ['goldLight', 'darkest'], ['buttonText', 'gold'], ['rose', 'sections']]
  for (const s of COLOR_SETS.slice(1)) {
    const c = { ...Object.fromEntries(COLOR_FIELDS.map((f) => [f.key, f.default as string])), ...s.colors } as Record<string, string>
    for (const [a, b] of pairs) assert.ok(contrast(c[a], c[b]) >= 4.5, `${s.name}: ${a} on ${b}`)
  }
})

test('money and days: what people type is understood, anything unclear is refused', () => {
  const cost = (v: unknown) => toStored(BUDGET.fields, { cost: v }, false)
  for (const [typed, n] of [['1200', 1200], ['$1,200.50', 1200.5], [' $ 95 ', 95], [0, 0], ['12,345,', null], ['1,20', null], ['1.200', null], ['-5', null], ['9999999', null], ['abc', null]] as const) {
    if (n === null) assert.ok(cost(typed).errors.cost, String(typed))
    else assert.equal(cost(typed).set.cost, n)
  }
  assert.deepEqual(cost('').unset, ['cost'])
  assert.equal(toStored(TASKS.fields, { due: '2027-02-28' }, false).set.due, '2027-02-28')
  for (const bad of ['2027-02-30', 'soon', '2027-2-1']) assert.ok(toStored(TASKS.fields, { due: bad }, false).errors.due)
})

test('budget: the plan counts until the real price is known, and cents add up', () => {
  const costs = [{ _id: 'a', name: 'A', planned: 100, cost: 120.1, paid: 20.2 }, { _id: 'b', name: 'B', planned: 50.2 }, { _id: 'c', name: 'C', cost: 10, paid: 15 }, { _id: 'd', name: 'D' }]
  assert.deepEqual(budgetTotals(costs), { price: 180.3, paid: 35.2, owed: 150.1 })
  assert.equal(owedOn(costs[2]), 0)
  assert.deepEqual([money(1200), money(1200.5)], ['$1,200', '$1,200.50'])
})

test('to-dos: Brownsville’s today, sorted by date, and only unfinished things are coming up', () => {
  assert.equal(today(Date.parse('2027-04-25T03:00:00Z')), '2027-04-24')
  assert.equal(addDays('2027-03-01', -1), '2027-02-28')
  assert.deepEqual([dayText('2027-02-27', '2026-12-27'), dayText('2027-02-27', '2027-01-01')], ['Feb 27, 2027', 'Feb 27'])
  const t = (o: object) => ({ _id: '', title: 'x', ...o })
  const tasks = [t({ _id: 'none' }), t({ _id: 'done', due: '2026-01-01', done: true }), t({ _id: 'b', due: '2027-02-01' }), t({ _id: 'a', due: '2027-01-01' })]
  assert.deepEqual([...tasks].sort(byDue).map((x) => x._id), ['a', 'b', 'none', 'done'])
  assert.deepEqual(upcoming(tasks, [{ _id: 'pay', name: 'DJ', cost: 10, due: '2027-01-15' }, { _id: 'paid', name: 'P', cost: 10, paid: 10, due: '2027-01-02' }]).map((x) => x.id), ['a', 'pay', 'b'])
  const s = starterTasks('2027-04-24T18:00:00-05:00', '2027-03-01')
  assert.ok(s.every((x) => x.due >= '2027-03-01'))
  assert.equal(s.find((x) => x.title.startsWith('Give the final'))?.due, '2027-04-03')
})

test('everything personal gets a hidden ID', () => {
  for (const c of PRIVATE_LISTS) assert.ok(isPrivateKind(c.kind), c.kind)
  for (const s of SECTIONS) if (s.collection) assert.equal(isPrivateKind(s.collection.kind), false)
  assert.ok(SECRET_SETTINGS.includes('guestUploadCode')) // siteSettings is public: the code must be saved elsewhere
})
