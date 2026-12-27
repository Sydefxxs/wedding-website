import { connection } from 'next/server'
import { Phone } from '@phosphor-icons/react/dist/ssr'
import { getContent } from '@/lib/content'
import { getSharedPlan, type PlanStep } from '@/lib/dashboard/plan-share'
import { dayLabel, timeLabel } from '@/lib/dashboard/time'
import { formatPhone } from '@/lib/phone'

// Always read fresh: a link that was turned off has to stop working right away
export const instant = false

/** The day plan for parents, padrinos and vendors. No password: the long key in the address is what lets them in. */
export default async function SharedPlan({ params }: { params: Promise<{ key: string }> }) {
  await connection()
  const { key } = await params
  const [plan, { settings }] = await Promise.all([getSharedPlan(key), getContent()])
  const couple = `${settings.partnerOne} & ${settings.partnerTwo}`
  if (!plan) {
    return (
      <>
        <h1 className="text-h2">This link isn’t working any more</h1>
        <p className="mt-4 text-ink-2">Please ask {settings.partnerOne} or {settings.partnerTwo} for a new one.</p>
      </>
    )
  }
  const days = new Map<string, PlanStep[]>()
  for (const s of plan.steps) days.set(dayLabel(s.start), [...(days.get(dayLabel(s.start)) ?? []), s])

  return (
    <>
      <header className="mb-10">
        <p className="text-ink-2">{couple}</p>
        <h1 className="text-h1">Plan for the day</h1>
        <p className="mt-3 text-ink-2">Please keep this link to yourself. It’s only for family and helpers.</p>
      </header>

      {!plan.steps.length && <p className="border-t border-line py-8 text-ink-2">The plan isn’t ready yet. Please check back later.</p>}
      {[...days].map(([day, steps]) => (
        <section key={day} className="mb-12">
          <h2 className="mb-3 text-h3 text-gold">{day}</h2>
          <ol className="divide-y divide-line border-y border-line">
            {steps.map((s) => (
              <li key={s._id} className="grid gap-x-6 gap-y-1 py-4 break-inside-avoid sm:grid-cols-[8rem_1fr] print:grid-cols-[8rem_1fr]">
                <p className="tabular-nums"><span className="font-medium">{timeLabel(s.start)}</span>{s.end && <span className="text-ink-2 sm:block print:block"> to {timeLabel(s.end)}</span>}</p>
                <div className="min-w-0 break-words">
                  <p className="font-medium">{s.title}</p>
                  {(s.place || s.who) && <p className="text-ink-2">{[s.place, s.who].filter(Boolean).join(' · ')}</p>}
                  {s.notes && <p className="mt-1 whitespace-pre-line">{s.notes}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}

      {plan.contacts.length > 0 && (
        <section>
          <h2 className="mb-3 text-h3 text-gold">Who to call</h2>
          <ul className="divide-y divide-line border-y border-line">
            {plan.contacts.map((c) => (
              <li key={c._id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 break-inside-avoid">
                <div className="min-w-0 break-words">
                  <p className="font-medium">{c.name}</p>
                  {(c.role || c.note) && <p className="text-ink-2">{[c.role, c.note].filter(Boolean).join(' · ')}</p>}
                </div>
                {c.phone && (
                  <a href={`tel:${c.phone}`} aria-label={`Call ${c.name}, ${formatPhone(c.phone)}`} className="inline-flex min-h-11 items-center gap-2 text-gold tabular-nums">
                    <Phone aria-hidden size={18} /> {formatPhone(c.phone)}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
