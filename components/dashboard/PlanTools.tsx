'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowSquareOut, Copy, LinkSimple } from '@phosphor-icons/react'
import { sharePlan, type SaveResult } from '@/app/dashboard/actions'
import { ConfirmButton } from './FieldInput'
import { inputClass, smallButton } from './ui'

const FAILED = 'That didn’t work. Please check your connection and try again.'

/** One press that fills an empty list with a first version to edit. */
export function StartButton({ label, run }: { label: string; run: () => Promise<SaveResult> }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const start = async () => {
    setBusy(true)
    const res = await run().catch(() => null)
    setBusy(false)
    setError(res?.ok ? '' : res?.error ?? FAILED)
    router.refresh()
  }
  return (
    <>
      <button type="button" disabled={busy} className={smallButton} onClick={start}>{busy ? 'Adding…' : label}</button>
      <p role="status" className="text-error empty:hidden">{error}</p>
    </>
  )
}

/** The link parents, padrinos and vendors use to see the plan without the password. */
export function PlanShare({ url }: { url: string | null }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const share = async (on: boolean) => {
    setBusy(true)
    const res = await sharePlan(on).catch(() => null)
    setBusy(false)
    setNotice(res?.ok ? { ok: true, text: on ? 'Your link is ready.' : 'The link is off. Nobody can open it any more.' } : { ok: false, text: res?.error ?? FAILED })
    router.refresh()
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!)
      setNotice({ ok: true, text: 'Copied. Paste it into a text message.' })
    } catch {
      setNotice({ ok: false, text: 'Your browser didn’t allow copying. Select the link and copy it yourself.' })
    }
  }

  return (
    <div className="space-y-5">
      <p className="max-w-[65ch] text-ink-2">
        {url
          ? 'Send this link to your parents, padrinos and the people you hired. Anyone who has it can see the plan and the phone numbers, but can’t change anything.'
          : 'Make a link for your parents, padrinos and the people you hired. They can read the plan and the phone numbers without your password, and can’t change anything.'}
      </p>
      {url ? (
        <>
          <input readOnly aria-label="Link to the day plan" value={url} onFocus={(e) => e.target.select()} className={inputClass} />
          <div className="flex flex-wrap gap-3">
            <button type="button" className={smallButton} onClick={copy}><Copy aria-hidden size={18} /> Copy the link</button>
            <a href={url} target="_blank" rel="noreferrer" className={smallButton}><ArrowSquareOut aria-hidden size={18} /> See what they see</a>
            <ConfirmButton label="Turn the link off" question="The link will stop working for everyone." confirm="Turn it off" disabled={busy} onConfirm={() => share(false)} />
          </div>
        </>
      ) : (
        <button type="button" disabled={busy} className={smallButton} onClick={() => share(true)}><LinkSimple aria-hidden size={18} /> {busy ? 'Making your link…' : 'Make the link'}</button>
      )}
      <p role="status" className={notice?.ok ? 'text-success' : 'text-error'}>{notice?.text}</p>
    </div>
  )
}
