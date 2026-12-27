import { LIMITS } from './rules'

export type ReadyClip = { blob: Blob; seconds: number; poster?: string }

/**
 * Browser only: turns a phone video into a small MP4 of at most a minute, without its location data.
 * Shrinks to 720p where the phone can; otherwise copies the picture as it is and only rewrites the file around it.
 * Null when the video can't be read, or is still too big.
 */
export async function shrinkVideo(file: File, onProgress?: (share: number) => void): Promise<ReadyClip | null> {
  const m = await import('mediabunny')
  const short = 720

  const attempt = async (shrink: boolean): Promise<ReadyClip | null> => {
    const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS })
    try {
      const video = await input.getPrimaryVideoTrack()
      if (!video) return null
      const target = new m.BufferTarget()
      const output = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target })
      const portrait = video.displayHeight > video.displayWidth
      const size = Math.min(short, portrait ? video.displayWidth : video.displayHeight)
      const even = size - (size % 2)
      const conversion = await m.Conversion.init({
        input,
        output,
        tracks: 'primary',
        trim: { start: 0, end: Math.min(LIMITS.video.seconds, await input.computeDuration()) },
        tags: {}, // drops the place and phone model that phones write into videos
        showWarnings: false,
        ...(shrink ? { video: { codec: 'avc' as const, bitrate: 3_000_000, ...(portrait ? { width: even } : { height: even }) } } : {}),
      })
      // Never send a clip that lost its picture or its sound on the way
      if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type === 'video' || d.track.type === 'audio')) return null
      conversion.onProgress = (p) => onProgress?.(p)
      await conversion.execute()
      if (!target.buffer || target.buffer.byteLength > LIMITS.video.bytes) return null
      const blob = new Blob([target.buffer], { type: 'video/mp4' })
      return { blob, seconds: Math.min(LIMITS.video.seconds, await input.computeDuration()), poster: await firstFrame(blob) }
    } finally {
      input.dispose()
    }
  }

  return (await attempt(true).catch(() => null)) ?? (await attempt(false).catch(() => null))
}

/** A small still picture, so the page doesn't have to load the video to show something. */
async function firstFrame(blob: Blob): Promise<string | undefined> {
  const url = URL.createObjectURL(blob)
  const v = document.createElement('video')
  try {
    v.muted = true
    v.playsInline = true
    v.preload = 'auto'
    v.src = url
    await new Promise<void>((ok, no) => {
      const stop = setTimeout(no, 6000)
      v.onerror = () => no()
      v.onloadeddata = () => { v.currentTime = Math.min(0.5, v.duration / 2) }
      v.onseeked = () => { clearTimeout(stop); ok() }
    })
    const scale = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * scale)
    c.height = Math.round(v.videoHeight * scale)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.6).split(',')[1]
  } catch {
    return undefined
  } finally {
    URL.revokeObjectURL(url)
  }
}
