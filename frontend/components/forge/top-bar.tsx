import Link from 'next/link'
import { ForgeLogo } from './logo'
import { SemesterSwitcher } from './semester-switcher'
import { ThemeToggle } from './theme-toggle'
import { ExamTimer } from './workspace/exam-timer'

function UserChip() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-7 items-center justify-center rounded-md border border-border bg-surface font-mono text-[11px] font-medium text-text">
        AR
      </span>
      <span className="hidden flex-col leading-tight sm:flex">
        <span className="text-[13px] font-medium text-text">Aarav Rao</span>
        <span className="font-mono text-[11px] text-muted">21CS042</span>
      </span>
    </div>
  )
}

type TopBarProps = {
  variant?: 'app' | 'auth'
  homeHref?: string
  exam?: { paperId: string; durationMinutes?: number } | null
}

export function TopBar({ variant = 'app', homeHref = '/papers', exam = null }: TopBarProps) {
  return (
    <header className="flex h-[52px] shrink-0 items-stretch border-b border-border bg-panel">
      <div className="flex items-center pl-3 pr-2 sm:pl-4 sm:pr-3">
        <Link href={homeHref} className="rounded-sm" aria-label="FORGE home">
          <ForgeLogo />
        </Link>
      </div>

      <div className="my-3 w-px bg-border" aria-hidden="true" />

      <div className="flex min-w-0 items-center gap-2 px-2 sm:gap-3 sm:px-3">
        {variant === 'app' ? (
          <SemesterSwitcher />
        ) : (
          <span className="font-mono text-[12px] text-muted">lab-access</span>
        )}
        {exam && (
          <>
            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
            <ExamTimer paperId={exam.paperId} durationMinutes={exam.durationMinutes} />
          </>
        )}
      </div>

      <div className="ml-auto flex items-stretch">
        <div className="flex items-stretch pr-1 sm:pr-2">
          <ThemeToggle />
        </div>
        {variant === 'app' && (
          <>
            <div className="my-3 w-px bg-border" aria-hidden="true" />
            <div className="flex items-center pl-2 pr-3 sm:pl-3 sm:pr-4">
              <UserChip />
            </div>
          </>
        )}
      </div>
    </header>
  )
}
