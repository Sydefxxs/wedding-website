'use client'

import { useEffect } from 'react'

/** Forms on screen with typing that isn't saved yet. */
const open = new Set<symbol>()

/** Ask before typing would be lost. True means go ahead. */
export const okToLeave = () => open.size === 0 || window.confirm('You have changes that aren’t saved. Leave without saving them?')

export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const me = Symbol()
    open.add(me)
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      open.delete(me)
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty])
}
