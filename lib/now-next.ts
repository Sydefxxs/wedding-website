type Timed = { id: string; start: string; end?: string }

/** Which event is on, and which comes after. An event without an end lasts until the next one starts (or 2 hours). */
export function nowAndNext(events: Timed[], now: number | null): { current?: string; next?: string } {
  if (now === null) return {}
  const list = [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  const upcoming = list.find((e) => Date.parse(e.start) > now)
  const started = list.filter((e) => Date.parse(e.start) <= now).pop()
  const end = started && (started.end ? Date.parse(started.end) : upcoming ? Date.parse(upcoming.start) : Date.parse(started.start) + 2 * 3600_000)
  return { current: started && now < end! ? started.id : undefined, next: upcoming?.id }
}
