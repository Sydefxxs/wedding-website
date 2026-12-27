import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { test } from 'node:test'
import { capsuleOpensAt, parseRange, partCount, partSize, PART_BYTES } from '../lib/keepsakes/rules'
import { newKey, seal, unseal } from '../lib/keepsakes/seal'
import { fileName } from '../lib/keepsakes/zip'

test('sealed pieces open only with their own key, place and content', () => {
  const key = newKey()
  const bytes = randomBytes(5000)
  const stored = seal(bytes, key, 'keepsake.a', 0)
  assert.deepEqual(unseal(stored, key, 'keepsake.a', 0), bytes)
  assert.ok(!stored.includes(bytes.subarray(0, 64)))
  assert.throws(() => unseal(stored, newKey(), 'keepsake.a', 0))
  assert.throws(() => unseal(stored, key, 'keepsake.b', 0))
  assert.throws(() => unseal(stored, key, 'keepsake.a', 1))
  stored[100] ^= 1
  assert.throws(() => unseal(stored, key, 'keepsake.a', 0))
})

test('pieces add up to the whole file and stay under the host’s 4.5 MB limit', () => {
  for (const size of [1, PART_BYTES - 1, PART_BYTES, PART_BYTES + 1, 60 * 1024 * 1024]) {
    const sizes = Array.from({ length: partCount(size) }, (_, n) => partSize(size, n))
    assert.equal(sizes.reduce((a, b) => a + b, 0), size)
    assert.ok(sizes.every((s) => s > 0 && s <= 4 * 1024 * 1024))
  }
})

test('the capsule opens at the start of the first anniversary', () => {
  assert.equal(capsuleOpensAt('2027-04-24T18:00:00-05:00'), '2028-04-24T00:00:00-05:00')
  assert.equal(new Date(capsuleOpensAt('2027-04-24T18:00:00-05:00')).toISOString(), '2028-04-24T05:00:00.000Z')
})

test('byte ranges: what phones ask for when they play a file', () => {
  assert.equal(parseRange(null, 100), null)
  assert.deepEqual(parseRange('bytes=0-1', 100), { start: 0, end: 1 })
  assert.deepEqual(parseRange('bytes=50-', 100), { start: 50, end: 99 })
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 })
  assert.deepEqual(parseRange('bytes=90-500', 100), { start: 90, end: 99 })
  assert.equal(parseRange('bytes=100-', 100), 'bad')
  assert.equal(parseRange('bytes=5-2', 100), 'bad')
  assert.equal(parseRange('bytes=0-1,5-6', 100), null)
})

test('file names in the download are plain and in order', () => {
  assert.equal(fileName(7, 'Ana López', 'jpg'), '007-ana-lopez.jpg')
  assert.equal(fileName(1, '../../etc', 'jpg'), '001-etc.jpg')
  assert.equal(fileName(2, undefined, 'mp4'), '002.mp4')
})
