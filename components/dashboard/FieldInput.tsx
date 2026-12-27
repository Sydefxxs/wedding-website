'use client'

import { useId, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react'
import { emptyValue, type PhotoValue, type Row, type Values } from '@/lib/dashboard/convert'
import type { Field } from '@/lib/dashboard/fields'
import { PhotoField } from './PhotoField'
import { inputClass, smallButton } from './ui'

type Props = { field: Field; value: unknown; error?: string; onChange: (v: unknown) => void }

const newKey = () => Math.random().toString(36).slice(2, 12)

/** One box of a form. What it looks like depends on the field's type. */
export function FieldInput({ field: f, value, error, onChange }: Props) {
  const id = useId()
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const common = { id, 'aria-describedby': about, 'aria-invalid': Boolean(error), 'aria-required': f.required, className: inputClass }
  const text = typeof value === 'string' ? value : ''

  if (f.type === 'toggle') {
    return (
      <div>
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-primary" aria-describedby={about} />
          {f.label}
        </label>
        <Notes id={id} hint={f.hint} error={error} />
      </div>
    )
  }

  const label = <>{f.label}{!f.required && f.type !== 'list' && f.type !== 'photo' && <span className="ml-2 font-normal text-ink-2">optional</span>}</>

  if (f.type === 'photo' || f.type === 'list' || f.type === 'choice') {
    return (
      <fieldset aria-describedby={about}>
        <legend className="mb-2 font-medium">{label}</legend>
        {f.type === 'photo' && <PhotoField value={value as PhotoValue | null} required={f.required} onChange={onChange} />}
        {f.type === 'list' && <ListField field={f} value={(value as Row[]) ?? []} onChange={onChange} />}
        {f.type === 'choice' && (
          <div className="flex flex-wrap gap-x-6">
            {f.options?.map((o) => (
              <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} className="size-5 accent-primary" /> {o.label}
              </label>
            ))}
          </div>
        )}
        <Notes id={id} hint={f.hint} error={error} />
      </fieldset>
    )
  }

  let input
  switch (f.type) {
    case 'area':
      input = <textarea {...common} rows={Math.min(12, Math.max(3, Math.ceil(text.length / 70) + text.split('\n').length - 1))} value={text} onChange={(e) => onChange(e.target.value)} />
      break
    case 'names':
      input = <textarea {...common} rows={Math.max(3, (value as string[]).length + 1)} value={(value as string[]).join('\n')} onChange={(e) => onChange(e.target.value ? e.target.value.split('\n') : [])} />
      break
    case 'number':
      input = <input {...common} type="number" inputMode="numeric" min={f.min} max={f.max} value={value === null || value === undefined ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
      break
    case 'phone':
      input = <PhoneInput common={common} value={text} onChange={onChange} />
      break
    case 'date':
      input = <input {...common} type="date" value={text} onChange={(e) => onChange(e.target.value)} />
      break
    case 'money':
      input = <input {...common} inputMode="decimal" placeholder="$" value={value === null || value === undefined ? '' : String(value)} onChange={(e) => onChange(e.target.value)} />
      break
    case 'datetime':
      input = <input {...common} type="datetime-local" value={text} onChange={(e) => onChange(e.target.value)} />
      break
    default:
      input = <input {...common} type={f.type === 'email' ? 'email' : 'text'} inputMode={f.type === 'url' ? 'url' : undefined} autoCapitalize={f.type === 'text' ? undefined : 'none'} value={text} onChange={(e) => onChange(e.target.value)} />
  }
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-medium">{label}</label>
      {input}
      <Notes id={id} hint={f.hint} error={error} />
    </div>
  )
}

function Notes({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && <p id={`${id}-hint`} className="mt-2 text-[0.95rem] text-ink-2">{hint}</p>}
      {error && <p id={`${id}-error`} data-error tabIndex={-1} className="mt-2 text-error outline-none">{error}</p>}
    </>
  )
}

/** Brownsville families have numbers on both sides of the river, so the country is a choice, not a guess. */
function PhoneInput({ common, value, onChange }: { common: object; value: string; onChange: (v: string) => void }) {
  const [mexico, setMexico] = useState(/^\+\s*52/.test(value))
  const send = (number: string, mx: boolean) => onChange(mx && number.trim() ? `+52 ${number}` : number)
  const rest = mexico ? value.replace(/^\+\s*52\s*/, '') : value
  return (
    <div className="flex gap-3">
      <select aria-label="Country" value={mexico ? 'MX' : 'US'} onChange={(e) => { const mx = e.target.value === 'MX'; setMexico(mx); send(rest, mx) }} className={`${inputClass} !w-auto`}>
        <option value="US">US +1</option>
        <option value="MX">Mexico +52</option>
      </select>
      <input {...common} type="tel" value={rest} onChange={(e) => send(e.target.value, mexico)} />
    </div>
  )
}

function ListField({ field, value, onChange }: { field: Field; value: Row[]; onChange: (v: Row[]) => void }) {
  const kinds = Object.entries(field.of ?? {})
  const move = (i: number, d: number) => {
    const next = [...value]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  return (
    <div className="space-y-4">
      {value.map((row, i) => {
        const kind = field.of![row._type]
        return (
          <div key={row._key} className="border-l-2 border-line pl-4 md:pl-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-ink-2">{kind.label} {i + 1}</p>
              <div className="flex gap-2">
                <IconButton label={`Move ${kind.label} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={18} /></IconButton>
                <IconButton label={`Move ${kind.label} ${i + 1} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></IconButton>
                <IconButton label={`Remove ${kind.label} ${i + 1}`} onClick={() => onChange(value.filter((r) => r !== row))}><Trash size={18} /></IconButton>
              </div>
            </div>
            <div className="space-y-5">
              {kind.fields.map((f) => (
                <FieldInput key={f.name} field={f} value={row[f.name] ?? emptyValue({ ...f, initial: undefined })} onChange={(v) => onChange(value.map((r) => (r === row ? { ...r, [f.name]: v } : r)))} />
              ))}
            </div>
          </div>
        )
      })}
      <div className="flex flex-wrap gap-3">
        {kinds.map(([type, k]) => (
          <button key={type} type="button" className={smallButton} onClick={() => onChange([...value, { ...(Object.fromEntries(k.fields.map((f) => [f.name, emptyValue(f)])) as Values), _key: newKey(), _type: type }])}>
            <Plus aria-hidden size={18} /> Add {k.label.toLowerCase()}
          </button>
        ))}
      </div>
    </div>
  )
}

export function IconButton({ label, children, ...rest }: { label: string } & React.ComponentProps<'button'>) {
  return <button type="button" aria-label={label} title={label} className="grid size-11 place-items-center rounded-full border border-line bg-paper transition-colors hover:border-ink-2 disabled:pointer-events-none disabled:opacity-30" {...rest}>{children}</button>
}

/** Asks once more, in place, before something is gone for good. */
export function ConfirmButton({ label, question, confirm, onConfirm, disabled, className }: { label: React.ReactNode; question: string; confirm: string; onConfirm: () => void; disabled?: boolean; className?: string }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" disabled={disabled} className={className ?? smallButton} onClick={() => setAsking(true)}>{label}</button>
  return (
    <div role="group" aria-label={question} className="flex flex-wrap items-center gap-3">
      <span className="text-[0.95rem]">{question}</span>
      <button type="button" autoFocus className={`${smallButton} !border-error text-error`} onClick={() => { setAsking(false); onConfirm() }}>{confirm}</button>
      <button type="button" className={smallButton} onClick={() => setAsking(false)}>Keep it</button>
    </div>
  )
}
