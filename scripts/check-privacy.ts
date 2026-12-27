/**
 * Proves that strangers can't read RSVPs or the guest list, and moves any old public records.
 *
 *   npm run check-privacy             # save a test RSVP + guest, try to read them signed out, delete them
 *   npm run check-privacy -- --move   # first move RSVPs/guests with public IDs to private ones
 *
 * Photo files themselves stay on Sanity's public image server: anyone with a photo's exact link can open it.
 *
 * Runs in GitHub Actions on a public repo, so it only ever prints counts — never names or contact details.
 */
import { createClient } from 'next-sanity'
import { PRIVATE_TYPES, privateId, toPrivateId, type PrivateType } from '../lib/private-ids'

const MOVE = process.argv.includes('--move')
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const token = process.env.SANITY_API_WRITE_TOKEN
if (!projectId || !token) {
  console.error('Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_WRITE_TOKEN — see docs/SETUP.md')
  process.exit(1)
}

const options = { projectId, dataset, apiVersion: '2026-10-01', useCdn: false, perspective: 'raw' as const }
const editor = createClient({ ...options, token })
const stranger = createClient(options)

type Doc = { _id: string; _type: PrivateType; guest?: { _ref: string }; [key: string]: unknown }

async function movePublicRecords() {
  const docs = await editor.fetch<Doc[]>(`*[_type in $types]`, { types: PRIVATE_TYPES })
  const moved = new Map(docs.map((d) => [d._id, toPrivateId(d._type, d._id)] as const).filter(([from, to]) => from !== to))
  const tx = editor.transaction()
  let relinked = 0
  for (const doc of docs) {
    const to = moved.get(doc._id)
    const ref = doc.guest && moved.get(doc.guest._ref)
    const guest = ref ? { ...doc.guest, _ref: ref } : doc.guest
    if (to) {
      const copy: Record<string, unknown> = { ...doc, _id: to, ...(guest ? { guest } : {}) }
      delete copy._rev
      delete copy._updatedAt
      tx.create(copy as Doc) // fails, changing nothing, if the private ID is already taken
      tx.delete(doc._id)
    } else if (ref) {
      tx.patch(doc._id, (p) => p.set({ guest }))
      relinked++
    }
  }
  if (moved.size) {
    // Sanity's own message can contain an ID, and so a family name
    await tx.commit().catch(() => {
      throw new Error('Moving the records failed and nothing was changed. A private ID may already be taken.')
    })
  }
  console.log(`Moved ${moved.size} records to private IDs${relinked ? `, relinked ${relinked}` : ''}.`)
}

/** To test the real form, RSVP on the live site under exactly this name before running the check. It is removed afterwards. */
const FORM_TEST = 'Privacy Check'

async function check() {
  const formTests = await editor.fetch<string[]>(`*[_type == "rsvp" && name == $n && household == $n]._id`, { n: FORM_TEST })
  const exposed = await stranger.fetch<number>(`count(*[_type in $types])`, { types: PRIVATE_TYPES })
  const guest = privateId('guest')
  const rsvp = privateId('rsvp')
  const tests = `*[_id in $ids]{ _id }`
  try {
    await editor
      .transaction()
      .create({ _id: guest, _type: 'guest', household: 'Privacy check', members: ['Privacy check'] })
      .create({
        _id: rsvp, _type: 'rsvp', name: 'Privacy check', household: 'Privacy check', attending: false,
        guest: { _type: 'reference', _ref: guest }, submittedAt: new Date().toISOString(),
      })
      .commit()
    const [saved, leaked] = await Promise.all([
      editor.fetch<unknown[]>(tests, { ids: [guest, rsvp] }),
      stranger.fetch<unknown[]>(tests, { ids: [guest, rsvp] }),
    ])
    console.log(`Test records saved: ${saved.length} of 2`)
    console.log(`Test records a stranger can read: ${leaked.length}`)
    console.log(`Test replies sent through the live form: ${formTests.length}, of which a stranger can read: ${formTests.length ? (await stranger.fetch<unknown[]>(tests, { ids: formTests })).length : 0}`)
    console.log(`Existing RSVPs, guests and guest photos a stranger can read: ${exposed}`)
    if (saved.length !== 2) throw new Error('The test records were not saved.')
    if (leaked.length) throw new Error('A stranger could read the test records.')
  } finally {
    const cleanup = editor.transaction().delete(rsvp).delete(guest)
    formTests.forEach((id) => cleanup.delete(id))
    await cleanup.commit()
  }
  if (exposed) throw new Error('Some records are still public. Run this again with "move" turned on.')
  console.log('✓ RSVPs, the guest list and guest photo records are private.')
}

async function main() {
  if (MOVE) await movePublicRecords()
  await check()
}

main().catch((err) => {
  // Errors from Sanity carry a response and may name a record, so only print our own messages
  console.error(`✗ ${err instanceof Error && !('response' in err) ? err.message : `Sanity refused the request (status ${err?.statusCode ?? 'unknown'}).`}`)
  process.exit(1)
})
