/** Biggest file our host accepts in one request is 4.5 MB, so aim under it. */
const TARGET = 4 * 1024 * 1024

/**
 * Browser only: shrink to a 2400px JPEG. Faster on cell data, and redrawing the photo drops its location data.
 * Null when the browser can't open the file (for example HEIC outside Safari).
 */
export async function shrinkPhoto(file: File): Promise<File | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    for (const [side, quality] of [[2400, 0.86], [2400, 0.75], [1800, 0.75]]) {
      const scale = Math.min(1, side / Math.max(bmp.width, bmp.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bmp.width * scale)
      canvas.height = Math.round(bmp.height * scale)
      canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality))
      if (blob && blob.size <= TARGET) return new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`, { type: 'image/jpeg' })
    }
  } catch {}
  return null
}
