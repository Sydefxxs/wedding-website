'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { WifiSlash } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n/client'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

function subscribe(tell: () => void) {
  window.addEventListener('online', tell)
  window.addEventListener('offline', tell)
  return () => {
    window.removeEventListener('online', tell)
    window.removeEventListener('offline', tell)
  }
}

/** Saves the pages guests need on the day (public/sw.js), and says so when they're reading a saved copy. */
export function Offline() {
  const t = useT()
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true)

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    // Wait until the page itself has loaded, so saving never slows the first visit
    const start = () =>
      navigator.serviceWorker
        .register(`${BASE}/sw.js`, { scope: `${BASE}/` })
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          try {
            if (sessionStorage.getItem('pages-saved')) return
            sessionStorage.setItem('pages-saved', '1')
          } catch {}
          reg.active?.postMessage('save-pages')
        })
        .catch(() => {})
    if (document.readyState === 'complete') { start(); return }
    window.addEventListener('load', start, { once: true })
    return () => window.removeEventListener('load', start)
  }, [])

  return (
    <div role="status">
      {!online && (
        <p className="page-in fixed inset-x-4 bottom-4 z-40 mx-auto flex w-fit max-w-md items-center gap-3 rounded-[2px] border border-line bg-night px-5 py-3 text-sm text-ink">
          <WifiSlash aria-hidden size={20} weight="light" className="shrink-0 text-gold" /> {t('No signal right now. This is the last version saved on your phone.')}
        </p>
      )}
    </div>
  )
}
