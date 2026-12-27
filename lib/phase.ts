import { isoToLocal, localToIso } from './dashboard/time'
import type { HomeMode } from './types'

export type Phase = 'before' | 'day' | 'after'

export const HOME_MODES: { value: HomeMode; title: string }[] = [
  { value: 'auto', title: 'Automatic: changes by itself on the wedding date' },
  { value: 'before', title: 'Always the invitation' },
  { value: 'day', title: 'Always the wedding day page' },
  { value: 'after', title: 'Always the thank-you page' },
]

/** The wedding day runs from midnight in Brownsville until 6 AM the next morning, so the party isn't cut short. */
export function phaseAt(mode: HomeMode, weddingDate: string, now: number): Phase {
  if (mode !== 'auto') return mode
  const start = Date.parse(localToIso(`${isoToLocal(weddingDate).slice(0, 10)}T00:00`) ?? '')
  if (Number.isNaN(start) || now < start) return 'before'
  return now < start + 30 * 3600_000 ? 'day' : 'after'
}
