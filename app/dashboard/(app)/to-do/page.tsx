import type { Metadata } from 'next'
import { startTasks } from '@/app/dashboard/actions'
import { CollectionEditor } from '@/components/dashboard/CollectionEditor'
import { DownloadButton } from '@/components/dashboard/GuestTools'
import { StartButton } from '@/components/dashboard/PlanTools'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { toValues } from '@/lib/dashboard/convert'
import { BUDGET, TASKS, type Field } from '@/lib/dashboard/fields'
import { budgetTotals, dayText, money, owedOn, priceOf, today } from '@/lib/dashboard/planning'
import { getPlanning, urlFor } from '@/lib/dashboard/store'

export const metadata: Metadata = { title: 'To-do and budget' }
export const instant = false

export default async function TodoPage() {
  await requireOwner()
  const { tasks, costs } = await getPlanning()
  const now = today()
  const left = tasks.filter((t) => !t.done).length
  const total = budgetTotals(costs)
  const values = (fields: Field[], doc: object) => toValues(fields, doc as Record<string, unknown>, urlFor)
  const late = (due?: string) => Boolean(due && due < now)
  const due = (d: string) => (d === now ? 'today' : dayText(d, now))

  return (
    <>
      <PageTitle title="To-do and budget" lead="What’s left to do, what you’ve paid and what you still owe. Only the two of you can see this." />

      <h2 className="mb-5 text-h3">To-do list{tasks.length > 0 && <span className="ml-3 font-sans text-base text-ink-2">{left ? `${left} left` : 'All done'}</span>}</h2>
      <CollectionEditor
        collection={TASKS}
        search="Search to-dos"
        tick={{ field: 'done', label: 'Done' }}
        filters={[{ value: 'open', label: 'Still to do' }, { value: 'done', label: 'Done' }]}
        empty="Nothing here yet. Start with a list most couples need, dated for your wedding, or add your own."
        items={tasks.map((t) => ({
          id: t._id,
          values: values(TASKS.fields, t),
          title: t.title,
          subtitle: [t.due && !t.done && `${late(t.due) ? 'Was due' : 'By'} ${due(t.due)}`, t.who].filter(Boolean).join(' · ') || undefined,
          detail: t.notes,
          badge: t.done ? { text: 'Done', tone: 'good' } : late(t.due) ? { text: 'Late', tone: 'warn' } : undefined,
          group: t.done ? 'done' : 'open',
        }))}
      >
        {!tasks.length && <StartButton label="Start with a ready-made list" run={startTasks} />}
      </CollectionEditor>

      <div className="mt-16 mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-h3">Budget</h2>
        <DownloadButton name="budget" rows={[['What for', 'Planned', 'Real price', 'Paid', 'Still owed', 'Next payment due', 'Notes'], ...costs.map((c) => [c.name, c.planned, c.cost, c.paid ?? 0, owedOn(c), c.due, c.notes])]} />
      </div>
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-6 sm:grid-cols-3">
        {([[total.owed, 'still to pay'], [total.paid, 'paid so far'], [total.price, 'in total']] as const).map(([n, label], i) => (
          <div key={label} className={i === 0 ? 'flex flex-col-reverse max-sm:col-span-2' : 'flex flex-col-reverse'}>
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-display text-h2 tabular-nums">{money(n)}</dd>
          </div>
        ))}
      </dl>
      <CollectionEditor
        collection={BUDGET}
        search="Search costs"
        filters={[{ value: 'owed', label: 'Still to pay' }, { value: 'paid', label: 'Paid' }]}
        empty="No costs yet. Add each thing you’re paying for, and the totals add themselves up."
        items={costs.map((c) => {
          const owed = owedOn(c)
          const price = priceOf(c)
          const over = c.cost != null && c.planned != null ? c.cost - c.planned : 0
          return {
            id: c._id,
            values: values(BUDGET.fields, c),
            title: c.name,
            subtitle: [
              price ? `${money(price)}${c.cost == null ? ' planned' : ''}` : 'No price yet',
              c.paid ? `${money(c.paid)} paid` : '',
              over > 0 ? `${money(over)} over your plan` : '',
              owed && c.due ? `${late(c.due) ? 'payment was due' : 'next payment'} ${due(c.due)}` : '',
            ].filter(Boolean).join(' · '),
            detail: c.notes,
            badge: owed ? { text: `${money(owed)} to pay`, tone: late(c.due) ? 'warn' : 'quiet' } : price ? { text: 'Paid', tone: 'good' } : undefined,
            group: owed ? 'owed' : price ? 'paid' : undefined,
          }
        })}
      />
    </>
  )
}
