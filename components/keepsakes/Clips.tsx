import { tr, type Lang } from '@/lib/i18n'
import type { PublicKeepsake } from '@/lib/keepsakes/store'
import { ClipShare } from './ClipShare'

/** The video part of the Share Photos page: a form, then the clips the couple approved. */
export function Clips({ clips, open, requiresCode, lang }: { clips: PublicKeepsake[]; open: boolean; requiresCode: boolean; lang: Lang }) {
  const t = tr(lang)
  if (!open && !clips.length) return null
  return (
    <section className="container-x pb-24 md:pb-40" aria-labelledby="clips-heading">
      <div className="grid gap-10 border-t border-line pt-16 md:grid-cols-12 md:pt-24">
        <div className="md:col-span-5">
          <h2 id="clips-heading" className="text-h2">{t('Short videos')}</h2>
          <p className="mt-4 max-w-[45ch] text-ink-2">{t('A toast, a dance move, a quick hello. We watch each one before it shows here.')}</p>
        </div>
        {open && <div className="md:col-span-6 md:col-start-7"><ClipShare requiresCode={requiresCode} /></div>}
      </div>
      {clips.length > 0 && (
        <ul className="mt-16 columns-2 gap-4 md:columns-3 md:gap-5">
          {clips.map((c) => (
            <li key={c.id} className="mb-6 break-inside-avoid">
              <video controls playsInline preload={c.hasPoster ? 'none' : 'metadata'} poster={c.hasPoster ? `/media/${c.id}?poster` : undefined} src={`/media/${c.id}`} className="w-full bg-night" aria-label={t('Video from {name}', { name: c.name })} />
              <p className="mt-2 text-ink-2 [overflow-wrap:anywhere]">{[c.message, c.name].filter(Boolean).join(' · ')}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
