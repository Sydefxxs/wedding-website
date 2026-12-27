import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const inputClass =
  'w-full rounded-[2px] border border-ink-2/50 bg-paper px-4 py-3 text-ink outline-none transition-colors placeholder:text-ink-2/70 hover:border-ink-2 focus:border-primary focus-visible:outline-2 focus-visible:outline-primary aria-invalid:border-error'

export const smallButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-paper px-4 text-[0.95rem] transition-colors hover:border-ink-2 disabled:pointer-events-none disabled:opacity-40'

export const dangerButton = cn(smallButton, 'border-error/50 text-error hover:border-error')

export function PageTitle({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-10">
      <div>
        <h1 className="text-h2">{title}</h1>
        {lead && <p className="mt-2 max-w-[60ch] text-ink-2">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  )
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-[2px] border border-line bg-paper-2 p-5 md:p-7', className)}>
      {title && <h2 className="mb-5 text-h3">{title}</h2>}
      {children}
    </section>
  )
}
