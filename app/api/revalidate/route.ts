import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'
import { PRIVATE_TYPES } from '@/lib/private-ids'

/** Sanity webhook → site updates within seconds of hitting Publish. */
export async function POST(req: NextRequest) {
  try {
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(req, process.env.SANITY_REVALIDATE_SECRET, true)
    if (!isValidSignature) return NextResponse.json({ message: 'Invalid signature' }, { status: 401 })
    // Guest photos are private records but do show on the site, so approving or hiding one must refresh it
    const unseen: string[] = [...PRIVATE_TYPES.filter((t) => t !== 'guestPhoto'), 'dashboardLogin', 'planShare', 'sitePassword']
    if (body?._type && unseen.includes(body._type)) return NextResponse.json({ skipped: true })
    revalidateTag('content', 'max')
    return NextResponse.json({ revalidated: true, type: body?._type })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
