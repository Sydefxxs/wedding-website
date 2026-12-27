/** The wedding is in Brownsville, TX, so every date typed in the dashboard means Central time. */
export const TIME_ZONE = 'America/Chicago'

function parts(ms: number) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  return Object.fromEntries(f.formatToParts(ms).map((p) => [p.type, p.value]))
}

/** Minutes Central time is ahead of UTC at that moment (-300 or -360). */
function offsetAt(ms: number) {
  const p = parts(ms)
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60_000)
}

/** "2027-04-24T18:00" (typed) → "2027-04-24T18:00:00-05:00" (stored). Null when it isn't a real date. */
export function localToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local)
  if (!m) return null
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  if (Number.isNaN(wall) || new Date(wall).toISOString().slice(0, 16) !== local) return null
  let offset = offsetAt(wall)
  offset = offsetAt(wall - offset * 60_000)
  const abs = Math.abs(offset)
  const pad = (n: number) => String(n).padStart(2, '0')
  // Always the same shape, because Sanity sorts events by this text
  return `${local}:00${offset <= 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

/** Stored date → what a datetime-local input shows. */
export function isoToLocal(iso?: string | null): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return ''
  const p = parts(Date.parse(iso))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

const fmt = (o: Intl.DateTimeFormatOptions) => (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, ...o }).format(new Date(iso))
/** April 24, 2027 */
export const longDate = fmt({ month: 'long', day: 'numeric', year: 'numeric' })
/** Saturday, April 24 */
export const dayLabel = fmt({ weekday: 'long', month: 'long', day: 'numeric' })
/** 6:00 PM */
export const timeLabel = (iso: string) => fmt({ hour: 'numeric', minute: '2-digit' })(iso).replace(/\s/g, ' ')
/** Dec 27, 4:30 PM */
export const shortStamp = (iso: string) => fmt({ month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })(iso).replace(/\s/g, ' ')
