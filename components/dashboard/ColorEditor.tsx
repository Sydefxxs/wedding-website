'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { saveColors } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/Button'
import { COLOR_FIELDS, contrast, isHex, type ColorKey } from '@/lib/colors'
import { COLOR_SETS } from '@/lib/dashboard/color-sets'
import { cn } from '@/lib/utils'
import { smallButton } from './ui'

type Colors = Record<ColorKey, string>
const ORIGINAL = Object.fromEntries(COLOR_FIELDS.map((f) => [f.key, f.default])) as Colors
const PAGES = [['/', 'Home'], ['/schedule', 'Schedule'], ['/story', 'Our Story'], ['/rsvp', 'RSVP']]

/** Pairs that sit on top of each other on the site, with what to say when they're too close. */
const CHECKS: [ColorKey, ColorKey, string][] = [
  ['text', 'background', 'Main text is hard to read on the page background.'],
  ['text', 'sections', 'Main text is hard to read on the alternate sections.'],
  ['softText', 'background', 'Soft text is hard to read on the page background.'],
  ['softText', 'sections', 'Soft text is hard to read on the alternate sections.'],
  ['gold', 'background', 'The main color is hard to read on the page background.'],
  ['goldLight', 'darkest', 'The light gold is hard to read on the darkest areas.'],
  ['text', 'darkest', 'Main text is hard to read on the darkest areas.'],
  ['buttonText', 'gold', 'Button text is hard to read on the buttons.'],
]

export function ColorEditor({ saved }: { saved: Partial<Colors> }) {
  const router = useRouter()
  const frame = useRef<HTMLIFrameElement>(null)
  const [base, setBase] = useState<Colors>({ ...ORIGINAL, ...saved })
  const [colors, setColors] = useState(base)
  const [typing, setTyping] = useState<Partial<Colors>>({})
  const [page, setPage] = useState('/')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const dirty = COLOR_FIELDS.some((f) => colors[f.key] !== base[f.key])
  const problems = CHECKS.filter(([a, b]) => contrast(colors[a], colors[b]) < 4.5)

  // The preview is our own site, so unsaved colors can be painted straight onto it
  const paint = () => {
    const root = frame.current?.contentDocument?.documentElement
    if (root) for (const f of COLOR_FIELDS) for (const v of f.vars) root.style.setProperty(v, colors[f.key])
  }
  useEffect(paint)
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (next: Partial<Colors>) => { setColors((c) => ({ ...c, ...next })); setNotice(null) }
  const save = async () => {
    setBusy(true)
    const res = await saveColors(colors).catch(() => null)
    setBusy(false)
    if (res?.ok) setBase(colors)
    setNotice(res?.ok ? { ok: true, text: 'Saved. The website has its new colors.' } : { ok: false, text: res?.error ?? 'That didn’t save. Please check your connection and try again.' })
    router.refresh()
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="min-w-0 max-lg:order-last">
        <h2 className="text-h3">Ready-made sets</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {COLOR_SETS.map((s) => {
            const full = { ...ORIGINAL, ...s.colors }
            const on = COLOR_FIELDS.every((f) => colors[f.key] === full[f.key])
            return (
              <li key={s.name}>
                <button type="button" aria-pressed={on} onClick={() => { setTyping({}); change(full) }} className={cn('w-full rounded-[2px] border p-3 text-left transition-colors', on ? 'border-primary' : 'border-line hover:border-ink-2')}>
                  <span aria-hidden className="flex h-9 overflow-hidden rounded-[2px]">
                    {(['background', 'sections', 'text', 'gold', 'rose'] as const).map((k) => <span key={k} className="flex-1" style={{ background: full[k] }} />)}
                  </span>
                  <span className="mt-2 block">{s.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <h2 className="mt-10 text-h3">Pick your own</h2>
        <ul className="mt-2 divide-y divide-line">
          {COLOR_FIELDS.map((f) => (
            <li key={f.key} className="flex items-center gap-4 py-4">
              <input type="color" aria-label={f.title} value={colors[f.key]} onChange={(e) => { setTyping((t) => ({ ...t, [f.key]: undefined })); change({ [f.key]: e.target.value }) }} className="size-12 shrink-0 cursor-pointer rounded-[2px] border border-ink-2/50 bg-transparent p-0.5" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{f.title}</span><span className="block text-[0.95rem] leading-snug text-ink-2">{f.hint}</span></span>
              <input
                aria-label={`${f.title}, color code`}
                value={typing[f.key] ?? colors[f.key]}
                maxLength={7}
                spellCheck={false}
                onChange={(e) => { const v = e.target.value.trim().toLowerCase(); setTyping((t) => ({ ...t, [f.key]: isHex(v) ? undefined : v })); if (isHex(v)) change({ [f.key]: v }) }}
                onBlur={() => setTyping((t) => ({ ...t, [f.key]: undefined }))}
                className="w-24 shrink-0 rounded-[2px] border border-ink-2/50 bg-paper px-2 py-2 tabular-nums"
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="min-w-0 lg:sticky lg:top-6">
        <div role="group" aria-label="Preview page" className="mb-3 flex flex-wrap gap-2">
          {PAGES.map(([href, label]) => <button key={href} type="button" aria-pressed={page === href} onClick={() => setPage(href)} className={cn(smallButton, page === href && 'border-primary text-gold')}>{label}</button>)}
        </div>
        <iframe ref={frame} src={page} onLoad={paint} title="Preview of the website with these colors" className="h-[55vh] w-full border border-line lg:h-[65vh]" />
        <div className="mt-4 space-y-4">
          {problems.length > 0 && <ul className="space-y-1 text-warning">{problems.map((p) => <li key={p[2]}>{p[2]}</li>)}</ul>}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save colors'}</Button>
            {dirty && <button type="button" className={smallButton} onClick={() => { setTyping({}); setColors(base); setNotice(null) }}>Undo changes</button>}
            <p role="status" className={notice ? (notice.ok ? 'text-success' : 'text-error') : 'text-ink-2'}>{notice?.text ?? (dirty ? 'Only you see this until you save.' : '')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
