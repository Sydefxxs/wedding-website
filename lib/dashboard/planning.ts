import { isoToLocal } from './time'

/** To-dos and money. Dates here are plain days ("2027-04-24"), amounts are dollars. */

export type Task = { _id: string; title: string; due?: string; who?: string; notes?: string; done?: boolean }
export type Cost = { _id: string; name: string; planned?: number; cost?: number; paid?: number; due?: string; notes?: string }

/** Today's date in Brownsville. */
export const today = (now = Date.now()) => isoToLocal(new Date(now).toISOString()).slice(0, 10)

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/** "Feb 27", with the year when it isn't this year. */
export const dayText = (day: string, now: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', ...(day.slice(0, 4) !== now.slice(0, 4) ? { year: 'numeric' } : {}) }).format(new Date(`${day}T12:00:00Z`))

export const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n)

const cents = (n?: number | null) => Math.round((n ?? 0) * 100)

/** The real price once it's known, the plan until then. */
export const priceOf = (c: Cost) => c.cost ?? c.planned ?? 0
export const owedOn = (c: Cost) => Math.max(0, cents(priceOf(c)) - cents(c.paid)) / 100

export function budgetTotals(costs: Cost[]) {
  const sum = (of: (c: Cost) => number | undefined | null) => costs.reduce((n, c) => n + cents(of(c)), 0) / 100
  return { price: sum(priceOf), paid: sum((c) => c.paid), owed: sum(owedOn) }
}

/** Not done first, soonest first, no date after the dated ones. */
export const byDue = (a: Task, b: Task) => Number(a.done ?? false) - Number(b.done ?? false) || (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.title.localeCompare(b.title)

export type Upcoming = { id: string; title: string; due: string; owed?: number }

/** Everything with a date that still needs doing or paying, soonest first. */
export const upcoming = (tasks: Task[], costs: Cost[]): Upcoming[] =>
  [
    ...tasks.flatMap((t) => (t.due && !t.done ? [{ id: t._id, title: t.title, due: t.due }] : [])),
    ...costs.flatMap((c) => (c.due && owedOn(c) > 0 ? [{ id: c._id, title: c.name, due: c.due, owed: owedOn(c) }] : [])),
  ].sort((a, b) => a.due.localeCompare(b.due))

// Days before the wedding (negative = after it)
const STARTERS: [number, string, string?][] = [
  [84, 'Order your wedding rings'],
  [70, 'Send the invitations'],
  [56, 'Choose the food and drinks'],
  [49, 'Pick the songs for the ceremony and first dance'],
  [35, 'Call the families who haven’t replied'],
  [30, 'Get your marriage license', 'Ask the county clerk what to bring, how long you have to wait and how long it stays valid.'],
  [28, 'Last fitting for the dress and suit'],
  [21, 'Give the final head count to the venue'],
  [18, 'Decide who sits where'],
  [14, 'Share the day plan with family and helpers'],
  [10, 'Confirm times with everyone you hired'],
  [7, 'Get the last payments and tips ready'],
  [2, 'Pack the rings, the license and everything for the day'],
  [-28, 'Send thank-you cards'],
]

/** A first list to edit, dated back from the wedding. Dates that have passed become today. */
export function starterTasks(weddingIso: string, now: string) {
  const wedding = isoToLocal(weddingIso).slice(0, 10)
  return STARTERS.map(([before, title, notes]) => {
    const due = addDays(wedding, -before)
    return { title, due: due < now ? now : due, ...(notes ? { notes } : {}) }
  })
}
