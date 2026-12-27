'use client'

import { useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react'
import { listEverything } from '@/app/dashboard/keepsakes-actions'
import { Button } from '@/components/ui/Button'
import { saveZip } from '@/lib/keepsakes/zip'

export function DownloadEverything({ empty }: { empty: boolean }) {
  const [step, setStep] = useState('')
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)

  const run = async () => {
    setSaid(null)
    setStep('Making a list…')
    const all = await listEverything().catch(() => null)
    const res = all && (await saveZip('our-wedding', all.files, (n, total) => setStep(`Saving ${n} of ${total}`)).catch(() => null))
    setStep('')
    if (!res) setSaid({ ok: false, text: 'That didn’t work. Please check your connection and try again.' })
    else if (res.result === 'cancelled') setSaid(null)
    else if (res.missing.length) setSaid({ ok: false, text: `${res.missing.length} files couldn’t be saved, so this copy isn’t complete. Please try again. Missing: ${res.missing.slice(0, 5).join(', ')}${res.missing.length > 5 ? ' and more' : ''}.` })
    else setSaid({ ok: true, text: 'Saved. Open the zip once to check it, then keep a second copy somewhere safe.' })
  }

  return (
    <div className="space-y-5">
      <Button type="button" disabled={Boolean(step) || empty} onClick={run}><DownloadSimple aria-hidden size={18} weight="light" /> {step || 'Download everything'}</Button>
      <p role="status" className={said?.ok ? 'text-success' : 'text-error'}>{said?.text}</p>
      <p className="max-w-[60ch] text-ink-2">{empty ? 'There’s nothing to save yet.' : 'Use a computer and keep this page open until it finishes. Large downloads work best in Chrome or Edge; other browsers may save several zip files. Sealed notes are in their own file, and its name says when to open it.'}</p>
    </div>
  )
}
