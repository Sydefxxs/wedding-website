import { findMedia, mediaResponse } from '@/lib/keepsakes/store'

/** Plays a clip or voice message the couple approved. Everything else answers "not found". */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return mediaResponse(await findMedia((await params).id, ['shown']), req)
}
