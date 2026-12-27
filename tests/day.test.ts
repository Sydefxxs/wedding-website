import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nowAndNext } from '../lib/now-next'
import { phaseAt } from '../lib/phase'

const DATE = '2027-04-24T18:00:00-05:00'
const at = (s: string) => Date.parse(s)

test('home page changes at midnight in Brownsville and again at 6 AM the next morning', () => {
  assert.equal(phaseAt('auto', DATE, at('2027-04-23T23:59:00-05:00')), 'before')
  assert.equal(phaseAt('auto', DATE, at('2027-04-24T00:00:00-05:00')), 'day')
  assert.equal(phaseAt('auto', DATE, at('2027-04-25T05:59:00-05:00')), 'day')
  assert.equal(phaseAt('auto', DATE, at('2027-04-25T06:00:00-05:00')), 'after')
  assert.equal(phaseAt('auto', 'not a date', 0), 'before')
  assert.equal(phaseAt('day', DATE, 0), 'day')
})

test('what’s on now and next', () => {
  const e = [
    { id: 'c', start: '2027-04-24T18:00:00-05:00', end: '2027-04-24T18:30:00-05:00' },
    { id: 'd', start: '2027-04-24T19:00:00-05:00' },
    { id: 'p', start: '2027-04-24T20:00:00-05:00', end: '2027-04-25T00:00:00-05:00' },
  ]
  assert.deepEqual(nowAndNext(e, null), {})
  assert.deepEqual(nowAndNext(e, at('2027-04-24T12:00:00-05:00')), { current: undefined, next: 'c' })
  assert.deepEqual(nowAndNext(e, at('2027-04-24T18:10:00-05:00')), { current: 'c', next: 'd' })
  assert.deepEqual(nowAndNext(e, at('2027-04-24T18:45:00-05:00')), { current: undefined, next: 'd' })
  assert.deepEqual(nowAndNext(e, at('2027-04-24T19:59:00-05:00')), { current: 'd', next: 'p' })
  assert.deepEqual(nowAndNext(e, at('2027-04-25T00:00:00-05:00')), { current: undefined, next: undefined })
})
