import { toE164, formatPhone } from '../phone'
import type { Field, Kind } from './fields'
import { dayLabel, isoToLocal, localToIso, longDate, timeLabel } from './time'

/** A photo while it's being edited. */
export type PhotoValue = { assetId: string; url: string; alt: string; x: number; y: number; placeholder?: boolean }
export type Row = { _key: string; _type: string } & Record<string, unknown>
export type Values = Record<string, unknown>
type Doc = Record<string, unknown>

const ASSET = /^image-([a-f0-9]+)-(\d+x\d+)-([a-z0-9]+)$/

/** Sanity asset ID → its web address (null for anything that isn't an image asset ID). */
export function assetUrl(id: string, projectId: string, dataset: string) {
  const m = ASSET.exec(id)
  return m ? `https://cdn.sanity.io/images/${projectId}/${dataset}/${m[1]}-${m[2]}.${m[3]}` : null
}

export function emptyValue(f: Field): unknown {
  if (f.initial !== undefined) return f.initial
  if (f.type === 'toggle') return false
  if (f.type === 'photo' || f.type === 'number') return null
  if (f.type === 'names' || f.type === 'list') return []
  return ''
}

/** Stored record → form values. */
export function toValues(fields: Field[], doc: Doc, urlFor: (assetId: string) => string | null): Values {
  return Object.fromEntries(
    fields.map((f) => {
      const v = doc[f.name]
      const blank = f.type === 'toggle' ? false : emptyValue({ ...f, initial: undefined })
      if (v === undefined || v === null) return [f.name, blank]
      switch (f.type) {
        case 'datetime':
          return [f.name, isoToLocal(String(v))]
        case 'phone':
          return [f.name, formatPhone(String(v))]
        case 'slug':
          return [f.name, (v as { current?: string }).current ?? '']
        case 'photo': {
          const p = v as { asset?: { _ref?: string }; alt?: string; placeholder?: boolean; hotspot?: { x: number; y: number } }
          const url = p.asset?._ref ? urlFor(p.asset._ref) : null
          if (!url) return [f.name, null]
          return [f.name, { assetId: p.asset!._ref!, url, alt: p.alt ?? '', x: p.hotspot?.x ?? 0.5, y: p.hotspot?.y ?? 0.5, placeholder: Boolean(p.placeholder) } satisfies PhotoValue]
        }
        case 'list':
          return [f.name, (Array.isArray(v) ? (v as Row[]) : []).filter((r) => f.of?.[r._type]).map((r) => ({ _key: r._key, _type: r._type, ...toValues(f.of![r._type].fields, r, urlFor) }))]
        default:
          return [f.name, v]
      }
    }),
  )
}

export type Converted = { set: Doc; unset: string[]; errors: Record<string, string> }
const clamp = (n: unknown) => Math.min(1, Math.max(0, typeof n === 'number' && Number.isFinite(n) ? n : 0.5))

function isWebAddress(s: string) {
  try {
    return /^https?:$/.test(new URL(s).protocol)
  } catch {
    return false
  }
}
const isSitePath = (s: string) => /^\/(?![/\\])[^\s\\]*$/.test(s)

/** One typed value → what's stored. undefined = leave empty. Throws the message to show under the field. */
function convert(f: Field, v: unknown): unknown {
  if (f.type === 'toggle') return v === true
  if (f.type === 'number') {
    if (v === null || v === undefined || v === '') return undefined
    const n = Number(v)
    if (!Number.isInteger(n) || n < (f.min ?? 0) || n > (f.max ?? 1e6)) throw new Error(`Use a whole number from ${f.min ?? 0} to ${f.max ?? 1e6}.`)
    return n
  }
  if (f.type === 'money') {
    const m = String(v ?? '').trim().replace(/^\$\s*/, '')
    if (!m) return undefined
    if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(m) || Number(m.replaceAll(',', '')) > 1e6) throw new Error('Write an amount in dollars, like 1200 or 1,200.50')
    return Number(m.replaceAll(',', ''))
  }
  if (f.type === 'photo') {
    if (!v) return undefined
    const p = v as PhotoValue
    if (typeof p.assetId !== 'string' || !ASSET.test(p.assetId)) throw new Error('Please choose the photo again.')
    const alt = String(p.alt ?? '').trim().slice(0, 300)
    if (!alt) throw new Error('Describe the photo in a few words, for guests who use a screen reader.')
    return {
      _type: 'photo',
      asset: { _type: 'reference', _ref: p.assetId },
      alt,
      placeholder: p.placeholder === true,
      hotspot: { _type: 'sanity.imageHotspot', x: clamp(p.x), y: clamp(p.y), width: 0.5, height: 0.5 },
      crop: { _type: 'sanity.imageCrop', top: 0, bottom: 0, left: 0, right: 0 },
    }
  }
  if (f.type === 'names') {
    const names = (Array.isArray(v) ? v : []).map((n) => String(n).trim().replace(/\s+/g, ' ')).filter(Boolean)
    if (names.length > 30 || names.some((n) => n.length > 120)) throw new Error('That’s too long. Use one name per line, up to 30.')
    return names.length ? names : undefined
  }
  if (f.type === 'list') {
    const rows = Array.isArray(v) ? (v as Row[]) : []
    if (rows.length > 40) throw new Error('That’s more than 40 rows.')
    const keys = new Set<string>()
    const out = rows.map((r, i) => {
      const kind = f.of?.[r?._type]
      if (!kind) throw new Error('Something in this list can’t be saved.')
      const c = toStored(kind.fields, r, true)
      const bad = Object.entries(c.errors)[0]
      if (bad) throw new Error(`${kind.label} ${i + 1}, ${kind.fields.find((x) => x.name === bad[0])?.label ?? bad[0]}: ${bad[1]}`)
      let _key = /^[\w-]{1,40}$/.test(String(r._key)) ? String(r._key) : `k${i}`
      while (keys.has(_key)) _key += 'x'
      keys.add(_key)
      return { ...c.set, _key, _type: r._type }
    })
    return out.length ? out : undefined
  }

  const s = typeof v === 'string' ? v.trim() : ''
  if (!s) return undefined
  if (s.length > (f.max ?? 2000)) throw new Error(`Please keep this under ${f.max ?? 2000} characters.`)
  switch (f.type) {
    case 'datetime': {
      const iso = localToIso(s)
      if (!iso) throw new Error('Please pick a date and time.')
      return iso
    }
    case 'url':
      if (!isWebAddress(s)) throw new Error('Use the full web address, starting with https://')
      return s
    case 'link':
      if (!isSitePath(s) && !isWebAddress(s)) throw new Error('Use a page like /rsvp, or a full address starting with https://')
      return s
    case 'email':
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Error('That email address doesn’t look right.')
      return s
    case 'phone': {
      const e = toE164(s)
      if (!e) throw new Error('That phone number doesn’t look right. Use all 10 digits, and choose Mexico if it’s a Mexican number.')
      return e
    }
    case 'choice':
      if (!f.options?.some((o) => o.value === s)) throw new Error('Please pick one of the choices.')
      return s
    case 'date':
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !localToIso(`${s}T12:00`)) throw new Error('Please pick a date.')
      return s
    case 'slug':
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new Error('Use small letters, numbers and dashes only.')
      return { _type: 'slug', current: s }
    default:
      return s
  }
}

/**
 * Form values → what to save. Only looks at fields in the list.
 * all=false (editing): checks just the fields that were sent, so two people editing at once don't undo each other.
 */
export function toStored(fields: Field[], values: Values, all: boolean): Converted {
  const out: Converted = { set: {}, unset: [], errors: {} }
  for (const f of fields) {
    if (!all && !(f.name in values)) continue
    try {
      const v = convert(f, values[f.name])
      if (v !== undefined) out.set[f.name] = v
      else if (f.required) out.errors[f.name] = f.type === 'photo' ? 'Please add a photo.' : 'Please fill this in.'
      else out.unset.push(f.name)
    } catch (e) {
      out.errors[f.name] = (e as Error).message
    }
  }
  return out
}

export const normName = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()

/** Extra stored fields that follow from what changed, so labels never disagree with the real date. */
export function derived(kind: Kind, set: Doc): Doc {
  if (kind === 'siteSettings') {
    return {
      ...(set.date ? { dateLabel: longDate(String(set.date)) } : {}),
      ...(set.rsvpDeadline ? { rsvpDeadlineLabel: longDate(String(set.rsvpDeadline)) } : {}),
    }
  }
  if (kind === 'event' && set.start) return { dayLabel: dayLabel(String(set.start)), timeLabel: timeLabel(String(set.start)) }
  if (kind === 'guest' && set.members) return { searchNames: (set.members as string[]).map(normName) }
  return {}
}
