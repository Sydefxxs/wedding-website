import type { Metadata } from 'next'
import Link from 'next/link'
import { SitePasswordForm } from '@/components/dashboard/SitePasswordForm'
import { PageTitle, Panel } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { getOwnerSitePassword } from '@/lib/dashboard/store'

export const metadata: Metadata = { title: 'Site password' }
export const instant = false

export default async function PasswordPage() {
  await requireOwner()
  const saved = await getOwnerSitePassword()
  return (
    <>
      <PageTitle title="Site password" lead="Ask guests for one password before they see the website. Each phone only has to type it once." />
      <SitePasswordForm saved={saved} />
      <Panel title="Good to know" className="mt-8">
        <ul className="list-disc space-y-3 pl-5 text-ink-2">
          <li>Put the password on your printed invitations before you turn this on. <Link href="/dashboard/invites" className="underline underline-offset-4 hover:text-ink">Text invites</Link> include it by themselves while it’s on, but anyone you texted earlier still needs it from you.</li>
          <li>Capitals, accents and spaces don’t matter when guests type it.</li>
          <li>While it’s on, the link shows a plain “You’re invited” in text messages, without your photo or names.</li>
          <li>If you change the password, everyone has to type the new one.</li>
          <li>It keeps out people who find or get sent the link. Someone with technical skills could still look up the event details and photos, so don’t post anything truly private. RSVPs and phone numbers are protected separately.</li>
        </ul>
      </Panel>
    </>
  )
}
