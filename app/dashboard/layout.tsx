import type { Metadata, Viewport } from 'next'
import { cormorant, jost } from '../fonts'
import '../globals.css'

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: '%s · Dashboard' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

/** Keeps the original colors on purpose: a bad color pick on the site can never make the dashboard unreadable. */
export default function DashboardRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}
