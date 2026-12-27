import type { Metadata } from 'next'
import { CustomPage, customPageParams, customPageTitle } from '@/components/pages/CustomPage'

// Pages made after the last deploy have no pre-built shell, so let their first visit wait for the content
export const instant = false

export const generateStaticParams = customPageParams

type Props = { params: Promise<{ slug: string }> }

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => customPageTitle('en', (await params).slug)

export default async function Page({ params }: Props) {
  return <CustomPage lang="en" slug={(await params).slug} />
}
