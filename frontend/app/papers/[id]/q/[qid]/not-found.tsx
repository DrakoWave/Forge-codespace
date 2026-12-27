import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AppShell } from '@/components/forge/app-shell'

export default function QuestionNotFound() {
  return (
    <AppShell active="papers">
      <div className="mx-auto flex w-full max-w-md flex-col items-start gap-4 px-4 py-12 sm:px-6">
        <p className="font-mono text-[12px] text-muted">papers / question / not-found</p>
        <h1 className="text-[24px] font-semibold tracking-tight text-text">Question not found</h1>
        <p className="text-[14px] leading-relaxed text-muted">
          This question does not exist in the active semester.
        </p>
        <Link
          href="/papers"
          className="inline-flex h-9 items-center gap-2 rounded-md border-b-2 border-accent-edge bg-accent px-3.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        >
          <ArrowLeft size={18} strokeWidth={1.5} />
          Back to papers
        </Link>
      </div>
    </AppShell>
  )
}
