import type { Metadata } from 'next'
import { EntryForm } from '@/components/dashboard/EntryForm'
import { GuestPhotos } from '@/components/dashboard/GuestPhotos'
import { PageTitle, Panel } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { PHOTO_SETTINGS } from '@/lib/dashboard/fields'
import { getOwnerGuestPhotos, photoSettings } from '@/lib/dashboard/store'

export const metadata: Metadata = { title: 'Guest photos' }
export const instant = false

export default async function GuestPhotosPage() {
  await requireOwner()
  const [photos, settings] = await Promise.all([getOwnerGuestPhotos(), photoSettings()])
  return (
    <>
      <PageTitle title="Guest photos" lead="Photos your guests shared. Hide one to take it off the website and keep a copy here. Deleting removes it from your files for good, but someone who saved the photo’s own link may still be able to open it for a while." />
      <GuestPhotos photos={photos} />
      <Panel title="Rules for guest photos" className="mt-14"><EntryForm kind="siteSettings" fields={PHOTO_SETTINGS} initial={settings} /></Panel>
    </>
  )
}
