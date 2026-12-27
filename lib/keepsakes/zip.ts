import { downloadZip, makeZip } from 'client-zip'

export type ZipFile = { name: string; url: string; size?: number } | { name: string; text: string }
export type ZipResult = 'saved' | 'cancelled'
type Picker = (o: { suggestedName: string; types: { accept: Record<string, string[]> }[] }) => Promise<{ createWritable(): Promise<WritableStream> }>

/** Without a file picker the whole zip sits in memory first, so big downloads are split. */
const MAX_IN_MEMORY = 600 * 1024 * 1024
const GUESS = 3 * 1024 * 1024
const weight = (f: ZipFile) => ('text' in f ? f.text.length : (f.size ?? GUESS))

async function fetchFile(url: string) {
  for (const wait of [0, 1000, 4000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait))
    const res = await fetch(url).catch(() => null)
    // Read it here, so a file that breaks off halfway is tried again instead of ruining the zip
    const blob = res?.ok ? await res.blob().catch(() => null) : null
    if (blob) return blob
  }
  return null
}

/**
 * Browser only: puts everything in a zip, one file at a time. In Chrome and Edge on a computer it's
 * written straight to disk; elsewhere it's saved as one or more zips. Files that can't be fetched are returned.
 */
export async function saveZip(base: string, files: ZipFile[], onProgress: (done: number, total: number) => void): Promise<{ result: ZipResult; missing: string[] }> {
  const missing: string[] = []
  let done = 0
  async function* entries(list: ZipFile[]) {
    for (const f of list) {
      if ('text' in f) yield { name: f.name, input: f.text }
      else {
        const blob = await fetchFile(f.url)
        if (blob) yield { name: f.name, input: blob }
        else missing.push(f.name)
      }
      onProgress(++done, files.length)
    }
  }

  const picker = (window as unknown as { showSaveFilePicker?: Picker }).showSaveFilePicker
  const total = files.reduce((n, f) => n + weight(f), 0)
  if (picker && total > MAX_IN_MEMORY) {
    let handle
    try {
      handle = await picker({ suggestedName: `${base}.zip`, types: [{ accept: { 'application/zip': ['.zip'] } }] })
    } catch (err) {
      if ((err as Error).name === 'AbortError') return { result: 'cancelled', missing }
      throw err
    }
    await makeZip(entries(files)).pipeTo(await handle.createWritable())
    return { result: 'saved', missing }
  }

  const groups: ZipFile[][] = [[]]
  let size = 0
  for (const f of files) {
    if (size && size + weight(f) > MAX_IN_MEMORY) {
      groups.push([])
      size = 0
    }
    groups[groups.length - 1].push(f)
    size += weight(f)
  }
  for (const [i, g] of groups.entries()) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await downloadZip(entries(g)).blob())
    a.download = groups.length > 1 ? `${base}-part-${i + 1}-of-${groups.length}.zip` : `${base}.zip`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  }
  return { result: 'saved', missing }
}

/** 7, "Ana López", "jpg" → "007-ana-lopez.jpg" */
export function fileName(n: number, who: string | undefined, ext: string) {
  const plain = (who ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  return `${String(n).padStart(3, '0')}${plain ? `-${plain}` : ''}.${ext}`
}
