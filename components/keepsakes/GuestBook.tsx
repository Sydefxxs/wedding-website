'use client'

import { useState } from 'react'
import { useT } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'
import { NoteForm } from './NoteForm'
import { VoiceRecorder } from './VoiceRecorder'

/** Choose between writing and speaking. */
export function GuestBook() {
  const t = useT()
  const [voice, setVoice] = useState(false)
  const pill = (on: boolean) => cn('min-h-11 rounded-full border px-5 transition-colors', on ? 'border-primary bg-primary text-primary-ink' : 'border-ink-2/60 hover:border-ink')
  return (
    <div>
      <div role="group" aria-label={t('How would you like to leave it?')} className="mb-8 flex flex-wrap gap-3">
        <button type="button" aria-pressed={!voice} onClick={() => setVoice(false)} className={pill(!voice)}>{t('Write it')}</button>
        <button type="button" aria-pressed={voice} onClick={() => setVoice(true)} className={pill(voice)}>{t('Say it out loud')}</button>
      </div>
      {voice ? <VoiceRecorder /> : <NoteForm kind="note" />}
    </div>
  )
}
