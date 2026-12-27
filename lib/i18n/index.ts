export type Lang = 'en' | 'es'
export type T = (s: string, v?: Record<string, string | number>) => string
export const tr = (_: Lang = 'en'): T => (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m))
