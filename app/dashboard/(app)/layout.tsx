import { Shell } from '@/components/dashboard/Shell'
import { requireOwner } from '@/lib/dashboard/auth'
import { isSanityConfigured } from '@/sanity/env'

export const instant = false

/** The frame around every signed-in page. Pages still call requireOwner() themselves: a layout alone doesn't protect them. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireOwner()
  return <Shell>{isSanityConfigured ? children : <p className="text-warning">The database isn’t connected on this copy of the site, so there’s nothing to show here.</p>}</Shell>
}
