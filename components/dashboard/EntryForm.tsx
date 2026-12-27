'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { saveEntry, saveSettings, type SaveResult } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/Button'
import type { Values } from '@/lib/dashboard/convert'
import type { Field, Kind } from '@/lib/dashboard/fields'
import { FieldInput } from './FieldInput'
import { UploadingContext } from './PhotoField'
import { useUnsaved } from './unsaved'

type Props = { kind: Kind; id?: string | null; fields: Field[]; initial: Values; onSaved?: () => void; children?: ReactNode }

/** Edits one record. Only the boxes that changed are sent, so two people can work at the same time. */
export function EntryForm({ kind, id = null, fields, initial, onSaved, children }: Props) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const isNew = kind !== 'siteSettings' && id === null
  const [base, setBase] = useState(initial)
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const changed = fields.filter((f) => JSON.stringify(values[f.name]) !== JSON.stringify(base[f.name]))
  const dirty = changed.length > 0

  useUnsaved(dirty)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const sent = values
    const payload = isNew ? sent : Object.fromEntries(changed.map((f) => [f.name, sent[f.name]]))
    setBusy(true)
    setStatus(null)
    const offline: SaveResult = { ok: false, error: 'That didn’t save. Please check your connection and try again.' }
    const res = await (kind === 'siteSettings' ? saveSettings(payload) : saveEntry(kind, id, payload)).catch(() => offline)
    setBusy(false)
    if (!res.ok) {
      setErrors(res.fields ?? {})
      setStatus({ ok: false, text: res.error })
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error]')?.focus())
      return
    }
    setErrors({})
    setBase(sent)
    setStatus({ ok: true, text: 'Saved.' })
    router.refresh()
    onSaved?.()
  }

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <UploadingContext value={setUploading}>
      {/* Locked for the few seconds a photo uploads, so nothing typed meanwhile can be lost */}
      <fieldset disabled={uploading} className="min-w-0 space-y-7">
        {fields.map((f) => (
          <FieldInput key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={(v) => { setValues((s) => ({ ...s, [f.name]: v })); setStatus(null) }} />
        ))}
      </fieldset>
      </UploadingContext>
      <div className="sticky bottom-0 z-10 mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line bg-paper-2 py-4">
        <Button type="submit" disabled={busy || uploading || (!isNew && !dirty)}>{busy ? 'Saving…' : isNew ? 'Add' : 'Save'}</Button>
        {children}
        <p role="status" className={status ? (status.ok ? 'text-success' : 'text-error') : 'text-ink-2'}>{uploading ? 'Adding your photo…' : status?.text ?? (dirty && !isNew ? 'Not saved yet' : '')}</p>
      </div>
    </form>
  )
}
