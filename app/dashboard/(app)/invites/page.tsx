import type { Metadata } from 'next'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'

export const metadata: Metadata = { title: 'Invites' }
export const instant = false

/** Placeholder: the text-invite feature replaces this page. */
export default async function InvitesPage() {
  await requireOwner()
  return <PageTitle title="Invites" lead="Texting invites from here is being built. Until then, add cell phone numbers under Guest list so they’re ready to use." />
}
