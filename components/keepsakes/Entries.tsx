import { tr, type Lang } from '@/lib/i18n'
import type { PublicKeepsake } from '@/lib/keepsakes/store'

/** Approved guest book pages: written ones as quotes, spoken ones with a player. */
export function Entries({ entries, lang }: { entries: PublicKeepsake[]; lang: Lang }) {
  const t = tr(lang)
  if (!entries.length) return <p className="border-t border-line py-10 text-ink-2">{t('No messages yet. Yours can be the first.')}</p>
  return (
    <ul className="gap-x-16 md:columns-2">
      {entries.map((e) => (
        <li key={e.id} className="break-inside-avoid border-t border-line py-8">
          {e.kind === 'voice' ? (
            <audio controls preload="none" src={`/media/${e.id}`} className="w-full" aria-label={t('Voice message from {name}', { name: e.name })} />
          ) : (
            <blockquote className="font-display text-h3 whitespace-pre-line [overflow-wrap:anywhere]">{e.message}</blockquote>
          )}
          <p className="mt-4 text-gold [overflow-wrap:anywhere]">{e.name}</p>
        </li>
      ))}
    </ul>
  )
}
