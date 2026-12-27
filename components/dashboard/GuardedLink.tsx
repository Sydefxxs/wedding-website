'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { okToLeave } from './unsaved'

/** A link that asks first when there are unsaved changes on the page. */
export function GuardedLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} onNavigate={(e) => { if (!okToLeave()) e.preventDefault() }} />
}
