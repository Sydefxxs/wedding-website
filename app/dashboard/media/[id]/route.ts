import { isOwner } from '@/lib/dashboard/auth'
import { findMedia, mediaResponse } from '@/lib/keepsakes/store'

/** Plays any clip or voice message for the couple, including ones still waiting for approval. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isOwner())) return new Response('Not found', { status: 404 })
  return mediaResponse(await findMedia((await params).id, ['waiting', 'shown', 'hidden']), req)
}
