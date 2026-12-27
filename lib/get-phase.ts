import { cacheLife, cacheTag } from 'next/cache'
import { getContent } from './content'
import { phaseAt, type Phase } from './phase'

/** Checked again every 5 minutes, so the home page changes by itself on the day. */
export async function getPhase(): Promise<Phase> {
  'use cache'
  cacheTag('content')
  cacheLife({ stale: 60, revalidate: 300, expire: 900 })
  const { settings } = await getContent()
  return phaseAt(settings.homeMode, settings.date, Date.now())
}
