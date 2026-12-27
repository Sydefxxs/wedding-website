export type Rsvp = {
  _id: string
  name?: string
  household?: string
  attending?: boolean
  adults?: number
  children?: number
  plusOnes?: number
  plusOneNames?: string
  guestNames?: string
  email?: string
  phone?: string
  song?: string
  message?: string
  submittedAt?: string
  guest?: { _ref: string }
}
export type Guest = { _id: string; household: string; members?: string[]; phone?: string }

const key = (s?: string) => (s ?? '').trim().toLowerCase()
export const headCount = (r: Rsvp) => (r.attending ? (r.adults ?? 0) + (r.children ?? 0) + (r.plusOnes ?? 0) : 0)

/** Head counts from replies sorted newest first. A guest who replies again replaces their earlier answer. */
export function summarize(replies: Rsvp[], guests: Guest[]) {
  const seen = new Set<string>()
  const latest = replies.filter((r) => {
    const k = `${key(r.name)}|${key(r.household)}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const coming = latest.filter((r) => r.attending)
  const sum = (k: 'adults' | 'children' | 'plusOnes') => coming.reduce((n, r) => n + (r[k] ?? 0), 0)
  const oldestFirst = [...latest].reverse() // so the newest answer wins
  const refs = new Map(oldestFirst.flatMap((r) => (r.guest?._ref ? [[r.guest._ref, r] as const] : [])))
  const names = new Map(oldestFirst.flatMap((r) => [[key(r.name), r] as const, [key(r.household), r] as const]))
  const replyFor = (g: Guest) => refs.get(g._id) ?? names.get(key(g.household)) ?? g.members?.map((m) => names.get(key(m))).find(Boolean)
  const status = Object.fromEntries(guests.map((g) => { const r = replyFor(g); return [g._id, r ? (r.attending ? 'yes' : 'no') : 'waiting'] })) as Record<string, 'yes' | 'no' | 'waiting'>
  return {
    latest,
    status,
    people: coming.reduce((n, r) => n + headCount(r), 0),
    adults: sum('adults'),
    children: sum('children'),
    plusOnes: sum('plusOnes'),
    families: coming.length,
    declined: latest.length - coming.length,
    waiting: guests.filter((g) => status[g._id] === 'waiting'),
  }
}

/** Spreadsheet text. Guests write some of these cells, so formulas are defused. */
export function toCsv(rows: unknown[][]) {
  const cell = (v: unknown) => {
    const s = String(v ?? '')
    const risky = /^[=+\-@\t\r]/.test(s) && !/^\+[\d\s().-]+$/.test(s)
    return `"${(risky ? `'${s}` : s).replace(/"/g, '""')}"`
  }
  return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

/** Pasted spreadsheet rows or a CSV file → families. Columns: family, names (split by ;), phone. */
export function parseGuestRows(input: string) {
  const text = input.replace(/^\ufeff/, '')
  const sep = text.split(/\r?\n/, 1)[0].includes('\t') ? '\t' : ','
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const endRow = () => {
    row.push(cell)
    if (row.some((c) => c.trim())) rows.push(row.map((c) => c.trim()))
    row = []
    cell = ''
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = '' }
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') endRow()
    else if (c !== '\r') cell += c
  }
  endRow()
  let cols = [0, 1, 2]
  const head = rows[0]?.map((h) => h.toLowerCase())
  if (head?.some((h) => /^(household|family|invitation name)$/.test(h))) {
    cols = [/^(household|family|invitation name)$/, /^(members|names|people|people invited)$/, /phone|cell|mobile/].map((re) => head.findIndex((h) => re.test(h)))
    rows.shift()
  }
  return rows.map((r) => {
    const [household, members, phone] = cols.map((c) => (c < 0 ? '' : r[c] ?? ''))
    const names = members.split(';').map((m) => m.trim()).filter(Boolean)
    return { household, members: names.length ? names : household ? [household] : [], phone }
  })
}
