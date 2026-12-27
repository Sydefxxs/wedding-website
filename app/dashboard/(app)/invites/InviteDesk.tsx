'use client'

import { useMemo, useState, useTransition } from 'react'
import { ChatCircleText, Check, Copy, X } from '@phosphor-icons/react'
import { inputClass, PageTitle, Panel, smallButton } from '@/components/dashboard/ui'
import { Button, buttonClass } from '@/components/ui/Button'
import { fillInvite, INVITE_MESSAGE_MAX, smsHref, type InvitePerson, type InviteDetails, type InviteStep } from '@/lib/invites'
import type { Lang } from '@/lib/i18n'
import { formatPhone, toE164, type PhoneCountry } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { recordInvite, saveInviteMessage } from './actions'

const label = 'block text-[0.95rem] text-ink-2'

type Version = { template: string; details: InviteDetails }
type Target = { phone: string; name: string; guestId?: string }
type Filter = 'todo' | 'invited' | 'all'

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' }) : '')

export function InviteDesk({ people, versions, password }: { people: InvitePerson[]; versions: Record<Lang, Version>; password: string }) {
  const [lang, setLang] = useState<Lang>('en')
  const [typed, setTyped] = useState('')
  const [country, setCountry] = useState<PhoneCountry>('US')
  const [name, setName] = useState('')
  /** the number just opened in Messages from the form, until we know if it was sent */
  const [asking, setAsking] = useState<Target | null>(null)
  const [filter, setFilter] = useState<Filter>('todo')
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null)
  const [pending, start] = useTransition()

  const { template, details } = versions[lang]
  const phone = toE164(typed, country)
  const known = people.find((p) => p.phone && p.phone === phone)
  const target: Target | null = phone ? { phone, name: name.trim() || known?.name || '', guestId: known?.guestId } : null
  const messageFor = (n: string) => fillInvite(template, { ...details, name: n }, lang, password)

  const record = (t: Target, step: InviteStep, done?: string) => {
    setNotice(null)
    start(async () => {
      const r = await recordInvite({ ...t, step }).catch(() => ({ ok: false as const, error: 'We couldn’t save that. Please check your connection and try again.' }))
      if (!r.ok) setNotice({ text: r.error, error: true })
      else if (done) setNotice({ text: done })
    })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(messageFor(target?.name ?? name))
      setNotice({ text: 'Invite copied. Paste it into a text to them.' })
      if (target) setAsking(target)
    } catch {
      setNotice({ text: 'Your browser didn’t allow copying. Select the preview text and copy it instead.', error: true })
    }
  }

  const answered = (t: Target, sent: boolean) => {
    setAsking(null)
    record(t, sent ? 'sent' : 'cancel', sent ? `Marked as sent to ${t.name || formatPhone(t.phone)}.` : undefined)
    if (sent) {
      setTyped('')
      setName('')
    }
  }

  const counts = useMemo(
    () => ({
      todo: people.filter((p) => p.status !== 'sent' && !p.replied).length,
      invited: people.filter((p) => p.status === 'sent').length,
      all: people.length,
    }),
    [people],
  )
  const shown = people.filter((p) => (filter === 'all' ? true : filter === 'invited' ? p.status === 'sent' : p.status !== 'sent' && !p.replied))

  return (
    <div>
      <PageTitle title="Text invites" lead="Type a number and your own Messages app opens with the invite written. You press send, so it comes from you." />

      <fieldset className="mb-6 flex flex-wrap items-center gap-3">
        <legend className="sr-only">Language of the invite</legend>
        {([['en', 'In English'], ['es', 'En español']] as const).map(([key, text]) => (
          <label key={key} className={cn(smallButton, 'cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-primary', lang === key && 'border-primary text-gold')}>
            <input type="radio" name="invite-lang" checked={lang === key} onChange={() => setLang(key)} className="sr-only" />
            {lang === key && <Check aria-hidden size={18} weight="light" />} {text}
          </label>
        ))}
      </fieldset>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Invite someone">
          <div className="grid gap-6">
            <div>
              <label htmlFor="invite-phone" className={label}>Phone number</label>
              <div className="mt-2 flex gap-3">
                <select
                  aria-label="Country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value as PhoneCountry)}
                  className={'shrink-0 rounded-[2px] border border-ink-2/50 bg-paper px-3 text-ink hover:border-ink-2 focus:border-primary'}
                >
                  <option value="US">US +1</option>
                  <option value="MX">Mexico +52</option>
                </select>
                <input
                  id="invite-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => { setTyped(e.target.value); setAsking(null) }}
                  placeholder={country === 'MX' ? '868 123 4567' : '(956) 555-0123'}
                  aria-describedby="invite-phone-hint"
                  className={cn(inputClass, 'min-w-0')}
                />
              </div>
              <p id="invite-phone-hint" className="mt-3 text-sm text-ink-2">
                {known?.replied
                  ? `${known.name || 'This number'} already replied to your invitation.`
                  : known?.status === 'sent'
                    ? `You already invited ${known.name || 'this number'} on ${day(known.at)}.`
                    : typed && !phone
                      ? 'Keep going, that isn’t a full number yet. For other countries, start with + and the country code.'
                      : target
                        ? `Ready to text ${formatPhone(target.phone)}.`
                        : 'With the area code.'}
              </p>
            </div>
            <div>
              <label htmlFor="invite-name" className={label}>Their name (optional)</label>
              <input id="invite-name" autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder={known?.name || 'Tía Rosa'} className={cn(inputClass, 'mt-2')} />
            </div>

            {asking ? (
              <SentQuestion target={asking} pending={pending} onAnswer={(sent) => answered(asking, sent)} />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {target ? (
                  <a href={smsHref(target.phone, messageFor(target.name))} onClick={() => { setAsking(target); record(target, 'opened') }} className={buttonClass('primary')}>
                    <ChatCircleText aria-hidden size={20} weight="light" />
                    {known?.status === 'sent' ? 'Text again' : 'Open in Messages'}
                  </a>
                ) : (
                  <Button type="button" disabled>
                    <ChatCircleText aria-hidden size={20} weight="light" />
                    Open in Messages
                  </Button>
                )}
                <button type="button" onClick={copy} className={smallButton}>
                  <Copy aria-hidden size={18} weight="light" /> Copy invite
                </button>
              </div>
            )}
            <p className="text-sm text-ink-2">Works best on your phone. On a computer without a messaging app, use Copy invite.</p>
          </div>
        </Panel>

        <MessageEditor key={lang + template} lang={lang} template={template} hasPassword={Boolean(password)} preview={(t) => fillInvite(t, { ...details, name: target?.name || name || 'Tía Rosa' }, lang, password)} />
      </div>

      <section aria-labelledby="invite-list" className="mt-12">
        <h2 id="invite-list" className="text-h3">Your guests</h2>
        <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-3">
          {([['todo', 'To invite'], ['invited', 'Invited'], ['all', 'Everyone']] as const).map(([key, text]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn('min-h-11 rounded-full border px-5 transition-colors', filter === key ? 'border-primary bg-primary text-primary-ink' : 'border-line text-ink hover:border-ink-2')}
            >
              {text} <span className="tabular-nums">{counts[key]}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="mt-8 text-ink-2">
            {people.length === 0
              ? 'Nobody here yet. Type a number above, or add families with their phone numbers to your guest list.'
              : filter === 'todo'
                ? 'Everyone here has been invited.'
                : 'You haven’t marked any invites as sent yet.'}
          </p>
        ) : (
          <ul className="mt-6 border-t border-line">
            {shown.map((p) => (
              <PersonRow key={p.key} person={p} href={p.phone ? smsHref(p.phone, messageFor(p.name)) : undefined} spanish={lang === 'es'} pending={pending} onRecord={record} />
            ))}
          </ul>
        )}
      </section>

      {/* Stays in view, because the buttons that cause it can be anywhere in a long list */}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4">
        {notice && (
          <p className={cn('pointer-events-auto flex max-w-prose items-center gap-4 rounded-sm border border-line bg-paper-2 py-2 pr-2 pl-5', notice.error ? 'text-error' : 'text-success')}>
            {notice.text}
            <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="flex size-11 shrink-0 items-center justify-center text-ink-2 hover:text-ink">
              <X aria-hidden size={18} weight="light" />
            </button>
          </p>
        )}
      </div>
    </div>
  )
}

function SentQuestion({ target, pending, onAnswer }: { target: Target; pending: boolean; onAnswer: (sent: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="w-full font-display text-h3">Did you send it to {target.name || formatPhone(target.phone)}?</p>
      <Button type="button" disabled={pending} onClick={() => onAnswer(true)}>
        <Check aria-hidden size={18} weight="light" /> Yes, sent
      </Button>
      <button type="button" disabled={pending} onClick={() => onAnswer(false)} className={smallButton}>Not yet</button>
    </div>
  )
}

function PersonRow({ person: p, href, spanish, pending, onRecord }: { person: InvitePerson; href?: string; spanish: boolean; pending: boolean; onRecord: (t: Target, s: InviteStep, done?: string) => void }) {
  const who = p.name || (p.phone ? formatPhone(p.phone) : 'Unnamed guest')
  const target = p.phone ? { phone: p.phone, name: p.name, guestId: p.guestId } : null
  const state = p.replied ? 'Replied' : p.status === 'sent' ? `Invited ${day(p.at)}` : p.status === 'opened' ? 'Not confirmed as sent' : p.phone ? 'Not invited yet' : 'No phone number'
  return (
    <li className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:flex sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-lg break-words">{who}</p>
        <p className="text-sm text-ink-2">
          {p.phone && p.name ? `${formatPhone(p.phone)} · ` : ''}
          <span className={cn(p.status === 'sent' || p.replied ? 'text-success' : p.status === 'opened' && 'text-warning')}>{state}</span>
        </p>
      </div>
      {target && href && (
        <div className="flex flex-wrap items-center gap-3">
          {p.status === 'opened' && <button type="button" disabled={pending} className={smallButton} onClick={() => onRecord(target, 'sent', `Marked as sent to ${who}.`)}>Yes, sent<span className="sr-only"> to {who}</span></button>}
          {p.status === 'opened' && <button type="button" disabled={pending} className={cn(smallButton, 'text-ink-2')} onClick={() => onRecord(target, 'cancel')}>Not sent<span className="sr-only"> to {who}</span></button>}
          {p.status === 'sent' && <button type="button" disabled={pending} className={cn(smallButton, 'text-ink-2')} onClick={() => onRecord(target, 'undo', p.guestId ? `${who} is back on your list to invite.` : `${who} was removed from this list.`)}>Undo<span className="sr-only"> invite to {who}</span></button>}
          <a href={href} onClick={() => onRecord(target, 'opened')} className={cn(smallButton, 'text-primary')}>
            <ChatCircleText aria-hidden size={20} weight="light" />
            {p.status === 'none' ? 'Text invite' : 'Text again'}{spanish && ' in Spanish'}<span className="sr-only"> to {who}</span>
          </a>
        </div>
      )}
    </li>
  )
}

function MessageEditor({ lang, template, hasPassword, preview }: { lang: Lang; template: string; hasPassword: boolean; preview: (t: string) => string }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(template)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const save = () => {
    setError(null)
    start(async () => {
      const r = await saveInviteMessage(text, lang).catch(() => ({ ok: false as const, error: 'We couldn’t save that. Please check your connection and try again.' }))
      if (r.ok) setEditing(false)
      else setError(r.error)
    })
  }

  return (
    <Panel title="What they’ll get">
      <p lang={lang} className="text-lg break-words whitespace-pre-line">{preview(text)}</p>
      {hasPassword && <p className="mt-3 text-sm text-ink-2">Your site password is on, so it’s added at the end.</p>}
      {editing ? (
        <div className="mt-8">
          <label htmlFor="invite-message" className={label}>Your wording{lang === 'es' && ' in Spanish'}</label>
          <textarea id="invite-message" rows={7} maxLength={INVITE_MESSAGE_MAX} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="invite-message-hint" className={cn(inputClass, 'mt-2')} />
          <p id="invite-message-hint" className="mt-2 text-sm text-ink-2">{'{name}, {couple}, {date}, {deadline} and {link} are filled in for you.'}</p>
          {error && <p role="alert" className="mt-2 text-error">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" disabled={pending} onClick={save}>{pending ? 'Saving' : 'Save wording'}</Button>
            <button type="button" disabled={pending} className={smallButton} onClick={() => { setText(template); setError(null); setEditing(false) }}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className={cn(smallButton, 'mt-5')} onClick={() => setEditing(true)}>Change the wording</button>
      )}
    </Panel>
  )
}
