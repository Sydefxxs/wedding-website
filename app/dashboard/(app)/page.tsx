import Link from 'next/link'
import { CaretRight } from '@phosphor-icons/react/dist/ssr'
import { PageTitle, Panel } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { headCount, summarize } from '@/lib/dashboard/rsvp-summary'
import { dayText, money, today, upcoming } from '@/lib/dashboard/planning'
import { getGuestsAndRsvps, getOwnerGuestPhotos, getPlanning, getTodos } from '@/lib/dashboard/store'
import { longDate, shortStamp } from '@/lib/dashboard/time'
import { getContent } from '@/lib/content'

export const instant = false

const DAY = 86_400_000

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const headline = (s: { adults: number; children: number; plusOnes: number }) =>
  [count(s.adults, 'adult', 'adults'), count(s.children, 'child', 'children'), count(s.plusOnes, 'plus one', 'plus ones')].join(', ')

export default async function Overview() {
  await requireOwner()
  const [{ guests, rsvps }, photos, todos, { settings }, planning] = await Promise.all([getGuestsAndRsvps(), getOwnerGuestPhotos(), getTodos(), getContent(), getPlanning()])
  const s = summarize(rsvps, guests)
  const waitingPhotos = photos.filter((p) => p.state === 'waiting').length
  const now = new Date().getTime()
  const days = Math.max(0, Math.ceil((Date.parse(settings.date) - now) / DAY))
  const rsvpDays = Math.ceil((Date.parse(settings.rsvpDeadline) - now) / DAY)

  const day = today(now)
  const next = upcoming(planning.tasks, planning.costs).slice(0, 5)

  const stats = [
    { href: '/dashboard/rsvps', value: s.people, label: s.people === 1 ? 'person coming' : 'people coming', note: headline(s) },
    { href: '/dashboard/guests', value: s.waiting.length, label: s.waiting.length === 1 ? 'family hasn’t replied' : 'families haven’t replied', note: guests.length ? `out of ${guests.length} on your list` : 'Your guest list is empty' },
    { href: '/dashboard/photos', value: waitingPhotos || photos.length, label: waitingPhotos ? 'photos to approve' : photos.length === 1 ? 'guest photo' : 'guest photos', note: waitingPhotos ? 'Guests can’t see these yet' : 'Shared by your guests' },
  ]

  return (
    <>
      <PageTitle title={`${days} ${days === 1 ? 'day' : 'days'} to go`} lead={`${longDate(settings.date)}. ${rsvpDays > 0 ? `RSVPs close in ${rsvpDays} ${rsvpDays === 1 ? 'day' : 'days'}, on ${settings.rsvpDeadlineLabel}.` : `RSVPs closed on ${settings.rsvpDeadlineLabel}.`}`} />

      <ul className="mb-8 divide-y divide-line border-y border-line md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className="flex h-full items-baseline gap-4 py-5 transition-colors hover:text-gold md:block md:px-6">
              <span className="min-w-14 font-display text-h1 tabular-nums">{x.value}</span>
              <span className="md:mt-2 md:block"><span className="block">{x.label}</span><span className="block text-[0.95rem] text-ink-2">{x.note}</span></span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {next.length > 0 && (
          <Panel title="Coming up" className="lg:col-span-2">
            <ul className="divide-y divide-line">
              {next.map((x) => (
                <li key={x.id} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="min-w-0 break-words"><span className="font-medium">{x.title}</span>{x.owed && <span className="block text-[0.95rem] text-ink-2">{money(x.owed)} left to pay</span>}</span>
                  <span className={x.due < day ? 'shrink-0 text-warning' : 'shrink-0 text-ink-2'}>{x.due === day ? 'Today' : `${x.due < day ? 'Late, ' : ''}${dayText(x.due, day)}`}</span>
                </li>
              ))}
            </ul>
            <Link href="/dashboard/to-do" className="mt-3 inline-flex min-h-11 items-center gap-2 text-gold">Open your to-do list and budget <CaretRight aria-hidden size={18} weight="light" /></Link>
          </Panel>
        )}
        <Panel title="Before you share the link">
          {todos.length ? (
            <ul className="divide-y divide-line">
              {todos.map((t) => (
                <li key={t.section}>
                  <Link href={`/dashboard/website/${t.section}`} className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-gold">
                    <span><span className="block font-medium">{t.title}</span><span className="text-[0.95rem] text-ink-2">{t.notes.join(', ')}</span></span>
                    <CaretRight aria-hidden size={18} weight="light" className="shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-2">Everything is filled in. No stand-in text or photos are left.</p>
          )}
        </Panel>
        <Panel title="Latest replies">
          {s.latest.length ? (
            <ul className="divide-y divide-line">
              {s.latest.slice(0, 6).map((r) => (
                <li key={r._id} className="flex items-baseline justify-between gap-4 py-3">
                  <span><span className="block font-medium">{r.household}</span><span className="text-[0.95rem] text-ink-2">{r.submittedAt && shortStamp(r.submittedAt)}</span></span>
                  <span className={r.attending ? 'text-success' : 'text-ink-2'}>{r.attending ? `${headCount(r)} coming` : 'Can’t come'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-2">No replies yet. They show up here as soon as guests RSVP.</p>
          )}
        </Panel>
      </div>
    </>
  )
}
