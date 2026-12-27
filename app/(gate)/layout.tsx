import type { Metadata, Viewport } from 'next'
import { cormorant, jost } from '../fonts'
import '../globals.css'

// Shown to people who don't have the password yet, so nothing here says whose wedding it is
export const metadata: Metadata = {
  title: 'You’re invited · Bienvenidos',
  description: 'A private wedding website.',
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function GateRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}
