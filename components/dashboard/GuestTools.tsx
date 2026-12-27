'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DownloadSimple, Table } from '@phosphor-icons/react'
import { importGuests } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/Button'
import { parseGuestRows, toCsv } from '@/lib/dashboard/rsvp-summary'
import { inputClass, smallButton } from './ui'

export function DownloadButton({ rows, name }: { rows: unknown[][]; name: string }) {
  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
    a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }
  return <button type="button" className={smallButton} disabled={rows.length < 2} onClick={save}><DownloadSimple aria-hidden size={18} /> Download spreadsheet</button>
}

/** Paste rows from a spreadsheet, or open a CSV file, and see what will be added first. */
export function ImportGuests() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const rows = parseGuestRows(text)

  const add = async () => {
    setBusy(true)
    const res = await importGuests(text).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setNotice({ ok: false, text: res?.error ?? 'That didn’t save. Please check your connection and try again.' })
    setText('')
    setNotice({ ok: true, text: `Added ${res.added} ${res.added === 1 ? 'family' : 'families'}.${res.skipped ? ` ${res.skipped} already on your list.` : ''}` })
    router.refresh()
  }

  return (
    <div className="mb-8">
      <button type="button" aria-expanded={open} className={smallButton} onClick={() => setOpen(!open)}><Table aria-hidden size={18} /> Add many from a spreadsheet</button>
      {open && (
        <div className="mt-4 space-y-4 border border-line bg-paper-2 p-5 md:p-7">
          <p className="max-w-[65ch] text-ink-2">Copy the rows from your spreadsheet and paste them here. Use three columns: family name, people (separated by ;) and cell phone. The last two can be empty.</p>
          <textarea aria-label="Rows from your spreadsheet" rows={6} className={inputClass} value={text} onChange={(e) => { setText(e.target.value); setNotice(null) }} placeholder="The Lopez Family, Ana Lopez; Luis Lopez, 956 555 0123" />
          <label className={`${smallButton} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary`}>
            Or open a CSV file
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()) }} />
          </label>
          {rows.length > 0 && (
            <div>
              <p className="font-medium">{rows.length} {rows.length === 1 ? 'family' : 'families'} found</p>
              <ul className="mt-2 text-[0.95rem] text-ink-2">
                {rows.slice(0, 5).map((r, i) => <li key={i}>{r.household || '(no family name)'}: {r.members.join(', ')}{r.phone && `, ${r.phone}`}</li>)}
                {rows.length > 5 && <li>and {rows.length - 5} more</li>}
              </ul>
              <Button type="button" className="mt-5" disabled={busy} onClick={add}>{busy ? 'Adding…' : 'Add to guest list'}</Button>
            </div>
          )}
          <p role="status" className={notice?.ok ? 'text-success' : 'text-error'}>{notice?.text}</p>
        </div>
      )}
    </div>
  )
}
