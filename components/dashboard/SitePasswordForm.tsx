'use client'

import { useState } from 'react'
import { saveSitePassword } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/Button'
import { inputClass } from './ui'
import { useUnsaved } from './unsaved'

export function SitePasswordForm({ saved }: { saved: { on: boolean; password: string } }) {
  const [on, setOn] = useState(saved.on)
  const [password, setPassword] = useState(saved.password)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const [base, setBase] = useState(saved)
  useUnsaved(on !== base.on || password !== base.password)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const res = await saveSitePassword(on, password).catch(() => null)
    setBusy(false)
    if (res?.ok) setBase({ on, password })
    setNotice(
      res?.ok
        ? { ok: true, text: on ? 'Saved. Within a minute, guests will need the password.' : 'Saved. Anyone with the link can open the website.' }
        : { ok: false, text: res?.error ?? 'That didn’t save. Please check your connection and try again.' },
    )
  }

  return (
    <form onSubmit={save} className="max-w-xl space-y-7">
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
        <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); setNotice(null) }} className="size-5 accent-primary" /> Ask guests for the password
      </label>
      <div>
        <label htmlFor="site-password" className="mb-2 block font-medium">Password for guests</label>
        <input id="site-password" value={password} onChange={(e) => { setPassword(e.target.value); setNotice(null) }} maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-describedby="site-password-help" className={inputClass} />
        <p id="site-password-help" className="mt-2 text-ink-2">At least 6 letters or numbers. Pick something easy to type, and not the password of this dashboard.</p>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        <p role="status" className={notice?.ok ? 'text-success' : 'text-error'}>{notice?.text}</p>
      </div>
    </form>
  )
}
