import 'server-only'
import { fileName, type ZipFile } from '@/lib/keepsakes/zip'
import { getContent } from '@/lib/content'
import { writeClient } from '@/sanity/lib/write-client'
import { requireOwner } from './auth'
import { getCapsule, getOwnerKeepsakes, type OwnerKeepsake } from './keepsakes'
import { headCount, toCsv } from './rsvp-summary'
import { getGuestsAndRsvps } from './store'
import { longDate, shortStamp } from './time'

export type Everything = { files: ZipFile[]; counts: { label: string; n: number }[] }

type Pic = { url: string; size?: number; name?: string; caption?: string }
const PIC = `{ "url": image.asset->url, "size": image.asset->size, name, caption }`

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** A page that opens in any browser, now or in fifty years, with nothing to install. */
function page(title: string, notes: { name: string; message?: string; createdAt: string }[]) {
  const items = notes.map((n) => `<article><p>${esc(n.message)}</p><footer>${esc(n.name)}, ${esc(longDate(n.createdAt))}</footer></article>`).join('\n')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title>
<style>body{font:20px/1.6 Georgia,serif;max-width:38em;margin:3em auto;padding:0 1em}h1{font-weight:normal}article{border-top:1px solid #bbb;padding:1.5em 0}p{white-space:pre-line;margin:0 0 .6em;overflow-wrap:anywhere}footer{color:#555}</style>
<h1>${esc(title)}</h1>
${items}
</html>`
}

/** Everything guests gave the couple, as a list of files to put in one zip. */
export async function gatherEverything(): Promise<Everything> {
  await requireOwner()
  const [{ settings }, keepsakes, { guests, rsvps }, pics] = await Promise.all([
    getContent(),
    getOwnerKeepsakes(),
    getGuestsAndRsvps(),
    writeClient.fetch<Record<'guest' | 'album' | 'gallery', Pic[]>>(`{
      "guest": *[_type == "guestPhoto" && defined(image.asset)] | order(uploadedAt asc)${PIC},
      "album": *[_type == "albumPhoto" && defined(image.asset)] | order(order asc)${PIC},
      "gallery": *[_type == "galleryImage" && defined(image.asset)] | order(order asc)${PIC}
    }`),
  ])
  const capsule = await getCapsule()
  // Read here even while it's sealed, because a backup without them would lose them. The file name says not to look.
  const sealed = await writeClient.fetch<{ name: string; message: string; createdAt: string }[]>(`*[_type == "keepsake" && kind == "capsule"] | order(createdAt asc){ name, message, createdAt }`)
  const couple = `${settings.partnerOne} & ${settings.partnerTwo}`
  const oldest = [...keepsakes].reverse()
  const of = (k: OwnerKeepsake['kind']) => oldest.filter((x) => x.kind === k)

  const photos = (folder: string, list: Pic[]): ZipFile[] =>
    list.filter((p) => p.url).map((p, i) => ({ name: `${folder}/${fileName(i + 1, p.name || p.caption, p.url.split('.').pop() ?? 'jpg')}`, url: p.url, size: p.size }))
  const media = (folder: string, list: OwnerKeepsake[]): ZipFile[] =>
    list.map((k, i) => ({ name: `${folder}/${fileName(i + 1, k.name, k.type === 'audio/mpeg' ? 'mp3' : k.type === 'audio/mp4' ? 'm4a' : (k.type?.split('/')[1] ?? 'mp4'))}`, url: `/dashboard/media/${k.id}`, size: k.size }))

  const files: ZipFile[] = [
    ...photos('guest-photos', pics.guest),
    ...photos('wedding-album', pics.album),
    ...photos('our-gallery', pics.gallery),
    ...media('videos', of('video')),
    ...media('voice-messages', of('voice')),
  ]
  const captions = [...pics.guest.map((p, i) => ['Photo', fileName(i + 1, p.name || p.caption, p.url?.split('.').pop() ?? 'jpg'), p.name, p.caption]), ...of('video').map((k, i) => ['Video', fileName(i + 1, k.name, 'mp4'), k.name, k.message])]
  if (captions.length) files.push({ name: 'captions.csv', text: toCsv([['Kind', 'File', 'From', 'Caption'], ...captions]) })
  if (of('note').length) files.push({ name: 'guest-book.html', text: page(`Guest book for ${couple}`, of('note')) })
  if (sealed.length) files.push({ name: capsule.open ? 'time-capsule.html' : `time-capsule-do-not-open-until-${capsule.opensAt.slice(0, 10)}.html`, text: page(`Time capsule for ${couple}`, sealed) })
  if (rsvps.length) {
    files.push({
      name: 'rsvps.csv',
      text: toCsv([
        ['Family', 'Replied by', 'Coming', 'Adults', 'Children', 'Plus ones', 'Total', 'Everyone coming', 'Plus one names', 'Phone', 'Email', 'Song', 'Note', 'Replied on'],
        ...rsvps.map((r) => [r.household, r.name, r.attending ? 'Yes' : 'No', r.adults ?? 0, r.children ?? 0, r.plusOnes ?? 0, headCount(r), r.guestNames, r.plusOneNames, r.phone, r.email, r.song, r.message, r.submittedAt ? shortStamp(r.submittedAt) : '']),
      ]),
    })
  }
  if (guests.length) files.push({ name: 'guest-list.csv', text: toCsv([['Family', 'People', 'Phone'], ...guests.map((g) => [g.household, g.members?.join(', '), g.phone])]) })

  return {
    files,
    counts: [
      { label: 'guest photos', n: pics.guest.length },
      { label: 'album photos', n: pics.album.length },
      { label: 'gallery photos', n: pics.gallery.length },
      { label: 'videos', n: of('video').length },
      { label: 'voice messages', n: of('voice').length },
      { label: 'guest book messages', n: of('note').length },
      { label: 'sealed notes', n: sealed.length },
      { label: 'RSVPs', n: rsvps.length },
    ],
  }
}
