import type { Metadata } from 'next'
import { ColorEditor } from '@/components/dashboard/ColorEditor'
import { PageTitle } from '@/components/dashboard/ui'
import { requireOwner } from '@/lib/dashboard/auth'
import { getColors } from '@/lib/dashboard/store'

export const metadata: Metadata = { title: 'Colors' }
export const instant = false

export default async function ColorsPage() {
  await requireOwner()
  return (
    <>
      <PageTitle title="Colors" lead="Try colors on your real website. Guests see nothing until you save." />
      <ColorEditor saved={await getColors()} />
    </>
  )
}
