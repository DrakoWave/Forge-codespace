'use client'

import { useEffect } from 'react'
import { RotateCw, TriangleAlert } from 'lucide-react'
import { AppShell } from '@/components/forge/app-shell'
import { Button } from '@/components/ui/button'

export default function PapersError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <AppShell active="papers">
      <div className="mx-auto flex w-full max-w-md flex-col items-start gap-4 px-4 py-12 sm:px-6">
        <p className="font-mono text-[12px] text-muted">papers / error</p>
        <h1 className="flex items-center gap-2 text-[24px] font-semibold tracking-tight text-text">
          <TriangleAlert size={20} strokeWidth={1.5} aria-hidden="true" className="text-error-text" />
          Could not load papers
        </h1>
        <p className="text-[14px] leading-relaxed text-muted">
          Something went wrong while loading the papers list.
        </p>
        <Button onClick={() => reset()}>
          <RotateCw size={18} strokeWidth={1.5} />
          Retry
        </Button>
      </div>
    </AppShell>
  )
}
