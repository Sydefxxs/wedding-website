'use client'

import { useRef, useState } from 'react'
import { Check, X } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n/client'
import type { QuizQuestion } from '@/lib/types'
import { Button, ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

/** One question at a time; the right answer shows as soon as the guest picks. Nothing is saved. */
export function Quiz({ questions, couple }: { questions: QuizQuestion[]; couple: string }) {
  const t = useT()
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const total = questions.length

  const go = (to: number) => {
    setAt(to)
    setPicked(null)
    if (to === 0) setScore(0)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      box.current?.scrollIntoView({ block: 'start' })
    })
  }

  if (at >= total) {
    const share = score / total
    return (
      <div ref={box} className="page-in mx-auto max-w-2xl scroll-mt-40 text-center">
        <p className="font-display text-display text-gold-light tabular-nums">{score}/{total}</p>
        <h2 ref={heading} tabIndex={-1} className="mt-4 text-h1 outline-none">
          {share === 1 ? t('You know us by heart!') : share >= 0.5 ? t('You know us pretty well!') : t('We need to have dinner more often!')}
        </h2>
        <p className="mt-6 font-display text-h3 italic text-gold-light">{t('With love,')} {couple}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button type="button" onClick={() => go(0)}>{t('Play again')}</Button>
          <ButtonLink href="/story" variant="secondary">{t('Read our story')}</ButtonLink>
        </div>
      </div>
    )
  }

  const q = questions[at]
  return (
    <div ref={box} key={q.id} className="page-in mx-auto max-w-2xl scroll-mt-40">
      <p className="text-ink-2 tabular-nums">{t('Question {n} of {total}', { n: at + 1, total })}</p>
      <h2 ref={heading} tabIndex={-1} className="mt-3 text-h2 outline-none">{q.question}</h2>
      <ul className="mt-8 space-y-3">
        {q.answers.map((a, i) => {
          const right = picked !== null && i === q.right
          const wrong = picked === i && i !== q.right
          return (
            <li key={i}>
              <button
                type="button"
                disabled={picked !== null}
                onClick={() => { setPicked(i); if (i === q.right) setScore((s) => s + 1) }}
                className={cn(
                  'text-lead flex min-h-14 w-full items-center justify-between gap-4 rounded-[2px] border px-5 py-3 text-left transition-colors duration-300',
                  right ? 'border-success text-success' : wrong ? 'border-error text-error' : 'border-line',
                  picked === null ? 'hover:border-gold' : !right && !wrong && 'text-ink-2',
                )}
              >
                {a}
                {right && <Check aria-hidden size={22} weight="light" />}
                {wrong && <X aria-hidden size={22} weight="light" />}
              </button>
            </li>
          )
        })}
      </ul>
      <div role="status" className="mt-6 min-h-14">
        {picked !== null && <p><span className="font-display text-h3">{picked === q.right ? t('That’s right!') : t('It was “{answer}”.', { answer: q.answers[q.right] })}</span> {q.note && <span className="mt-1 block text-ink-2">{q.note}</span>}</p>}
      </div>
      {picked !== null && <Button type="button" arrow className="mt-4" onClick={() => go(at + 1)}>{at + 1 === total ? t('See my score') : t('Next question')}</Button>}
    </div>
  )
}
