'use client'

import { Button } from '@/components/ui/Button'

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-16">
      <h1 className="text-h2">This page didn’t load</h1>
      <p className="mt-3 mb-8 max-w-[60ch] text-ink-2">Nothing you saved is lost. It’s usually a short connection problem, so please try again.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </div>
  )
}
