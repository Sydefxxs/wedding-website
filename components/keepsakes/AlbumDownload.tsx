'use client'

import { useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { useT } from '@/lib/i18n/client'
import { fileName, saveZip } from '@/lib/keepsakes/zip'
import { Status, type Said } from './shared'

/** Every album photo in one zip. */
export function AlbumDownload({ photos }: { photos: string[] }) {
  const t = useT()
  const [step, setStep] = useState('')
  const [said, setSaid] = useState<Said>(null)
  const run = async () => {
    setSaid(null)
    setStep(t('Getting ready…'))
    const files = photos.map((url, i) => ({ name: fileName(i + 1, 'wedding-album', url.split('.').pop() ?? 'jpg'), url }))
    const res = await saveZip('wedding-album', files, (n, total) => setStep(t('Adding photo {n} of {total}', { n, total }))).catch(() => null)
    setStep('')
    if (!res) setSaid({ ok: false, text: t('That download didn’t work. Please try again.') })
    else if (res.missing.length) setSaid({ ok: false, text: t('{n} photos couldn’t be added. Please try again.', { n: res.missing.length }) })
  }
  return (
    <div>
      <Button type="button" variant="secondary" disabled={Boolean(step)} onClick={run}><DownloadSimple aria-hidden size={18} weight="light" /> {step || t('Download all')}</Button>
      <Status said={said} />
    </div>
  )
}
