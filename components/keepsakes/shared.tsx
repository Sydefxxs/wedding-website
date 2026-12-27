export const field = 'w-full border-0 border-b border-line bg-transparent px-0 py-3 outline-none placeholder:text-ink-2/60 focus:border-ink'

export type Said = { ok: boolean; text: string } | null

export function Status({ said }: { said: Said }) {
  return <p role="status" className={said?.ok ? 'text-success' : 'text-error'}>{said?.text}</p>
}

/** 75 → "1:15" */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
