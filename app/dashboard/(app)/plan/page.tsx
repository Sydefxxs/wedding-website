import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { startPlan } from '@/app/dashboard/actions'
import { CollectionEditor } from '@/components/dashboard/CollectionEditor'
import { PlanShare, StartButton } from '@/components/dashboard/PlanTools'
import { PageTitle, Panel } from '@/components/dashboard/ui'
import { getContent } from '@/lib/content'
import { requireOwner } from '@/lib/dashboard/auth'
import { CONTACTS, PLAN } from '@/lib/dashboard/fields'
import { getPlanKey } from '@/lib/dashboard/plan-share'
import { getEntries } from '@/lib/dashboard/store'
import { dayLabel, isoToLocal, localToIso, timeLabel } from '@/lib/dashboard/time'

export const metadata: Metadata = { title: 'Day plan' }
export const instant = false

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const quiet = { text: 'Just for us', tone: 'quiet' } as const

export default async function PlanPage() {
  await requireOwner()
  const [steps, contacts, key, { settings }, h] = await Promise.all([getEntries(PLAN), getEntries(CONTACTS), getPlanKey(), getContent(), headers()])
  const origin = `${h.get('x-forwarded-proto')?.split(',')[0] ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host')}`
  const weddingDay = isoToLocal(settings.date).slice(0, 10)
  const when = (local: string) => {
    const iso = localToIso(local)
    return iso ? { day: local.slice(0, 10) === weddingDay ? '' : dayLabel(iso), time: timeLabel(iso) } : { day: '', time: '' }
  }

  return (
    <>
      <PageTitle title="Day plan" lead="Your wedding day, step by step, with the phone numbers everyone will need. Guests never see this." />
      <Panel title="Share it with family and helpers" className="mb-10">
        <PlanShare url={key ? `${origin}/plan/${key}` : null} />
      </Panel>

      <h2 className="mb-5 text-h3">The plan</h2>
      <CollectionEditor
        collection={PLAN}
        search="Search the plan"
        defaults={{ start: isoToLocal(settings.date) }}
        empty="Your plan is empty. Start with what’s already on your Schedule page, or add the first step yourself."
        items={steps.map(({ id, values: v }) => {
          const start = when(str(v.start)), end = v.end ? when(str(v.end)) : null
          return {
            id,
            values: v,
            title: `${start.time}${end ? ` to ${end.time}` : ''}  ${str(v.title)}`,
            subtitle: [start.day, str(v.place), str(v.who)].filter(Boolean).join(' · ') || undefined,
            detail: str(v.notes) || undefined,
            badge: v.ownersOnly ? quiet : undefined,
          }
        })}
      >
        {!steps.length && <StartButton label="Start from my schedule" run={startPlan} />}
      </CollectionEditor>

      <h2 className="mt-14 mb-5 text-h3">Phone numbers</h2>
      <CollectionEditor
        collection={CONTACTS}
        search="Search contacts"
        empty="No phone numbers yet. Add your photographer, DJ, venue and anyone else people may need to call."
        items={contacts.map(({ id, values: v }) => ({
          id,
          values: v,
          title: str(v.name),
          subtitle: [str(v.role), str(v.phone)].filter(Boolean).join(' · ') || undefined,
          detail: str(v.note) || undefined,
          badge: v.ownersOnly ? quiet : undefined,
        }))}
      />
    </>
  )
}
