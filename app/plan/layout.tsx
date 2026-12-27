import type { Metadata, Viewport } from 'next'
import { cormorant, jost } from '../fonts'
import '../globals.css'

export const metadata: Metadata = { title: 'Plan for the day', robots: { index: false, follow: false }, referrer: 'no-referrer' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`print-plain ${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh"><main id="main" className="mx-auto max-w-3xl px-5 py-10 md:py-16 print:max-w-none print:p-0">{children}</main></body>
    </html>
  )
}
