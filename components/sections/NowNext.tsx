'use client'

import { useSyncExternalStore } from 'react'
import { useT } from '@/lib/i18n/client'
import type { WeddingEvent } from '@/lib/types'
import { cn } from '@/lib/utils'
import { nowAndNext } from '@/lib/now-next'

type Item = Pick<WeddingEvent, 'id' | 'name' | 'start' | 'end' | 'timeLabel' | 'description'>

const MINUTE = 60_000
const everyMinute = (tick: () => void) => {
  const id = setInterval(tick, 15_000)
  document.addEventListener('visibilitychange', tick) // phones pause timers while locked
  return () => {
    clearInterval(id)
    document.removeEventListener('visibilitychange', tick)
  }
}
const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE

/** The day's program with what's happening now marked, using the guest's own clock. */
export function NowNext({ events }: { events: Item[] }) {
  const t = useT()
  const now = useSyncExternalStore(everyMinute, currentMinute, () => null)
  const { current, next } = nowAndNext(events, now)

  return (
    <ol className="border-t border-line">
      {events.map((e) => {
        const state = e.id === current ? 'now' : e.id === next ? 'next' : null
        return (
          <li key={e.id} aria-current={state === 'now' ? 'step' : undefined} className={cn('border-b border-line py-7 md:py-9', state === 'now' && 'bg-paper-2 px-5 md:px-7')}>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-display text-h2 leading-none tabular-nums">{e.timeLabel}</span>
              {state && (
                <span className={cn('eyebrow rounded-full px-3 py-1 text-[0.68rem]', state === 'now' ? 'bg-primary text-primary-ink' : 'border border-gold text-gold')}>
                  {state === 'now' ? t('Now') : t('Next')}
                </span>
              )}
            </p>
            <h3 className="mt-3 text-h2">{e.name}</h3>
            <p className="mt-2 max-w-[52ch] text-ink-2">{e.description}</p>
          </li>
        )
      })}
    </ol>
  )
}
